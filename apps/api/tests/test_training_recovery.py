"""Missed-week recovery on explicitly verified disposable synthetic accounts."""
from copy import deepcopy
from datetime import UTC, date, datetime
from uuid import uuid4

import pytest
from test_selected_date_scheduling import scenario, fixed_clock, request_dates
from test_flexible_conversion import switch_preview, assert_no_conversion
from test_flexible_lifecycle import operation, next_state, clock
from app.database import SessionLocal
from app.models import User, WorkoutPlan, WorkoutOccurrence, WorkoutSetLog, AuthoredInitialCalibration
from app.workout_identity import resolve_occurrence
from auth_test_helpers import create_access_token

PROGRAM = 'pure_bodybuilding_phase_1_full_body'


def older_plan(scenario, monkeypatch):
    uid, headers, client = scenario
    fixed_clock(monkeypatch, datetime(2026, 11, 23, 16, tzinfo=UTC))
    response = client.post('/plan/generate-week', headers=headers,
        json=request_dates(date(2026, 11, 23)))
    assert response.status_code == 200, response.text
    with SessionLocal() as db:
        plan = db.query(WorkoutPlan).filter_by(user_id=uid).one()
        saved = (plan.id, deepcopy(plan.payload), response.json())
    fixed_clock(monkeypatch, datetime(2026, 12, 16, 16, tzinfo=UTC))
    clock(monkeypatch, datetime(2026, 12, 16, 16, tzinfo=UTC))
    return saved


def recovery(client, headers):
    response = client.get('/training/recovery', headers=headers)
    assert response.status_code == 200, response.text
    return response.json()


def test_exact_owner_gap_review_convert_start_log_reload_pause_resume(scenario, monkeypatch):
    uid, headers, client = scenario
    plan_id, original, _ = older_plan(scenario, monkeypatch)
    result = client.post('/plan/selected-dates/preview', headers=headers,
        json=request_dates(date(2026, 12, 14), offsets=(2, 3, 4)))
    assert result.status_code == 409
    assert result.json()['detail']['code'] == 'training_recovery_required'
    assert 'calendar gap' in result.json()['detail']['diagnostic']
    for offset in (0, 1):
        assert client.get(f'/plan/scheduling-context?timezone=America/New_York&week_offset={offset}', headers=headers).json()['plan'] is None
    discovered = recovery(client, headers)
    assert discovered['switch_plan_id'] == plan_id
    assert discovered['plans'][0]['completed_workouts'] == 0
    assert discovered['plans'][0]['remaining_workouts'] == 3
    request, preview = switch_preview(client, headers, discovered['switch_plan_id'])
    assert preview['available']
    assert_no_conversion(uid, plan_id, original)
    command = {**request, 'preview_digest': preview['digest'], 'command_id': str(uuid4()), 'confirmed': True}
    response = client.post('/training/enroll', headers=headers, json=command)
    assert response.status_code == 200, response.text
    state = response.json()
    assert client.post('/training/enroll', headers=headers, json=command).json() == state
    started, _ = operation(client, headers, state, 'start')
    assert started.status_code == 200, started.text
    session = started.json()['session']
    exercise = session['exercises'][0]
    body = {'command_id': str(uuid4()), 'exercise_id': exercise['id'],
        'exercise_occurrence_id': exercise['exercise_occurrence_id'], 'set_index': 1,
        'reps': 8, 'weight': 20, 'set_kind': 'work',
        'execution_context_id': started.json()['execution_context']['id']}
    logged = client.post(f"/workout/{state['occurrence_id']}/log-set", headers=headers, json=body)
    assert logged.status_code == 200, logged.text
    assert next_state(client, headers)['coverage']['completed'] == 1
    assert client.get('/workout/today', headers=headers).json()['workout_occurrence_id'] == state['occurrence_id']
    paused, _ = operation(client, headers, next_state(client, headers), 'pause')
    assert paused.status_code == 200
    resumed, _ = operation(client, headers, next_state(client, headers), 'resume')
    assert resumed.status_code == 200
    assert resumed.json()['occurrence_id'] == state['occurrence_id']
    assert recovery(client, headers)['outstanding_count'] == 0
    with SessionLocal() as db:
        retained = db.get(WorkoutPlan, plan_id).payload
        assert retained['sessions'] == original['sessions']
        assert retained['flexible_supersession']['original_schedule'] == original['schedule']
        assert db.query(WorkoutSetLog).filter_by(user_id=uid).count() == 1


def test_fresh_account_discovery_is_empty_read_only_and_isolated(scenario):
    uid, headers, client = scenario
    assert recovery(client, headers) == {'plans': [], 'outstanding_count': 0, 'switch_plan_id': None,
        'next': {'mode': 'calendar', 'action': 'none'}, 'decision_owner': 'app.flexible_training._legacy_pending'}
    assert client.get('/training/recovery').status_code == 401
    with SessionLocal() as db:
        assert db.query(WorkoutPlan).filter_by(user_id=uid).count() == 0
        assert db.query(WorkoutOccurrence).filter_by(user_id=uid).count() == 0


@pytest.mark.parametrize('evidence', ['calibration', 'consent', 'partial', 'voided', 'corrected'])
def test_retained_evidence_never_becomes_unused_and_invalidates_preview(scenario, monkeypatch, evidence):
    uid, headers, client = scenario
    plan_id, original, rendered = older_plan(scenario, monkeypatch)
    request, preview = switch_preview(client, headers, plan_id)
    assert preview['available']
    session = rendered['sessions'][0]
    exercise = session['exercises'][0]
    with SessionLocal() as db:
        if evidence == 'calibration':
            db.add(AuthoredInitialCalibration(user_id=uid, revision=1, command_id=str(uuid4()),
                command_digest='a'*64, source_scope='b'*64, setup_scope='c'*64,
                workout_occurrence_id=session['workout_occurrence_id'], exercise_occurrence_id=exercise['exercise_occurrence_id'], data={}, load_context={}))
        else:
            occurrence, _ = resolve_occurrence(db, uid, session['workout_occurrence_id'], [db.get(WorkoutPlan, plan_id)])
            db.add(occurrence)
            db.flush()
            if evidence != 'consent':
                row = WorkoutSetLog(user_id=uid, workout_id=session['session_id'], workout_occurrence_id=occurrence.id,
                    exercise_occurrence_id=exercise['exercise_occurrence_id'], primary_exercise_id=exercise['id'],
                    exercise_id=exercise['id'], set_index=1, reps=8, weight=20, set_kind='work')
                if evidence in ('voided', 'corrected'):
                    row.voided_at = datetime(2026, 11, 24)
                db.add(row)
                db.flush()
                if evidence == 'corrected':
                    db.add(WorkoutSetLog(user_id=uid, workout_id=session['session_id'], workout_occurrence_id=occurrence.id,
                        exercise_occurrence_id=exercise['exercise_occurrence_id'], primary_exercise_id=exercise['id'],
                        exercise_id=exercise['id'], set_index=1, reps=9, weight=20, set_kind='work', supersedes_id=row.id))
        db.commit()
    saved = recovery(client, headers)
    assert saved['outstanding_count'] == 1
    assert saved['plans'][0]['sessions'][0]['coverage']['completed'] == (1 if evidence in ('partial', 'corrected') else 0)
    denied = client.post('/training/enroll', headers=headers, json={**request,
        'preview_digest': preview['digest'], 'command_id': str(uuid4()), 'confirmed': True})
    assert denied.status_code == 409
    assert_no_conversion(uid, plan_id, original)
    _, refreshed = switch_preview(client, headers, plan_id)
    assert not refreshed['available']
    assert any(b['code'] == 'legacy_started' for b in refreshed['blockers'])


@pytest.mark.parametrize('change', ['multiple', 'unknown', 'customized', 'later_block'])
def test_conflicting_or_unmapped_saved_work_is_visible_and_protected(scenario, monkeypatch, change):
    uid, headers, client = scenario
    plan_id, _, _ = older_plan(scenario, monkeypatch)
    with SessionLocal() as db:
        plan = db.get(WorkoutPlan, plan_id)
        payload = deepcopy(plan.payload)
        if change == 'multiple':
            db.add(WorkoutPlan(user_id=uid, week_start=date(2026, 11, 30), split='full_body', phase='maintenance', payload=deepcopy(payload)))
        elif change == 'unknown':
            payload['sessions'][0]['exercises'][0]['source_lineage'] = {}
        elif change == 'customized':
            payload['program_template_id'] = 'customized_full_body_v1'
        else:
            payload['mesocycle']['authored_week_index'] = 10
        plan.payload = payload
        db.commit()
    saved = recovery(client, headers)
    assert len(saved['plans']) == (2 if change == 'multiple' else 1)
    assert saved['switch_plan_id'] == (None if change == 'multiple' else plan_id)
    _, preview = switch_preview(client, headers, plan_id)
    assert not preview['available']
    assert_no_conversion(uid, plan_id, payload)
    with SessionLocal() as db:
        other = User(id=str(uuid4()), email=f'{uuid4()}@example.invalid', name='Synthetic isolated recovery', password_hash='unused')
        db.add(other); db.commit(); other_id = other.id
    other_headers = {'Authorization': f'Bearer {create_access_token(other_id)}'}
    assert recovery(client, other_headers)['plans'] == []
    _, other_preview = switch_preview(client, other_headers, plan_id)
    assert not other_preview['available']


def test_completed_old_plan_is_not_unfinished_and_restart_preserves_records(scenario, monkeypatch):
    uid, headers, client = scenario
    plan_id, original, rendered = older_plan(scenario, monkeypatch)
    with SessionLocal() as db:
        plan = db.get(WorkoutPlan, plan_id)
        for session in rendered['sessions']:
            occurrence, frozen = resolve_occurrence(db, uid, session['workout_occurrence_id'], [plan])
            db.add(occurrence); db.flush()
            for exercise in frozen['exercises']:
                for index in range(1, exercise['sets']+1):
                    db.add(WorkoutSetLog(user_id=uid, workout_id=session['session_id'], workout_occurrence_id=occurrence.id,
                        exercise_occurrence_id=exercise['exercise_occurrence_id'], primary_exercise_id=exercise['id'],
                        exercise_id=exercise['id'], set_index=index, reps=8, weight=20, set_kind='work'))
        db.commit()
        count = db.query(WorkoutSetLog).filter_by(user_id=uid).count()
    saved = recovery(client, headers)
    assert saved['outstanding_count'] == 0 and saved['switch_plan_id'] is None
    assert saved['plans'][0]['completed_workouts'] == 3
    assert saved['plans'][0]['remaining_workouts'] == 0
    # An explicitly reviewed new sequence is Week 1, never inferred advancement.
    request, preview = switch_preview(client, headers, None)
    assert preview['available']
    response = client.post('/training/enroll', headers=headers, json={**request,
        'preview_digest': preview['digest'], 'command_id': str(uuid4()), 'confirmed': True})
    assert response.status_code == 200, response.text
    assert response.json()['source_position'] == 0
    with SessionLocal() as db:
        assert db.get(WorkoutPlan, plan_id).payload == original
        assert db.query(WorkoutSetLog).filter_by(user_id=uid).count() == count


@pytest.mark.parametrize('instant, expected_day', [
    (datetime(2026, 12, 17, 4, 59, tzinfo=UTC), '2026-12-16'),
    (datetime(2026, 12, 17, 5, 0, tzinfo=UTC), '2026-12-17'),
])
def test_existing_sequence_routes_by_new_york_day_without_new_enrollment(scenario, monkeypatch, instant, expected_day):
    from test_flexible_lifecycle import enrollment
    uid, headers, client = scenario
    clock(monkeypatch, datetime(2026, 12, 16, 16, tzinfo=UTC))
    state, _ = enrollment(client, headers)
    started, _ = operation(client, headers, state, 'start')
    assert started.status_code == 200
    clock(monkeypatch, instant)
    saved = recovery(client, headers)
    assert saved['next']['local_day'] == expected_day
    assert saved['next']['action'] == ('active' if expected_day == '2026-12-16' else 'resume')
    paused, _ = operation(client, headers, saved['next'], 'pause')
    assert paused.status_code == 200
    assert recovery(client, headers)['next']['action'] == 'resume'
    _, preview = switch_preview(client, headers, None)
    assert not preview['available']


@pytest.mark.parametrize('second_week_consent', [False, True])
def test_restart_two_unused_weeks(scenario, monkeypatch, second_week_consent):
    uid, headers, client = scenario
    fixed_clock(monkeypatch, datetime(2026, 10, 26, 16, tzinfo=UTC))
    for monday in (date(2026, 10, 26), date(2026, 11, 2)):
        request = request_dates(monday)
        preview = client.post('/plan/selected-dates/preview', headers=headers, json=request)
        assert preview.status_code == 200, preview.text
        saved = client.post('/plan/generate-week', headers=headers, json={
            **request, 'expected_preview_digest': preview.json()['schedule']['preview_digest']})
        assert saved.status_code == 200, saved.text
    fixed_clock(monkeypatch, datetime(2026, 12, 16, 16, tzinfo=UTC))
    clock(monkeypatch, datetime(2026, 12, 16, 16, tzinfo=UTC))
    ids = recovery(client, headers)['restart_plan_ids']
    with SessionLocal() as db:
        originals = [deepcopy(db.get(WorkoutPlan, key).payload) for key in ids]
    request = dict(program_id=PROGRAM, timezone='America/New_York', restart_plan_ids=ids)
    for invalid in (ids[::-1], [ids[0], ids[0]], [ids[0], str(uuid4())]):
        assert not client.post('/training/enroll/preview', headers=headers,
            json={**request, 'restart_plan_ids': invalid}).json()['available']
    preview = client.post('/training/enroll/preview', headers=headers, json=request).json()
    assert preview['available'], preview['blockers']
    command = {**request, 'preview_digest': preview['digest'], 'command_id': str(uuid4()), 'confirmed': True}
    assert client.post('/training/enroll', headers=headers, json={**command, 'confirmed': False}).status_code == 409
    if second_week_consent:
        with SessionLocal() as db:
            occurrence, _ = resolve_occurrence(db, uid, saved.json()['sessions'][0]['workout_occurrence_id'],
                [db.get(WorkoutPlan, ids[1])])
            db.add(occurrence)
            db.commit()
        assert client.post('/training/enroll', headers=headers, json=command).status_code == 409
        with SessionLocal() as db:
            assert [db.get(WorkoutPlan, key).payload for key in ids] == originals
        return
    enrolled = client.post('/training/enroll', headers=headers, json=command)
    assert enrolled.status_code == 200, enrolled.text
    state = enrolled.json()
    assert client.post('/training/enroll', headers=headers, json=command).json() == state
    assert recovery(client, headers)['outstanding_count'] == 0
    with SessionLocal() as db:
        for key, original in zip(ids, originals):
            retained = deepcopy(db.get(WorkoutPlan, key).payload)
            link = retained.pop('flexible_supersession')
            assert link['sequence_id'] == state['sequence_id']
            retained['schedule'] = link['original_schedule']
            assert retained == original
    started, _ = operation(client, headers, state, 'start')
    assert started.status_code == 200, started.text
    session = started.json()['session']
    exercise = session['exercises'][0]
    body = {'command_id': str(uuid4()), 'exercise_id': exercise['id'],
        'exercise_occurrence_id': exercise['exercise_occurrence_id'], 'set_index': 1,
        'reps': 8, 'weight': 20, 'set_kind': 'work',
        'execution_context_id': started.json()['execution_context']['id']}
    logged = client.post(f"/workout/{state['occurrence_id']}/log-set", headers=headers, json=body)
    assert logged.status_code == 200, logged.text
    assert next_state(client, headers)['coverage']['completed'] == 1
