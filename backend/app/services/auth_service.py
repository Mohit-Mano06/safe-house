from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.user import User


def get_or_create_user(db: Session, firebase_user: dict) -> User:
    firebase_uid = firebase_user.get("uid")
    if not firebase_uid:
        raise ValueError("Firebase user UID is missing")

    email = firebase_user.get("email") or None
    display_name = (
        firebase_user.get("name")
        or firebase_user.get("display_name")
    )

    user = db.scalar(
        select(User).where(User.firebase_uid == firebase_uid)
    )

    if user:
        if not user.is_active:
            raise HTTPException(403, "Your account is not approved")
        if email:
            user.email = email
        if display_name:
            user.display_name = display_name
    else:
        user = User(
            firebase_uid=firebase_uid,
            email=email,
            display_name=display_name,
        )
        db.add(user)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        # A concurrent first request may have already created the same UID.
        existing = db.scalar(select(User).where(User.firebase_uid == firebase_uid))
        if existing is not None:
            if not existing.is_active or (email and existing.email != email):
                raise HTTPException(403, "Your account is not approved") from None
            return existing
        if email and db.scalar(select(User.id).where(
            func.lower(func.trim(User.email)) == email.strip().lower()
        ).limit(1)) is not None:
            raise HTTPException(403, "Your account is not approved") from None
        raise
    db.refresh(user)
    return user
