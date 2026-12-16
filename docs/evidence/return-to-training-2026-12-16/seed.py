"""Create fresh synthetic accounts only; no reset or existing-record adoption."""
import os, json
from pathlib import Path
from uuid import uuid4
from datetime import datetime, UTC, date
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
url=make_url(os.environ['DATABASE_URL'])
assert (url.host,url.port,url.database,url.username)==('127.0.0.1',55446,'flexible_concurrency_qualification_recovery','flexible_migration_test')
with create_engine(url).connect() as connection:
    assert tuple(connection.execute(text('select current_database(),current_user')).one())==(url.database,url.username)
from app.database import SessionLocal
from app.models import User, WorkoutPlan, UserInterfacePreference
from app.program_loader import load_program_template
from app.security import create_access_token
from app.main import app
from fastapi.testclient import TestClient
from app.routers import plan, workout
from app import selected_date_plans
class OldClock(datetime):
    @classmethod
    def now(cls,tz=None):
        value=datetime(2026,11,23,16,tzinfo=UTC)
        return value.astimezone(tz) if tz else value.replace(tzinfo=None)
plan.datetime=OldClock
workout.datetime=OldClock
selected_date_plans.datetime=OldClock
program='pure_bodybuilding_phase_1_full_body'
accounts={}
client=TestClient(app)
for name in ('before','mobile','large-iphone','desktop'):
    uid=str(uuid4())
    with SessionLocal() as db:
        db.add(User(id=uid,email=f'recovery-{uid}@example.invalid',password_hash='unused',name='Synthetic recovery',
            age=34,weight=80,gender='prefer_not_to_say',nutrition_phase='maintenance',weak_areas=[],
            selected_program_id=program,program_selection_mode='manual',split_preference='full_body',
            equipment_profile=sorted({tag for week in load_program_template(program)['authored_weeks'] for session in week['sessions'] for ex in session['exercises'] for tag in ex.get('equipment_tags',[])}),
            movement_restrictions=[],days_available=3,training_location='gym',onboarding_answers={},scheduling_timezone='America/New_York'))
        db.flush();db.add(UserInterfacePreference(user_id=uid,theme_family='classic',appearance='dark',weight_unit='lb',revision=1));db.commit()
    token=create_access_token(uid,'unused')
    response=client.post('/plan/generate-week',headers={'Authorization':'Bearer '+token},json={
        'template_id':program,'week_start':'2026-11-23','selected_dates':['2026-11-24','2026-11-27','2026-11-29'],
        'timezone':'America/New_York','target_days':3,'expected_placement_revision':0})
    assert response.status_code==200,response.text
    with SessionLocal() as db:
        saved=db.query(WorkoutPlan).filter_by(user_id=uid).one()
        accounts[name]={'user_id':uid,'token':token,'plan_id':saved.id,'original_payload':saved.payload}
output=Path('/dev/shm/ferravis-recovery-20261216/accounts.json')
output.write_text(json.dumps(accounts));output.chmod(0o600)
print('Created four synthetic historical-plan accounts; private fixture identities retained locally.')
