import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import get_current_user
from app.db.base import Base
from app.db.session import get_db
from app.main import app


@pytest.fixture
def api():
    """API client on an empty database, signed in as a test user."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    session_factory = sessionmaker(bind=engine)

    def override_get_db():
        with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    app.dependency_overrides[get_current_user] = lambda: {"uid": "tester"}
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def project_url(api):
    response = api.post(
        "/api/v1/projects/", json={"name": "Fixture", "key": "FIX"}
    )
    return f"/api/v1/projects/{response.json()['id']}"
