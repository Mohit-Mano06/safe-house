import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core import security
from app.core.config import settings
from app.core.security import get_current_user
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.services import project_service


@pytest.fixture
def client():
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


def assert_error(response, status_code, code):
    assert response.status_code == status_code
    body = response.json()
    assert set(body) == {"code", "message"}
    assert body["code"] == code
    assert body["message"]


def test_invalid_token_returns_401(client, monkeypatch):
    del app.dependency_overrides[get_current_user]
    monkeypatch.setattr(security.firebase_admin, "_apps", {"test": object()})

    def reject(token, *, check_revoked):
        assert check_revoked is True
        raise ValueError("bad token")

    monkeypatch.setattr(security.auth, "verify_id_token", reject)

    response = client.get(
        "/api/v1/projects/", headers={"Authorization": "Bearer nope"}
    )

    assert_error(response, 401, "unauthorized")


def test_missing_token_uses_the_error_shape(client):
    del app.dependency_overrides[get_current_user]

    response = client.get("/api/v1/projects/")

    assert response.status_code in (401, 403)
    assert set(response.json()) == {"code", "message"}


def test_unconfigured_firebase_returns_503(client, monkeypatch):
    del app.dependency_overrides[get_current_user]
    monkeypatch.setattr(security.firebase_admin, "_apps", {})
    monkeypatch.setattr(settings, "firebase_service_account_path", "")

    response = client.get(
        "/api/v1/projects/", headers={"Authorization": "Bearer token"}
    )

    assert_error(response, 503, "service_unavailable")


def test_non_member_returns_403(client):
    created = client.post(
        "/api/v1/projects/", json={"name": "Private", "key": "PRIV"}
    )
    app.dependency_overrides[get_current_user] = lambda: {"uid": "outsider"}

    response = client.get(f"/api/v1/projects/{created.json()['id']}")

    assert_error(response, 403, "forbidden")


def test_missing_project_returns_404(client):
    response = client.get(f"/api/v1/projects/{uuid.uuid4()}")

    assert_error(response, 404, "not_found")


def test_unknown_route_returns_404(client):
    assert_error(client.get("/api/v1/nope"), 404, "not_found")


def test_duplicate_project_key_returns_409(client):
    project = {"name": "Safe House", "key": "SAFE"}
    assert client.post("/api/v1/projects/", json=project).status_code == 201

    response = client.post("/api/v1/projects/", json=project)

    assert_error(response, 409, "conflict")
    assert "SAFE" in response.json()["message"]


def test_invalid_body_returns_422(client):
    response = client.post("/api/v1/projects/", json={"name": "x"})

    assert_error(response, 422, "validation_error")
    assert "body.key" in response.json()["message"]


def test_unexpected_error_returns_500_without_details(
    client, monkeypatch, caplog
):
    def fail(db, user_id, limit, offset):
        raise RuntimeError("secret SELECT * FROM users")

    monkeypatch.setattr(project_service, "get_user_projects", fail)

    response = client.get(
        "/api/v1/projects/", headers={"Origin": settings.frontend_url}
    )

    assert_error(response, 500, "internal_error")
    assert "secret" not in response.text
    assert "secret SELECT" in caplog.text
    assert (
        response.headers["access-control-allow-origin"]
        == settings.frontend_url
    )
