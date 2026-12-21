import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class SprintCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    goal: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None


class SprintUpdate(BaseModel):
    name: str | None = None
    goal: str | None = None
    status: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None


class SprintResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    name: str
    goal: str | None
    status: str
    start_date: datetime | None
    end_date: datetime | None

    model_config = ConfigDict(from_attributes=True)
