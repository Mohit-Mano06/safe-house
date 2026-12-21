import uuid

from pydantic import BaseModel, ConfigDict, Field


class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    key: str = Field(
        min_length=2,
        max_length=20,
        pattern=r"^[A-Z][A-Z0-9]*$",
    )
    description: str | None = None


class ProjectResponse(BaseModel):
    id: uuid.UUID
    name: str
    key: str
    description: str | None
    created_by: uuid.UUID

    model_config = ConfigDict(from_attributes=True)
