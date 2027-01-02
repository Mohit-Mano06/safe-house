import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.core import security
from app.db.base import Base
from app.models.allowed_email import AllowedEmail

GOOD = {
    "uid": "dev-test",
    "email": "Dev@Example.com",
    "email_verified": True,
    "firebase": {"sign_in_provider": "google.com"},
}


@pytest.fixture
def db():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as session:
        session.add(AllowedEmail(email="dev@example.com"))
        session.commit()
        yield session
    engine.dispose()


def test_approved_user_is_let_in(db):
    assert security.require_approved(db, GOOD) == "dev@example.com"


@pytest.mark.parametrize(
    "change",
    [
        {"email": "other@example.com"},
        {"email_verified": False},
        {"firebase": {"sign_in_provider": "anonymous"}},
    ],
)
def test_others_are_refused(db, change):
    with pytest.raises(HTTPException) as error:
        security.require_approved(db, {**GOOD, **change})
    assert error.value.status_code == 403


def test_empty_list_lets_nobody_in(db):
    db.delete(db.get(AllowedEmail, "dev@example.com"))
    db.commit()
    with pytest.raises(HTTPException) as error:
        security.require_approved(db, GOOD)
    assert error.value.status_code == 403
