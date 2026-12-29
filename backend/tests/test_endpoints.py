import uuid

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
    sign_in("owner")
    yield TestClient(app)
    app.dependency_overrides.clear()


def sign_in(uid: str):
    app.dependency_overrides[get_current_user] = lambda: {"uid": uid}


@pytest.fixture
def project_url(client):
    response = client.post(
        "/api/v1/projects/", json={"name": "Paths", "key": "PATHS"}
    )
    return f"/api/v1/projects/{response.json()['id']}"


def test_issue_endpoints(client, project_url):
    created = client.post(
        f"{project_url}/issues",
        json={"title": "First", "issue_type": "quest"},
    )
    assert created.status_code == 201
    issue_url = f"/api/v1/issues/{created.json()['id']}"

    assert len(client.get(f"{project_url}/issues").json()) == 1

    updated = client.patch(issue_url, json={"title": "Renamed"})
    assert updated.json()["title"] == "Renamed"

    assert client.delete(issue_url).status_code == 204
    assert client.get(f"{project_url}/issues").json() == []


def test_sprint_endpoints(client, project_url):
    created = client.post(f"{project_url}/sprints", json={"name": "Sprint 1"})
    assert created.status_code == 201
    sprint_url = f"/api/v1/sprints/{created.json()['id']}"

    assert len(client.get(f"{project_url}/sprints").json()) == 1

    updated = client.patch(sprint_url, json={"goal": "Ship"})
    assert updated.json()["goal"] == "Ship"


def test_non_member_is_forbidden(client, project_url):
    issue = client.post(
        f"{project_url}/issues",
        json={"title": "First", "issue_type": "quest"},
    ).json()
    sprint = client.post(
        f"{project_url}/sprints", json={"name": "Sprint 1"}
    ).json()
    sign_in("outsider")

    responses = [
        client.get(f"{project_url}/issues"),
        client.get(f"{project_url}/sprints"),
        client.patch(f"/api/v1/issues/{issue['id']}", json={"title": "No"}),
        client.delete(f"/api/v1/issues/{issue['id']}"),
        client.patch(f"/api/v1/sprints/{sprint['id']}", json={"goal": "No"}),
    ]

    assert [response.status_code for response in responses] == [403] * 5


@pytest.mark.parametrize(
    ("method", "path"),
    [
        ("post", "/api/v1/issues/{id}"),
        ("get", "/api/v1/issues/{id}"),
        ("patch", "/api/v1/issues/item/{id}"),
        ("delete", "/api/v1/issues/item/{id}"),
        ("post", "/api/v1/sprints/{id}"),
        ("get", "/api/v1/sprints/{id}"),
        ("patch", "/api/v1/sprints/item/{id}"),
    ],
)
def test_old_paths_no_longer_work(client, method, path):
    response = client.request(method, path.format(id=uuid.uuid4()))

    # 405 where the new path shares the URL but not the method.
    assert response.status_code in (404, 405)
