import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.services.auth_service import get_or_create_user


@pytest.fixture
def db():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()
    yield session
    session.close()


def test_creates_user_with_email(db):
    user = get_or_create_user(
        db,
        {"uid": "email-user", "email": "email@example.com", "name": "Email User"},
    )
    assert user.email == "email@example.com"
    assert user.display_name == "Email User"


def test_creates_user_without_email(db):
    user = get_or_create_user(db, {"uid": "phone-user"})
    assert user.email is None


def test_creates_user_without_display_name(db):
    user = get_or_create_user(db, {"uid": "phone-user"})
    assert user.display_name is None


def test_existing_user_login_without_email_preserves_email(db):
    existing = get_or_create_user(
        db,
        {"uid": "existing", "email": "existing@example.com"},
    )
    assert existing.email == "existing@example.com"

    updated = get_or_create_user(db, {"uid": "existing"})
    assert updated.email == "existing@example.com"
