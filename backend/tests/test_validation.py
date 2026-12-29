import pytest

ISSUE = {"title": "First", "issue_type": "quest"}


def test_valid_issue_gets_lowercase_defaults(api, project_url):
    response = api.post(f"{project_url}/issues", json=ISSUE)

    assert response.status_code == 201
    assert response.json()["status"] == "todo"
    assert response.json()["priority"] == "medium"


@pytest.mark.parametrize(
    "change",
    [{"issue_type": "bug"}, {"priority": "Medium"}, {"priority": None}],
)
def test_invalid_issue_is_not_saved(api, project_url, change):
    response = api.post(f"{project_url}/issues", json=ISSUE | change)

    assert response.status_code == 422
    assert api.get(f"{project_url}/issues").json() == []


@pytest.mark.parametrize(
    "change",
    [
        {"title": None},
        {"title": ""},
        {"status": None},
        {"status": "To Do"},
        {"priority": None},
        {"priority": "urgent"},
    ],
)
def test_invalid_issue_update_is_not_saved(api, project_url, change):
    issue = api.post(f"{project_url}/issues", json=ISSUE).json()

    response = api.patch(f"/api/v1/issues/{issue['id']}", json=change)

    assert response.status_code == 422
    assert api.get(f"{project_url}/issues").json() == [issue]


def test_optional_issue_fields_can_be_cleared(api, project_url):
    issue = api.post(
        f"{project_url}/issues", json=ISSUE | {"description": "text"}
    ).json()

    response = api.patch(
        f"/api/v1/issues/{issue['id']}",
        json={"description": None, "status": "in_progress"},
    )

    assert response.status_code == 200
    assert response.json()["description"] is None
    assert response.json()["status"] == "in_progress"


def test_project_validation(api):
    valid = {"name": "Valid", "key": "VALID"}
    assert api.post("/api/v1/projects/", json=valid).status_code == 201

    invalid = {"name": "Invalid", "key": "lower"}
    assert api.post("/api/v1/projects/", json=invalid).status_code == 422
    assert len(api.get("/api/v1/projects/").json()) == 1


def test_sprint_validation(api, project_url):
    created = api.post(f"{project_url}/sprints", json={"name": "Sprint 1"})
    assert created.json()["status"] == "planned"
    url = f"/api/v1/sprints/{created.json()['id']}"

    assert api.patch(url, json={"status": "active"}).status_code == 200
    for invalid in ({"status": "Active"}, {"status": None}, {"name": None}):
        assert api.patch(url, json=invalid).status_code == 422
    assert api.get(f"{project_url}/sprints").json()[0]["status"] == "active"


def test_users_me_hides_firebase_uid(api):
    api.get("/api/v1/auth/me")

    response = api.get("/api/v1/users/me")

    assert response.status_code == 200
    assert "firebase_uid" not in response.json()
