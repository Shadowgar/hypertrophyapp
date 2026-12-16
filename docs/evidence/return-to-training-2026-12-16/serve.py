"""Synthetic-only application clock; authentication keeps actual wall clock."""
import os
from datetime import datetime, date, UTC
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
url = make_url(os.environ['DATABASE_URL'])
assert (url.host, url.port, url.database, url.username) == ('127.0.0.1', 55446,
    'flexible_concurrency_qualification_recovery', 'flexible_migration_test')
with create_engine(url).connect() as connection:
    assert tuple(connection.execute(text('select current_database(),current_user')).one()) == (url.database, url.username)
from app.main import app
from app import flexible_training, selected_date_plans, workout_load_state
from app.routers import plan, workout, profile, history
class Clock(datetime):
    @classmethod
    def now(cls, tz=None):
        value = datetime(2026, 12, 16, 16, tzinfo=UTC)
        return value.astimezone(tz) if tz else value.replace(tzinfo=None)
class Day(date):
    @classmethod
    def today(cls):
        return cls(2026, 12, 16)
for module in (flexible_training, selected_date_plans, workout_load_state, plan, workout, profile, history):
    if hasattr(module, 'datetime'): module.datetime = Clock
    if hasattr(module, 'date'): module.date = Day
import uvicorn
uvicorn.run(app, host='127.0.0.1', port=8046, log_level='warning')
