import uuid

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.enums import IssueStatus, IssueType, Priority


class IssueCreate(BaseModel):
    model_config = ConfigDict(use_enum_values=True, validate_default=True)

    title: str = Field(min_length=1, max_length=255)
    description: str | None = None
    issue_type: IssueType
    priority: Priority = Priority.MEDIUM
    parent_id: uuid.UUID | None = None
    assignee_id: uuid.UUID | None = None
    sprint_id: uuid.UUID | None = None
    story_points: int | None = Field(default=None, ge=0)


class IssueUpdate(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    title: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    status: IssueStatus | None = None
    priority: Priority | None = None
    assignee_id: uuid.UUID | None = None
    sprint_id: uuid.UUID | None = None
    story_points: int | None = Field(default=None, ge=0)

    # Omitting these is fine; sending null is not.
    @field_validator("title", "status", "priority", mode="before")
    @classmethod
    def reject_null(cls, value):
        if value is None:
            raise ValueError("cannot be null")
        return value


class IssueResponse(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    parent_id: uuid.UUID | None
    title: str
    description: str | None
    issue_type: IssueType
    status: IssueStatus
    priority: Priority
    story_points: int | None
    assignee_id: uuid.UUID | None
    sprint_id: uuid.UUID | None

    model_config = ConfigDict(from_attributes=True)
