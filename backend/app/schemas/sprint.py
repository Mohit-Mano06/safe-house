import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.enums import SprintStatus


class SprintCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    goal: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None


class SprintUpdate(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    name: str | None = Field(default=None, min_length=2, max_length=150)
    goal: str | None = None
    status: SprintStatus | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None

    # Omitting these is fine; sending null is not.
    @field_validator("name", "status", mode="before")
    @classmethod
    def reject_null(cls, value):
        if value is None:
            raise ValueError("cannot be null")
        return value


class SprintResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    name: str
    goal: str | None
    status: SprintStatus
    start_date: datetime | None
    end_date: datetime | None

    model_config = ConfigDict(from_attributes=True)
