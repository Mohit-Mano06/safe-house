import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr


class UserCreate(BaseModel):
    firebase_uid: str
    email: EmailStr | None = None
    display_name: str | None = None


class UserResponse(BaseModel):
    id: uuid.UUID
    email: EmailStr | None
    display_name: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
