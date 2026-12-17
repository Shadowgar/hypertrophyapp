"""Account-owned training lifecycle controls. Never mutate source or health data."""
from copy import deepcopy
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text
from core_engine.authored_constraints import requires_receipt_tracking
from .workout_history import rebuild_exercise_state, invalidate_history_advice
from . import models as m
from .flexible_training import current_sequence, digest, lock_user, next_training, _coverage, _rows
from .selected_date_plans import local_week, active_selected_plans
from .workout_identity import identified_sessions, resolve_occurrence
from .workout_load_state import rebuild_authored_load_state

# Dependents precede their parents. Account, equipment, check-ins and health stay intact.
TRAINING = (m.WorkoutLogCommand, m.WorkoutSessionState, m.WorkoutSetLog,
            m.AuthoredInitialCalibration, m.AuthoredLoadState, m.ExerciseState,
            m.TrainingSequenceCommand, m.WorkoutOccurrence, m.TrainingSequence,
            m.WorkoutPlan, m.CoachingRecommendation)
PHRASES = {'cancel': 'CANCEL WORKOUT', 'program': 'RESET PROGRAM', 'all': 'DELETE TRAINING'}


# Migration 0022 owns these PostgreSQL-only records outside ORM metadata.
CUSTOMIZED = (
    text('SELECT * FROM customized_candidate_commands WHERE subject=:uid ORDER BY request_key'),
    text('SELECT * FROM customized_candidate_heads WHERE subject=:uid ORDER BY proposal_id'),
    text('SELECT * FROM customized_candidate_events WHERE subject=:uid ORDER BY proposal_id,revision'),
)
CLEAR_CUSTOMIZED = (
    text('DELETE FROM customized_candidate_commands WHERE subject=:uid'),
    text('DELETE FROM customized_candidate_heads WHERE subject=:uid'),
    text('DELETE FROM customized_candidate_events WHERE subject=:uid'),
)


def _customized_enabled(db):
    return db.get_bind().dialect.name == 'postgresql'


def _discard_progression(db, uid, oid):
    # Replay with the cancelled receipts voided before removing them. The first
    # receipt can carry a baseline predating all replayable history.
    records = _owned(db, m.WorkoutSetLog, uid).filter_by(workout_occurrence_id=oid).all()
    now = datetime.now(UTC).replace(tzinfo=None)
    affected = set()
    for record in records:
        context = record.replay_context or {}
        if context.get('version') == 1 and not requires_receipt_tracking(context.get('planned_exercise')):
            affected.add(record.primary_exercise_id)
            record.voided_at = record.voided_at or now
    if records:
        invalidate_history_advice(db, min(records, key=lambda row: row.created_at), now)
    db.flush()
    for exercise in sorted(affected):
        rebuild_exercise_state(db, user_id=uid, primary_exercise_id=exercise, discarding_occurrence=oid)
    db.flush()


def _owned(db, model, uid):
    return db.query(model).filter_by(user_id=uid)


def _current(db, user):
    state = next_training(db, user)
    if state['mode'] == 'flexible':
        if state['action'] in ('active', 'resume', 'finish'):
            return state['occurrence_id']
        return None
    today, monday = local_week(user.scheduling_timezone or 'UTC', datetime.now(UTC))
    active = active_selected_plans(_owned(db, m.WorkoutPlan, user.id).filter_by(week_start=monday).all(), monday)
    if len(active) == 1:
        for session in identified_sessions(active[0]):
            if session.get('date') == today.isoformat():
                oid = session['workout_occurrence_id']
                if not _coverage(session, _rows(db, user.id, oid))['complete']:
                    return oid
    return None


def review(db, user, action):
    uid = user.id
    oid = _current(db, user) if action == 'cancel' else None
    if action == 'cancel' and not oid:
        raise HTTPException(409, 'No current workout to cancel.')
    # Bind the confirmation to the exact account and current training evidence.
    inventory = {}
    for model in TRAINING:
        columns = [model.id]
        if model in (m.WorkoutPlan, m.TrainingSequence, m.WorkoutOccurrence, m.WorkoutSetLog):
            columns = list(model.__table__.columns)
        inventory[model.__tablename__] = [digest(tuple(row)) for row in
            db.query(*columns).filter(model.user_id == uid).order_by(model.id)]
    if action == 'all' and _customized_enabled(db):
        inventory['customized'] = [[digest(tuple(row)) for row in db.execute(query, {'uid': uid})]
                                   for query in CUSTOMIZED]
    sets = _rows(db, uid, oid)
    return {'action': action, 'occurrence_id': oid, 'sets': len(sets),
            'digest': digest([uid, action, oid, user.selected_program_id, inventory])}


def execute(db, user, payload):
    uid = user.id
    lock_user(db, uid)
    db.refresh(user)
    if payload.confirmation != PHRASES[payload.action]:
        raise HTTPException(422, 'Type the exact confirmation shown.')
    reviewed = review(db, user, payload.action)
    if reviewed['digest'] != payload.digest:
        raise HTTPException(409, 'Training changed. Review the current state before confirming.')
    if payload.action == 'cancel':
        oid = reviewed['occurrence_id']
        occurrence = _owned(db, m.WorkoutOccurrence, uid).filter_by(id=oid).one_or_none()
        if occurrence and occurrence.sequence_id:
            sequence = current_sequence(db, uid)
            sequence.revision += 1
            occurrence.execution_state = 'planned'
            occurrence.execution_context = None
        _discard_progression(db, uid, oid)
        for model in (m.WorkoutLogCommand, m.WorkoutSessionState, m.WorkoutSetLog, m.AuthoredInitialCalibration):
            _owned(db, model, uid).filter_by(workout_occurrence_id=oid).delete(synchronize_session=False)
        persisted = occurrence is not None
        if not persisted:
            # Before the first request there is only a projected calendar slot.
            # Resolve its current identity without persisting a new snapshot.
            _, monday = local_week(user.scheduling_timezone or 'UTC', datetime.now(UTC))
            plans = active_selected_plans(_owned(db, m.WorkoutPlan, uid).filter_by(week_start=monday).all(), monday)
            occurrence, _ = resolve_occurrence(db, uid, oid, plans)
        if not occurrence.sequence_id:
            # Retire the attempt identity so a delayed write cannot restore its sets.
            plan = _owned(db, m.WorkoutPlan, uid).filter_by(id=occurrence.plan_id).one()
            updated = deepcopy(plan.payload)
            slot = occurrence.session_slot
            updated.setdefault('attempt_resets', {})[str(slot)] = str(uuid4())
            schedule = updated.get('schedule') or {}
            retained = schedule.get('retained_placements') or {}
            if str(slot) in retained:
                del retained[str(slot)]
                updated['sessions'][slot]['placement_revision'] = plan.placement_revision
                dependencies = schedule['activation_dependencies']
                dependencies['protected_slots'] = [s for s in dependencies['protected_slots'] if s != slot]
            plan.payload = updated
            if persisted:
                db.delete(occurrence)
        db.flush()
        rebuild_authored_load_state(db, user=user)
    else:
        if payload.action == 'all':
            if _customized_enabled(db):
                for statement in CLEAR_CUSTOMIZED:
                    db.execute(statement, {'uid': uid})
            for cycle in _owned(db, m.WeeklyReviewCycle, uid):
                cycle.faults = {}
                cycle.adjustments = {}
                cycle.summary = {'history_invalidated_at': datetime.now(UTC).isoformat()}
            for model in TRAINING:
                _owned(db, model, uid).delete(synchronize_session=False)
        else:
            sequence = current_sequence(db, uid)
            if sequence:
                sequence.state = 'retired'
                sequence.revision += 1
                for row in _owned(db, m.WorkoutOccurrence, uid).filter_by(sequence_id=sequence.id):
                    row.execution_context = None
                    if row.execution_state == 'active':
                        row.execution_state = 'paused'
            for row in _owned(db, m.WorkoutPlan, uid):
                schedule = row.payload.get('schedule') or {}
                if schedule.get('mode') != 'selected_dates_superseded_v1':
                    row.payload = {**row.payload, 'program_reset': True, 'schedule': {
                        **schedule, 'mode': 'selected_dates_superseded_v1'}}
            # Historical session projections are keyed by occurrence. Generated
            # corrections require them even after the plan stops being active.
            for model in (m.ExerciseState, m.AuthoredLoadState):
                _owned(db, model, uid).delete(synchronize_session=False)
        user.schedule_mode = 'calendar'
        user.selected_program_id = None
        user.program_selection_mode = 'manual'
        user.active_frequency_adaptation = None
        user.expected_sessions_per_week = None
        user.days_available = None
    db.commit()
    return {'action': payload.action, 'occurrence_id': reviewed['occurrence_id']}
