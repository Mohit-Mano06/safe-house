from sqlalchemy import select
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
        if email:
            user.email = email
        if display_name:
            user.display_name = display_name
        db.commit()
        db.refresh(user)
        return user

    user = User(
        firebase_uid=firebase_uid,
        email=email,
        display_name=display_name,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
