import pytest
from fastapi import HTTPException

from app.core import security

GOOD = {
    "email": "Dev@Example.com",
    "email_verified": True,
    "firebase": {"sign_in_provider": "google.com"},
}


@pytest.fixture(autouse=True)
def access_list(monkeypatch):
    monkeypatch.setattr(
        security.settings, "safehouse_approved_emails", "dev@example.com"
    )


def test_approved_user_is_let_in():
    security.require_approved(GOOD)


@pytest.mark.parametrize(
    "change",
    [
        {"email": "other@example.com"},
        {"email_verified": False},
        {"firebase": {"sign_in_provider": "anonymous"}},
    ],
)
def test_others_are_refused(change):
    with pytest.raises(HTTPException) as error:
        security.require_approved({**GOOD, **change})
    assert error.value.status_code == 403


def test_empty_list_lets_nobody_in(monkeypatch):
    monkeypatch.setattr(security.settings, "safehouse_approved_emails", "")
    with pytest.raises(HTTPException) as error:
        security.require_approved(GOOD)
    assert error.value.status_code == 503
