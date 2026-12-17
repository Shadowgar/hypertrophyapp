"""Disposable user-level acceptance for adaptive Week and training controls."""
from datetime import date, datetime, UTC
from uuid import uuid4

import pytest
from app.database import SessionLocal
from app.models import User, WorkoutPlan, WorkoutSetLog, WorkoutOccurrence, TrainingSequence
from app.flexible_source import native_source
from app.training_controls import TRAINING
from auth_test_helpers import create_access_token
from test_selected_date_scheduling import scenario, fixed_clock, request_dates
from test_flexible_lifecycle import enrollment, operation, next_state

MONDAY = date(2026, 12, 14)
PHASE = 'pure_bodybuilding_phase_1_full_body'


def reviewed(client, headers, action):
    response = client.post('/training/control/review', headers=headers, json={'action': action})
    assert response.status_code == 200, response.text
    return {'action': action, 'digest': response.json()['digest']}


def confirm(client, headers, request, phrase):
    return client.post('/training/control/confirm', headers=headers, json={**request, 'confirmation': phrase})


def schedule(client, headers, days, revision=0):
    body = {**request_dates(MONDAY, days, revision=revision), 'adapt_availability': True}
    preview = client.post('/plan/selected-dates/preview', headers=headers, json=body)
    assert preview.status_code == 200, preview.text
    result = client.post('/plan/generate-week', headers=headers,
        json={**body, 'expected_preview_digest': preview.json()['schedule']['preview_digest']})
    assert result.status_code == 200, result.text
    return result.json()


def log(client, headers, session, **extra):
    exercise = session['exercises'][0]
    result = client.post(f"/workout/{session['workout_occurrence_id']}/log-set", headers=headers, json={
        'command_id': str(uuid4()), 'exercise_id': exercise['id'], 'exercise_occurrence_id': exercise['exercise_occurrence_id'],
        'set_index': 1, 'reps': 8, 'weight': 20, 'set_kind': 'work', **extra})
    assert result.status_code == 200, result.text


def test_cancel_program_and_all_are_scoped_and_persistent(scenario):
    uid, headers, client = scenario
    other = str(uuid4())
    with SessionLocal() as db:
        db.add(User(id=other, email=f'{other}@example.com', name='Other', password_hash='unused'))
        db.flush()
        db.add(WorkoutPlan(user_id=other, week_start=MONDAY, split='full_body', phase='test', payload={'sessions': []}))
        db.commit()
    state, _ = enrollment(client, headers)
    started, _ = operation(client, headers, state, 'start')
    active = started.json()
    stale = reviewed(client, headers, 'all')
    log(client, headers, active['session'], execution_context_id=active['execution_context']['id'])
    assert confirm(client, headers, stale, 'DELETE TRAINING').status_code == 409
    assert confirm(client, headers, reviewed(client, headers, 'cancel'), 'CANCEL WORKOUT').status_code == 200
    again = next_state(client, headers)
    assert again['action'] == 'start' and again['occurrence_id'] == state['occurrence_id']
    assert again['coverage']['completed'] == 0
    started, _ = operation(client, headers, again, 'start')
    log(client, headers, started.json()['session'], execution_context_id=started.json()['execution_context']['id'])
    assert confirm(client, headers, reviewed(client, headers, 'program'), 'RESET PROGRAM').status_code == 200
    assert next_state(client, headers)['mode'] == 'calendar'
    with SessionLocal() as db:
        assert db.query(WorkoutSetLog).filter_by(user_id=uid).count() == 1
        assert db.query(TrainingSequence).filter_by(user_id=uid).one().state == 'retired'
    request = reviewed(client, headers, 'all')
    assert confirm(client, headers, request, 'yes').status_code == 422
    assert confirm(client, {'Authorization': 'Bearer '+create_access_token(other)}, request, 'DELETE TRAINING').status_code == 409
    assert confirm(client, headers, request, 'DELETE TRAINING').status_code == 200
    with SessionLocal() as db:
        assert all(db.query(model).filter_by(user_id=uid).count() == 0 for model in TRAINING)
        assert db.get(User, uid).equipment_profile and db.get(User, uid).split_preference == 'full_body'
        assert db.query(WorkoutPlan).filter_by(user_id=other).count() == 1
    assert client.get('/training/recovery', headers={'Authorization':'Bearer '+create_access_token(uid)}).json()['plans'] == []


def test_adapt_original_sequence_and_replan_around_saved_set(scenario, monkeypatch):
    uid, headers, client = scenario
    enrollment(client, headers)
    fixed_clock(monkeypatch, datetime(2026, 12, 14, 16, tzinfo=UTC))
    plan = schedule(client, headers, (0, 2, 4))
    assert next_state(client, headers)['mode'] == 'calendar'
    first = plan['sessions'][0]
    log(client, headers, first, expected_placement_revision=1)
    changed = schedule(client, headers, (0, 3, 5, 6), 1)
    assert changed['sessions'][0]['workout_occurrence_id'] == first['workout_occurrence_id']
    assert [s['date'] for s in changed['sessions']] == ['2026-12-14','2026-12-17','2026-12-19','2026-12-20']
    assert sum(e['sets'] for s in changed['sessions'] for e in s['exercises']) == 88
    assert client.get('/workout/today', headers=headers).json()['exercises'][0]['completed_sets'] == 1
    assert confirm(client, headers, reviewed(client, headers, 'program'), 'RESET PROGRAM').status_code == 200
    assert len(schedule(client, headers, (1, 4))['sessions']) == 2
    with SessionLocal() as db:
        assert db.query(WorkoutSetLog).filter_by(user_id=uid).count() == 1


@pytest.mark.parametrize('phase,slots,weekly', [
    (PHASE, 315, [88,88,89,89,75,86,86,86,86,86]),
    ('pure_bodybuilding_phase_2_full_body', 310, [67,88,88,88,88,67,90,90,90,90]),
])
def test_full_phase_and_date_adaptation(scenario, phase, slots, weekly):
    from core_engine.selected_date_scheduler import SelectedWeek, place_on_selected_dates
    from datetime import timedelta
    _, headers, client = scenario
    summary = client.get('/training/volume/'+phase, headers=headers).json()
    assert summary == {'weeks': weekly, 'working_sets':sum(weekly), 'sessions':50, 'exercises':slots}
    items = native_source(phase)['items']
    assert len({tuple(e['id'] for e in i['session']['exercises']) for i in items}) == 10
    assert len({(i['source_week'],i['source_session']) for i in items}) == 50
    for ordinal, total in enumerate(weekly, 1):
        sessions = [i['session'] for i in items if i['source_week']==ordinal]
        assert len(sessions)==5
        original = [e for s in sessions for e in s['exercises']]
        assert sum(e['sets'] for e in original)==total
        if ordinal != 1:
            continue
        for offsets in [(0,4),(0,1,4),(0,2,4,6),(0,1,2,3,4)]:
            dates = tuple(MONDAY + timedelta(days=n) for n in offsets)
            week = SelectedWeek(week_start=MONDAY, dates=dates, timezone='America/New_York', local_today=MONDAY)
            placed = place_on_selected_dates({'sessions':sessions},week,placement_revision=1,preserve_grouping=len(dates)==5)
            assert [s['date'] for s in placed['sessions']]==[d.isoformat() for d in dates]
            assert [e for s in placed['sessions'] for e in s['exercises']]==original


def test_optional_frequency_without_enrollment_and_calendar_cancel(scenario, monkeypatch):
    uid, headers, client = scenario
    with SessionLocal() as db:
        user = db.get(User, uid)
        user.schedule_mode, user.days_available = 'flexible', None
        db.commit()
    instant = datetime(2026, 12, 14, 16, tzinfo=UTC)
    fixed_clock(monkeypatch, instant)
    from app import training_controls
    from app import selected_date_plans
    monkeypatch.setattr(training_controls, 'datetime', selected_date_plans.datetime)
    plan = schedule(client, headers, (0, 3, 5))
    projected = plan['sessions'][0]
    assert confirm(client, headers, reviewed(client, headers, 'cancel'), 'CANCEL WORKOUT').status_code == 200
    first = client.get('/workout/today', headers=headers).json()
    assert first['workout_occurrence_id'] != projected['workout_occurrence_id']
    log(client, headers, first, expected_placement_revision=1)
    schedule(client, headers, (0, 2, 4, 6), 1)
    assert confirm(client, headers, reviewed(client, headers, 'cancel'), 'CANCEL WORKOUT').status_code == 200
    current = client.get('/workout/today', headers=headers).json()
    assert current['workout_occurrence_id'] != first['workout_occurrence_id']
    assert current['exercises'][0]['completed_sets'] == 0
    with SessionLocal() as db:
        assert not db.query(WorkoutSetLog).filter_by(user_id=uid).count()
        latest = db.query(WorkoutPlan).filter_by(user_id=uid).one()
        assert latest.payload['sessions'][0]['placement_revision'] == latest.placement_revision == 2
        assert latest.payload['schedule']['retained_placements'] == {}
    log(client, headers, current, expected_placement_revision=2)


def test_move_missed_day_after_completed_monday(scenario, monkeypatch):
    from app.workout_identity import resolve_occurrence
    uid, headers, client = scenario
    fixed_clock(monkeypatch, datetime(2026, 12, 14, 16, tzinfo=UTC))
    first = schedule(client, headers, (0, 1, 4))['sessions'][0]
    with SessionLocal() as db:
        plan = db.query(WorkoutPlan).filter_by(user_id=uid).one()
        occurrence, frozen = resolve_occurrence(db, uid, first['workout_occurrence_id'], [plan])
        db.add(occurrence)
        db.flush()
        for exercise in frozen['exercises']:
            for index in range(1, exercise['sets'] + 1):
                db.add(WorkoutSetLog(user_id=uid, workout_id=first['session_id'], workout_occurrence_id=occurrence.id,
                    exercise_occurrence_id=exercise['exercise_occurrence_id'], primary_exercise_id=exercise['id'],
                    exercise_id=exercise['id'], set_index=index, reps=8, weight=20, set_kind='work'))
        db.commit()
        before = {row.id for row in db.query(WorkoutSetLog).filter_by(user_id=uid)}
    fixed_clock(monkeypatch, datetime(2026, 12, 16, 16, tzinfo=UTC))
    moved = schedule(client, headers, (0, 2, 4, 6), 1)
    assert moved['sessions'][0]['workout_occurrence_id'] == first['workout_occurrence_id']
    assert moved['sessions'][1]['date'] == '2026-12-16'
    assert sum(e['sets'] for s in moved['sessions'] for e in s['exercises']) == 88
    with SessionLocal() as db:
        assert before and before == {row.id for row in db.query(WorkoutSetLog).filter_by(user_id=uid)}
        from app.customized_source_calendar import _frozen_placement_matches
        plan = db.query(WorkoutPlan).filter_by(user_id=uid).one()
        saved = db.query(WorkoutOccurrence).filter_by(user_id=uid).one()
        assert _frozen_placement_matches(vars(plan), vars(saved))
        assert not _frozen_placement_matches(vars(plan), {**vars(saved), 'id': str(uuid4())})
        saved.payload['exercises'][1]['authored_constraint'] = {'status': 'declined'}
        assert _frozen_placement_matches(vars(plan), vars(saved))
        saved.payload['exercises'][1]['sets'] += 1
        assert not _frozen_placement_matches(vars(plan), vars(saved))
        saved.payload['exercises'][1]['sets'] -= 1
        plan.payload['sessions'][0]['exercises'][0]['sets'] += 1
        assert not _frozen_placement_matches(vars(plan), vars(saved))


def test_cancel_generated_replays_previous_progression(scenario, monkeypatch):
    from app import training_controls
    from test_workout_history_corrections import progression, plan, submission, log as save
    uid, headers, client = scenario
    prior = plan(uid, date(2026, 12, 7))
    assert save(client, headers, prior, submission(prior)).status_code == 200
    baseline = progression(uid)
    current = plan(uid, MONDAY)
    assert save(client, headers, current, submission(current)).status_code == 200
    assert progression(uid) != baseline
    monkeypatch.setattr(training_controls, '_current', lambda db, user: current['workout_occurrence_id'])
    result = confirm(client, headers, reviewed(client, headers, 'cancel'), 'CANCEL WORKOUT')
    assert result.status_code == 200, result.text
    assert progression(uid) == baseline
    assert confirm(client, headers, reviewed(client, headers, 'program'), 'RESET PROGRAM').status_code == 200
    from test_workout_history_corrections import undo
    result = undo(client, headers, prior)
    assert result.status_code == 200, result.text


def test_customized_reset_binds_and_deletes_only_owned_records(scenario, monkeypatch):
    from sqlalchemy import text
    from app.database import engine
    from types import SimpleNamespace
    from app import training_controls as controls
    uid, _, _ = scenario
    with engine.connect() as connection, SessionLocal(bind=connection) as db:
        assert db.get_bind().dialect.name == 'sqlite'
        monkeypatch.setattr(controls, '_customized_enabled', lambda session: True)
        user = db.get(User, uid)
        for table in ('commands', 'events', 'heads'):
            db.execute(text(f'CREATE TEMP TABLE customized_candidate_{table} (subject,request_key,proposal_id,revision)'))
            db.execute(text(f"INSERT INTO customized_candidate_{table} VALUES (:uid,'a','p',1),('other','b','p',1)"), {'uid': uid})
        before = controls.review(db, user, 'all')
        db.execute(text('UPDATE customized_candidate_heads SET revision=2 WHERE subject=:uid'), {'uid': uid})
        current = controls.review(db, user, 'all')
        assert current['digest'] != before['digest']
        controls.execute(db, user, SimpleNamespace(**current, confirmation='DELETE TRAINING'))
        for statement in controls.CUSTOMIZED:
            assert db.execute(statement, {'uid': uid}).all() == []
            assert len(db.execute(statement, {'uid': 'other'}).all()) == 1


def test_cancel_earliest_set_then_undo_later_exposure(scenario, monkeypatch):
    from app import training_controls
    from test_workout_history_corrections import progression, plan, submission, log as save, undo
    uid, headers, client = scenario
    first = plan(uid, MONDAY)
    later = plan(uid, date(2026, 12, 21))
    baseline = progression(uid)
    for visit in (first, later):
        assert save(client, headers, visit, submission(visit)).status_code == 200
    monkeypatch.setattr(training_controls, '_current', lambda db, user: first['workout_occurrence_id'])
    assert confirm(client, headers, reviewed(client, headers, 'cancel'), 'CANCEL WORKOUT').status_code == 200
    assert progression(uid)['exposure_count'] == 1
    assert undo(client, headers, later).status_code == 200
    assert progression(uid) == baseline


def test_started_undated_snapshot_cannot_be_converted(scenario, monkeypatch):
    uid, headers, client = scenario
    fixed_clock(monkeypatch, datetime(2026, 12, 14, 16, tzinfo=UTC))
    first = schedule(client, headers, (0, 2, 4))['sessions'][0]
    log(client, headers, first, expected_placement_revision=1)
    with SessionLocal() as db:
        row = db.get(WorkoutOccurrence, first['workout_occurrence_id'])
        row.placement_revision = row.scheduled_date = row.schedule_timezone = None
        db.commit()
    body = {**request_dates(MONDAY, (0, 3, 5), revision=1), 'adapt_availability': True}
    response = client.post('/plan/selected-dates/preview', headers=headers, json=body)
    assert response.status_code == 409 and 'snapshot' in response.text
