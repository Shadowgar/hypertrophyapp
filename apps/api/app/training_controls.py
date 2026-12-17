"""Account-owned training lifecycle controls. Never mutate source or health data."""
from datetime import UTC, datetime
from uuid import uuid4

from fastapi import HTTPException
from . import models as m
from .flexible_training import current_sequence, digest, lock_user, next_training, _coverage, _rows
from .selected_date_plans import local_week, active_selected_plans
from .workout_identity import identified_sessions
from .workout_load_state import rebuild_authored_load_state

# Dependents precede their parents. Account, equipment, check-ins and health stay intact.
TRAINING = (m.WorkoutLogCommand, m.WorkoutSessionState, m.WorkoutSetLog,
            m.AuthoredInitialCalibration, m.AuthoredLoadState, m.ExerciseState,
            m.TrainingSequenceCommand, m.WorkoutOccurrence, m.TrainingSequence,
            m.WorkoutPlan, m.CoachingRecommendation)
PHRASES = {'cancel': 'CANCEL WORKOUT', 'program': 'RESET PROGRAM', 'all': 'DELETE TRAINING'}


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
        for model in (m.WorkoutLogCommand, m.WorkoutSessionState, m.WorkoutSetLog, m.AuthoredInitialCalibration):
            _owned(db, model, uid).filter_by(workout_occurrence_id=oid).delete(synchronize_session=False)
        if occurrence and not occurrence.sequence_id:
            # Retire the attempt identity so a delayed write cannot restore its sets.
            plan = _owned(db, m.WorkoutPlan, uid).filter_by(id=occurrence.plan_id).one()
            resets = dict(plan.payload.get('attempt_resets') or {})
            resets[str(occurrence.session_slot)] = str(uuid4())
            plan.payload = {**plan.payload, 'attempt_resets': resets}
            db.delete(occurrence)
        db.flush()
        rebuild_authored_load_state(db, user=user)
    else:
        if payload.action == 'all':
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
            for model in (m.WorkoutSessionState, m.ExerciseState, m.AuthoredLoadState):
                _owned(db, model, uid).delete(synchronize_session=False)
        user.schedule_mode = 'calendar'
        user.selected_program_id = None
        user.program_selection_mode = 'manual'
        user.active_frequency_adaptation = None
        user.expected_sessions_per_week = None
        user.days_available = None
    db.commit()
    return {'action': payload.action, 'occurrence_id': reviewed['occurrence_id']}
