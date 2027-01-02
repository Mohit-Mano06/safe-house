from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.errors import error_responses
from app.core.security import get_current_user
from app.db.session import get_db
from app.schemas.user import UserResponse
from app.services.auth_service import get_or_create_user

router = APIRouter()


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get or create your profile",
    responses=error_responses(401, 403, 503),
)
def get_me(
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return get_or_create_user(db, firebase_user)
