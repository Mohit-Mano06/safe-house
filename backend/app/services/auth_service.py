from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User


def get_or_create_user(db: Session, firebase_user: dict) -> User:
    firebase_uid = firebase_user["uid"]
    email = firebase_user["email"]

    user = db.scalar(
        select(User).where(User.firebase_uid == firebase_uid)
    )

    if user:
        user.email = email
        user.display_name = firebase_user.get("name")
    else:
        user = User(
            firebase_uid=firebase_uid,
            email=email,
            display_name=firebase_user.get("name"),
        )
        db.add(user)

    db.commit()
    db.refresh(user)
    return user
