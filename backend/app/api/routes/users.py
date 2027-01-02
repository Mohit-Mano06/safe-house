from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import error_responses
from app.core.security import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.user import UserResponse

router = APIRouter()


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get your stored user record",
    responses=error_responses(401, 403, 404, 503),
)
def current_user(
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = db.scalar(
        select(User).where(User.firebase_uid == firebase_user["uid"])
    )
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user
