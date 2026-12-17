"""Authenticated Flexible training commands; deterministic decision owner is flexible_training."""
from datetime import date
from typing import Annotated, Literal
from fastapi import APIRouter, Depends
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session
from ..database import get_db
from ..deps import get_current_user
from ..models import User
from .. import flexible_training as lifecycle, training_controls

router = APIRouter()
Db = Annotated[Session, Depends(get_db)]
CurrentUser = Annotated[User, Depends(get_current_user)]


class EnrollmentPreview(BaseModel):
    model_config = ConfigDict(extra='forbid')
    program_id: str
    timezone: str = Field(min_length=1, max_length=64)
    expected_sessions_per_week: int | None = Field(default=None, ge=1, le=7, strict=True)
    switch_plan_id: str | None = None
    restart_plan_ids: list[str] | None = Field(default=None, min_length=2, max_length=2)


class Enrollment(EnrollmentPreview):
    preview_digest: str = Field(min_length=64, max_length=64)
    command_id: str = Field(min_length=1, max_length=128)
    confirmed: bool = Field(strict=True)


class SequenceCommand(BaseModel):
    model_config = ConfigDict(extra='forbid')
    command_id: str = Field(min_length=1, max_length=128)
    expected_revision: int = Field(ge=1, strict=True)
    occurrence_id: str | None
    expected_digest: str = Field(min_length=64, max_length=64)
    expected_local_day: date
    confirmed: bool = Field(strict=True)
    reason: str | None = Field(default=None, max_length=500)


@router.get('/training/next')
def next_workout(db: Db, current_user: CurrentUser):
    return lifecycle.next_training(db, current_user)


@router.get('/training/recovery')
def recovery(db: Db, current_user: CurrentUser):
    return lifecycle.recovery_context(db, current_user)


@router.post('/training/enroll/preview')
def preview(payload: EnrollmentPreview, db: Db, current_user: CurrentUser):
    return lifecycle.enrollment_preview(db, current_user, payload)[0]


@router.post('/training/enroll')
def enroll(payload: Enrollment, db: Db, current_user: CurrentUser):
    return lifecycle.enroll(db, current_user, payload)


@router.get('/training/volume/{program_id}')
def program_volume(program_id: str, current_user: CurrentUser):
    from fastapi import HTTPException
    from ..flexible_source import AUTHORED_PROGRAMS, native_source
    if program_id not in AUTHORED_PROGRAMS:
        raise HTTPException(404, 'Choose an Authored program.')
    items = native_source(program_id)['items']
    weeks = [0] * max(item['source_week'] for item in items)
    exercises = 0
    for item in items:
        for exercise in item['session']['exercises']:
            weeks[item['source_week'] - 1] += exercise['sets']
            exercises += 1
    return {'weeks': weeks, 'sessions': len(items), 'working_sets': sum(weeks), 'exercises': exercises}


class ControlReview(BaseModel):
    model_config = ConfigDict(extra='forbid')
    action: Literal['cancel', 'program', 'all']


class ControlConfirmation(ControlReview):
    digest: str = Field(min_length=64, max_length=64)
    confirmation: str = Field(max_length=32)


@router.post('/training/control/review')
def review_control(payload: ControlReview, db: Db, current_user: CurrentUser):
    return training_controls.review(db, current_user, payload.action)


@router.post('/training/control/confirm')
def confirm_control(payload: ControlConfirmation, db: Db, current_user: CurrentUser):
    return training_controls.execute(db, current_user, payload)


@router.post('/training/{sequence_id}/{operation}')
def command(sequence_id: str, operation: str, payload: SequenceCommand, db: Db, current_user: CurrentUser):
    return lifecycle.command(db, current_user, sequence_id, operation, payload)
