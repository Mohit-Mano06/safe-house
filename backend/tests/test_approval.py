"""Real HTTP authorization dependency. Only Firebase verification is mocked."""
import os
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core import security
from app.core.config import settings
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.allowed_email import AllowedEmail
from app.models.approval_bootstrap import ApprovalBootstrap
from app.models.user import User
from app.services.approval_service import normalize_email, seed_first_approved_email

EMAIL = "member@example.com"
HEADERS = {"Authorization": "Bearer test-token"}


@pytest.fixture
def factory():
    pg = os.environ.get("EAST23_TEST_DATABASE_URL")
    if pg:
        url = make_url(pg)
        assert url.get_backend_name() == "postgresql"
        assert url.host in {"localhost", "127.0.0.1", "::1"}
        assert url.database == "safehouse_east23_test"
        engine = create_engine(url)
        with engine.connect() as connection:
            transaction = connection.begin()
            yield sessionmaker(bind=connection, join_transaction_mode="create_savepoint")
            transaction.rollback()
        engine.dispose()
    else:
        engine = create_engine(
            "sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool
        )
        Base.metadata.create_all(engine)
        yield sessionmaker(bind=engine)
        engine.dispose()


@pytest.fixture
def claims_and_client(factory, monkeypatch):
    claims = {
        "uid": "verified-member",
        "aud": "test-firebase-project",
        "email": EMAIL,
        "email_verified": True,
        "firebase": {"sign_in_provider": "password"},
    }
    monkeypatch.setattr(security.firebase_admin, "_apps", {"test": object()})
    monkeypatch.setattr(settings, "firebase_project_id", "test-firebase-project")
    def verified(token, *, check_revoked):
        assert token == "test-token"
        assert check_revoked is True
        return claims
    monkeypatch.setattr(security.auth, "verify_id_token", verified)
    def db_override():
        with factory() as db:
            yield db
    app.dependency_overrides[get_db] = db_override
    with TestClient(app) as client:
        yield claims, client
    app.dependency_overrides.pop(get_db, None)


def add_email(factory, email=EMAIL):
    with factory.begin() as db:
        db.add(AllowedEmail(email=email))


def users(factory):
    with factory() as db:
        return db.scalars(select(User.firebase_uid)).all()


def request(client, path="/api/v1/auth/me"):
    return client.get(path, headers=HEADERS)


@pytest.mark.parametrize("provider", ["password", "google.com"])
def test_approved_verified_provider(factory, claims_and_client, provider):
    claims, client = claims_and_client
    claims["firebase"]["sign_in_provider"] = provider
    claims["email"] = "  MEMBER@EXAMPLE.COM  "
    add_email(factory)
    result = request(client)
    assert result.status_code == 200, result.text
    assert result.json()["email"] == EMAIL
    assert request(client).json()["id"] == result.json()["id"]
    assert users(factory) == ["verified-member"]


@pytest.mark.parametrize("change", [
    {"email_verified": False}, {"email_verified": "true"},
    {"email": None}, {"email": ""}, {"email": "not-an-email"},
    {"email": "other@example.com"}, {"firebase": {"sign_in_provider": "anonymous"}},
    {"firebase": {"sign_in_provider": "custom"}}, {"firebase": None}, {"firebase": {"sign_in_provider": []}},
])
def test_wrong_claims_denied_without_provisioning(factory, claims_and_client, change):
    claims, client = claims_and_client
    add_email(factory)
    claims.update(change)
    result = request(client)
    assert result.status_code == 403
    assert result.json()["code"] == "forbidden"
    assert users(factory) == []


@pytest.mark.parametrize("change", [{"uid": ""}, {"uid": None}, {"aud": "wrong-project"}])
def test_wrong_identity_denied(factory, claims_and_client, change):
    claims, client = claims_and_client
    add_email(factory)
    claims.update(change)
    assert request(client).status_code == 401
    assert users(factory) == []


def test_missing_or_bad_token(claims_and_client, monkeypatch):
    _, client = claims_and_client
    assert client.get("/api/v1/auth/me").status_code == 401
    def invalid(*args, **kwargs):
        raise ValueError("sensitive token")
    monkeypatch.setattr(security.auth, "verify_id_token", invalid)
    result = request(client)
    assert result.status_code == 401 and "sensitive" not in result.text


@pytest.mark.parametrize("exception_name", ["ExpiredIdTokenError", "RevokedIdTokenError", "UserDisabledError"])
def test_expired_revoked_disabled_firebase(claims_and_client, monkeypatch, exception_name):
    _, client = claims_and_client
    cls = getattr(security.auth, exception_name)
    # Constructor signatures differ; an uninitialized instance is enough to exercise classification.
    problem = cls.__new__(cls)
    Exception.__init__(problem, "sensitive")
    def invalid(*args, **kwargs):
        raise problem
    monkeypatch.setattr(security.auth, "verify_id_token", invalid)
    result = request(client)
    assert result.status_code == 401 and "sensitive" not in result.text


def test_revocation_and_empty_registry(factory, claims_and_client, monkeypatch):
    _, client = claims_and_client
    monkeypatch.setenv("SAFEHOUSE_APPROVED_EMAILS", EMAIL)
    assert request(client).status_code == 403
    add_email(factory)
    assert request(client).status_code == 200
    with factory.begin() as db:
        db.delete(db.get(AllowedEmail, EMAIL))
    assert request(client).status_code == 403
    assert request(client, "/api/v1/projects/").status_code == 403
    assert users(factory) == ["verified-member"]


def test_inactive_user_denied_even_with_approval(factory, claims_and_client):
    _, client = claims_and_client
    add_email(factory)
    assert request(client).status_code == 200
    with factory.begin() as db:
        db.scalar(select(User)).is_active = False
    assert request(client).status_code == 403
    assert request(client, "/api/v1/users/me").status_code == 403


def test_uid_collision_and_changed_email(factory, claims_and_client):
    claims, client = claims_and_client
    add_email(factory)
    with factory.begin() as db:
        db.add(User(firebase_uid="different-uid", email="MEMBER@EXAMPLE.COM"))
    assert request(client).status_code == 403
    assert users(factory) == ["different-uid"]
    with factory.begin() as db:
        db.delete(db.scalar(select(User)))
        db.add(User(firebase_uid="verified-member", email="previous@example.com"))
    assert request(client).status_code == 403
    with factory() as db:
        assert db.scalar(select(User)).email == "previous@example.com"


def test_unavailable_verifier_is_503(claims_and_client, monkeypatch):
    _, client = claims_and_client
    def unavailable(*args, **kwargs):
        raise RuntimeError("private upstream detail")
    monkeypatch.setattr(security.auth, "verify_id_token", unavailable)
    response = request(client)
    assert response.status_code == 503 and "private" not in response.text


def test_unavailable_database_is_503(claims_and_client, monkeypatch):
    _, client = claims_and_client
    from sqlalchemy.orm import Session
    def unavailable(*args, **kwargs):
        raise OperationalError("private SQL", {}, Exception("private database"))
    monkeypatch.setattr(Session, "get", unavailable)
    response = request(client)
    assert response.status_code == 503 and "private" not in response.text


def test_all_protected_endpoints_deny_unapproved_claims(claims_and_client):
    _, client = claims_and_client
    ident = str(uuid4())
    operations = []
    for path, methods in app.openapi()["paths"].items():
        for method, operation in methods.items():
            if operation.get("security"):
                operations.append((method, path))
                url = path.replace("{project_id}", ident).replace("{issue_id}", ident).replace("{sprint_id}", ident)
                response = client.request(method, url, headers=HEADERS,
                                          **({"json": {}} if method in {"post", "patch", "put"} else {}))
                assert response.status_code == 403, (method, path, response.text)
    assert len(operations) >= 12
    assert client.get("/").status_code == 200
    assert client.get("/api/v1/health").status_code == 200


@pytest.mark.parametrize("value", [None, "", "  ", "not-an-email", "one@example.com,two@example.com"])
def test_invalid_seed_rolls_back(factory, value):
    with factory() as db:
        with pytest.raises(ValueError):
            seed_first_approved_email(db, value)
        assert db.get(ApprovalBootstrap, 1) is None
        assert db.scalars(select(AllowedEmail)).all() == []


def test_seed_once_even_after_revoke(factory):
    assert normalize_email("  FIRST@EXAMPLE.COM  ") == "first@example.com"
    with factory() as db:
        assert seed_first_approved_email(db, "  FIRST@EXAMPLE.COM  ") is True
    with factory() as db:
        assert seed_first_approved_email(db, "different@example.com") is False
    with factory.begin() as db:
        assert db.get(AllowedEmail, "different@example.com") is None
        db.delete(db.get(AllowedEmail, "first@example.com"))
    with factory() as db:
        assert seed_first_approved_email(db, "first@example.com") is False
        assert db.scalars(select(AllowedEmail)).all() == []
        assert db.get(ApprovalBootstrap, 1) is not None


def test_prepopulated_registry_closes_bootstrap(factory):
    add_email(factory)
    with factory() as db:
        assert seed_first_approved_email(db, "extra@example.com") is False
    with factory.begin() as db:
        assert db.get(ApprovalBootstrap, 1) is not None
        assert db.get(AllowedEmail, "extra@example.com") is None
        db.delete(db.get(AllowedEmail, EMAIL))
    with factory() as db:
        assert seed_first_approved_email(db, EMAIL) is False


@pytest.mark.skipif(not os.environ.get("EAST23_TEST_DATABASE_URL"),
                    reason="Concurrency requires isolated PostgreSQL")
@pytest.mark.parametrize("same_uid", [True, False])
def test_concurrent_first_login_on_postgres(monkeypatch, same_uid):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier, local
    from sqlalchemy import event, delete
    from app.services.auth_service import get_or_create_user
    from fastapi import HTTPException

    url = make_url(os.environ["EAST23_TEST_DATABASE_URL"])
    assert url.get_backend_name() == "postgresql"
    assert url.host in {"localhost", "127.0.0.1", "::1"}
    assert url.database == "safehouse_east23_test"
    engine = create_engine(url)
    make_session = sessionmaker(bind=engine)
    unique = uuid4().hex
    email = f"{unique}@example.com"
    uid = f"race-{unique}"
    uid2 = uid if same_uid else f"other-{unique}"
    barrier = Barrier(2)
    seen = local()

    @event.listens_for(engine, "after_cursor_execute")
    def synchronize_initial_lookup(conn, cursor, statement, parameters, context, executemany):
        if ("WHERE users.firebase_uid =" in statement
                and statement.lstrip().upper().startswith("SELECT")
                and not getattr(seen, "ready", False)):
            seen.ready = True
            barrier.wait(timeout=10)

    def login(identity):
        with make_session() as db:
            try:
                account = get_or_create_user(db, {"uid": identity, "email": email})
                return 200, account.id
            except HTTPException as error:
                return error.status_code, None

    try:
        # Both verified requests have passed eligibility before reaching the
        # provisioning service. Force both initial SELECTs before either INSERT.
        with ThreadPoolExecutor(max_workers=2) as executor:
            results = list(executor.map(login, [uid, uid2]))
        if same_uid:
            assert [x[0] for x in results] == [200, 200]
            assert results[0][1] == results[1][1]
        else:
            assert sorted(x[0] for x in results) == [200, 403]
        with make_session() as db:
            assert len(db.scalars(select(User).where(User.email == email)).all()) == 1
    finally:
        with make_session.begin() as db:
            db.execute(delete(User).where(User.email == email))
        engine.dispose()
