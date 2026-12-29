import pytest

LISTS = ["projects", "issues", "sprints"]


@pytest.fixture
def list_url(api, project_url, request):
    """A list endpoint holding three items."""
    kind = request.param
    if kind == "projects":
        url = "/api/v1/projects/"
        bodies = [{"name": "Two", "key": "TWO"}, {"name": "Three", "key": "TRE"}]
    else:
        url = f"{project_url}/{kind}"
        bodies = [
            {"title": f"Item {n}", "issue_type": "quest"}
            if kind == "issues"
            else {"name": f"Item {n}"}
            for n in range(3)
        ]
    for body in bodies:
        assert api.post(url, json=body).status_code == 201
    return url


@pytest.mark.parametrize("list_url", LISTS, indirect=True)
def test_paging_returns_each_item_once_in_creation_order(api, list_url):
    everything = api.get(list_url).json()
    pages = [
        api.get(list_url, params={"limit": 2, "offset": offset}).json()
        for offset in (0, 2)
    ]

    assert len(everything) == 3
    assert pages[0] + pages[1] == everything
    assert api.get(list_url, params={"offset": 3}).json() == []


@pytest.mark.parametrize("list_url", LISTS, indirect=True)
@pytest.mark.parametrize(
    "params", [{"limit": 0}, {"limit": 101}, {"offset": -1}]
)
def test_out_of_range_values_return_422(api, list_url, params):
    assert api.get(list_url, params=params).status_code == 422


def test_default_limit_is_50(api, project_url):
    url = f"{project_url}/sprints"
    for n in range(51):
        api.post(url, json={"name": f"Sprint {n}"})

    names = [sprint["name"] for sprint in api.get(url).json()]

    assert names == [f"Sprint {n}" for n in range(50)]
