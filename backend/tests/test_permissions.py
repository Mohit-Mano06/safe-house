import uuid

import pytest
from fastapi import HTTPException
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.permissions import require_project_access
from app.db.base import Base
from app.models.project import Project, ProjectMembership
from app.models.sprint import Sprint
from app.models.user import User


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


def firebase_user(uid: str, email: str | None = "user@example.com", name=None):
    user = {"uid": uid}
    if email is not None:
        user["email"] = email
    if name is not None:
        user["name"] = name
    return user


def test_project_creator_has_admin_access(db):
    project = Project(name="Creator", key="CREATOR", created_by=uuid.uuid4())
    db.add(project)
    db.flush()
    creator = User(
        firebase_uid="creator",
        email="creator@example.com",
    )
    db.add(creator)
    db.flush()
    project.created_by = creator.id
    db.commit()

    returned = require_project_access(
        db,
        firebase_user("creator"),
        project.id,
    )
    assert returned.id == creator.id


def test_project_member_access(db):
    creator = User(firebase_uid="owner", email="owner@example.com")
    member = User(firebase_uid="member", email="member@example.com")
    db.add_all([creator, member])
    db.flush()
    project = Project(name="Team", key="TEAM", created_by=creator.id)
    db.add(project)
    db.flush()
    db.add(
        ProjectMembership(
            project_id=project.id,
            user_id=member.id,
            role="Member",
        )
    )
    db.commit()

    returned = require_project_access(
        db,
        firebase_user("member"),
        project.id,
    )
    assert returned.id == member.id


def test_non_member_access_is_forbidden(db):
    creator = User(firebase_uid="owner", email="owner@example.com")
    outsider = User(firebase_uid="outsider", email="outsider@example.com")
    db.add_all([creator, outsider])
    db.flush()
    project = Project(name="Private", key="PRIVATE", created_by=creator.id)
    db.add(project)
    db.commit()

    with pytest.raises(HTTPException) as exc:
        require_project_access(
            db,
            firebase_user("outsider"),
            project.id,
        )
    assert exc.value.status_code == 403


@pytest.mark.parametrize(
    ("role", "allowed", "status"),
    [
        ("Viewer", None, 200),
        ("Viewer", {"Admin", "Member"}, 403),
        ("Member", {"Admin", "Member"}, 200),
    ],
)
def test_issue_role_permissions(db, role, allowed, status):
    creator = User(firebase_uid="owner", email="owner@example.com")
    user = User(firebase_uid="role-user", email="role@example.com")
    db.add_all([creator, user])
    db.flush()
    project = Project(name="Roles", key="ROLES", created_by=creator.id)
    db.add(project)
    db.flush()
    db.add(
        ProjectMembership(
            project_id=project.id,
            user_id=user.id,
            role=role,
        )
    )
    db.commit()

    if status == 403:
        with pytest.raises(HTTPException) as exc:
            require_project_access(
                db,
                firebase_user("role-user"),
                project.id,
                allowed,
            )
        assert exc.value.status_code == 403
    else:
        returned = require_project_access(
            db,
            firebase_user("role-user"),
            project.id,
            allowed,
        )
        assert returned.id == user.id


def test_non_member_cannot_modify_sprint(db):
    creator = User(firebase_uid="owner", email="owner@example.com")
    outsider = User(firebase_uid="outsider", email="outsider@example.com")
    db.add_all([creator, outsider])
    db.flush()
    project = Project(name="Sprint", key="SPRINT", created_by=creator.id)
    db.add(project)
    db.flush()
    sprint = Sprint(project_id=project.id, name="Sprint 1")
    db.add(sprint)
    db.commit()

    with pytest.raises(HTTPException) as exc:
        require_project_access(
            db,
            firebase_user("outsider"),
            sprint.project_id,
            {"Admin", "Member"},
        )
    assert exc.value.status_code == 403
