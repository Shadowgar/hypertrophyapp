"""Verify synthetic originals, supersession links, receipts and execution identity."""
import json
import os
from pathlib import Path
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

url = make_url(os.environ['DATABASE_URL'])
assert (url.host, url.port, url.database, url.username) == ('127.0.0.1', 55446,
    'flexible_concurrency_qualification_recovery', 'flexible_migration_test')
with create_engine(url).connect() as connection:
    assert tuple(connection.execute(text('select current_database(),current_user')).one()) == (url.database, url.username)
from app.database import SessionLocal
from app.models import WorkoutPlan, WorkoutSetLog, TrainingSequence, WorkoutOccurrence, TrainingSequenceCommand

accounts = json.loads(Path('/dev/shm/ferravis-recovery-20261216/accounts.json').read_text())
with SessionLocal() as db:
    for name, account in accounts.items():
        uid = account['user_id']
        plan = db.query(WorkoutPlan).filter_by(user_id=uid).one()
        saved = plan.payload
        original = account['original_payload']
        assert plan.id == account['plan_id'] and plan.placement_revision == 1
        logs = db.query(WorkoutSetLog).filter_by(user_id=uid).all()
        sequences = db.query(TrainingSequence).filter_by(user_id=uid).all()
        if name == 'before':
            assert saved == original and not logs and not sequences
            print(name, 'unchanged after failed preview')
            continue
        assert len(sequences) == 1 and sequences[0].cursor == 0
        sequence = sequences[0]
        assert sequence.program_id == original['program_template_id']
        link = saved['flexible_supersession']
        assert link['sequence_id'] == sequence.id and link['original_schedule'] == original['schedule']
        assert {**{k:v for k,v in saved.items() if k!='flexible_supersession'}, 'schedule':link['original_schedule']} == original
        assert len(logs) == 1 and logs[0].reps == 8 and abs(logs[0].weight - 25 * 0.45359237) < 1e-7
        assert str(logs[0].performed_local_date) == '2026-12-16'
        current = db.query(WorkoutOccurrence).filter_by(user_id=uid, sequence_id=sequence.id, source_position=0).one()
        assert current.id == logs[0].workout_occurrence_id and current.execution_state == 'active'
        assert current.advancement is None
        operations = db.query(TrainingSequenceCommand).filter_by(user_id=uid, sequence_id=sequence.id).all()
        assert sorted(row.operation for row in operations) == ['enroll','pause','resume','start']
        print(name, 'original retained, one sequence, same first workout, one effective set, no advancement')
