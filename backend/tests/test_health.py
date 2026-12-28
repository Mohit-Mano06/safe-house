from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_endpoint():
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["message"] == "Safe House API is running"


def test_health_endpoint():
    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_old_health_endpoint_returns_404():
    response = client.get("/api/health")

    assert response.status_code == 404


def test_old_api_routes_return_404():
    old_paths = [
        "/api/auth/me",
        "/api/users/me",
        "/api/projects",
        "/api/issues",
        "/api/sprints",
    ]

    for path in old_paths:
        response = client.get(path)
        assert response.status_code == 404, (
            f"Expected {path} to return 404, got {response.status_code}"
        )
