import uuid

import pytest

ISSUE = {"title": "First", "issue_type": "quest"}
FIELDS = ["parent_id", "sprint_id", "assignee_id"]


@pytest.fixture
def other_project_ids(api):
    """IDs that exist, but belong to a different project."""
    project = api.post(
        "/api/v1/projects/", json={"name": "Other", "key": "OTHER"}
    ).json()
    url = f"/api/v1/projects/{project['id']}"
    return {
        "parent_id": api.post(f"{url}/issues", json=ISSUE).json()["id"],
        "sprint_id": api.post(
            f"{url}/sprints", json={"name": "Elsewhere"}
        ).json()["id"],
    }


@pytest.mark.parametrize("field", FIELDS)
def test_unknown_id_is_rejected_on_create(api, project_url, field):
    response = api.post(
        f"{project_url}/issues", json=ISSUE | {field: str(uuid.uuid4())}
    )

    assert response.status_code == 422
    assert f"body.{field}" in response.json()["message"]
    assert api.get(f"{project_url}/issues").json() == []


@pytest.mark.parametrize("field", ["parent_id", "sprint_id"])
def test_id_from_another_project_is_rejected(
    api, project_url, other_project_ids, field
):
    response = api.post(
        f"{project_url}/issues",
        json=ISSUE | {field: other_project_ids[field]},
    )

    assert response.status_code == 422


@pytest.mark.parametrize("field", ["sprint_id", "assignee_id"])
def test_unknown_id_is_rejected_on_update(api, project_url, field):
    issue = api.post(f"{project_url}/issues", json=ISSUE).json()

    response = api.patch(
        f"/api/v1/issues/{issue['id']}", json={field: str(uuid.uuid4())}
    )

    assert response.status_code == 422
    assert api.get(f"{project_url}/issues").json() == [issue]


def test_valid_references_are_accepted_and_can_be_cleared(api, project_url):
    me = api.get("/api/v1/auth/me").json()["id"]
    parent = api.post(f"{project_url}/issues", json=ISSUE).json()["id"]
    sprint = api.post(
        f"{project_url}/sprints", json={"name": "Sprint 1"}
    ).json()["id"]
    ids = {"parent_id": parent, "sprint_id": sprint, "assignee_id": me}

    created = api.post(f"{project_url}/issues", json=ISSUE | ids)
    assert created.status_code == 201

    cleared = api.patch(
        f"/api/v1/issues/{created.json()['id']}",
        json={"sprint_id": None, "assignee_id": None},
    )
    assert cleared.status_code == 200
