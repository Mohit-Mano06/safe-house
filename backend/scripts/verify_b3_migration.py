"""B3: destructive verification on a NEW disposable local PostgreSQL database only."""
import os
from datetime import datetime, timezone
from uuid import uuid4

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import IntegrityError

url = make_url(os.environ["DATABASE_URL"])
assert url.get_backend_name() == "postgresql"
assert url.host in {"localhost", "127.0.0.1", "::1"}
assert url.database == "safehouse_b3_test"
engine = create_engine(url)
assert engine.dialect.name == "postgresql"
assert not inspect(engine).get_table_names(), "Supply an empty disposable test database"
cfg = Config("alembic.ini")
old, new = "20261228_0003", "20270101_0004"

def current():
    with engine.connect() as c:
        return c.scalar(text("SELECT version_num FROM alembic_version"))

def run(sql, **params):
    with engine.begin() as c:
        c.execute(text(sql), params)

def row(sql, **params):
    with engine.connect() as c:
        return c.execute(text(sql), params).one()

def rejects(sql, **params):
    try:
        run(sql, **params)
    except IntegrityError:
        return
    raise AssertionError("Expected constraint violation: " + sql)

def report(msg):
    print("PASS:", msg, flush=True)

command.upgrade(cfg, "head")
assert current() == new
command.check(cfg)
report("Fresh database reaches a single head and models match schema")
command.downgrade(cfg, old)
assert current() == old and "allowed_emails" not in inspect(engine).get_table_names()
report("Downgrade from 0004 to 0003 succeeds")
u, inviter, p, m, dup = (uuid4() for _ in range(5))
now = datetime.now(timezone.utc)
for uid, email in [(u, "legacy@example.test"), (inviter, "inviter@example.test")]:
    run("INSERT INTO users(id,firebase_uid,email,created_at) VALUES(:id,:uid,:email,:now)", id=uid, uid=str(uid), email=email, now=now)
run("INSERT INTO projects(id,name,key,created_by,created_at) VALUES(:id,'B3','B3',:u,:now)", id=p,u=u,now=now)
member = "INSERT INTO project_memberships(id,project_id,user_id,role) VALUES(:id,:p,:u,:role)"
run(member,id=m,p=p,u=u,role="Admin")
run(member,id=dup,p=p,u=u,role="Member")
try:
    command.upgrade(cfg,"head")
except IntegrityError:
    assert current() == old
    assert "is_active" not in [x["name"] for x in inspect(engine).get_columns("users")]
else:
    raise AssertionError("Duplicate legacy membership should stop migration")
run("DELETE FROM project_memberships WHERE id=:id",id=dup)
run("UPDATE project_memberships SET role='Owner' WHERE id=:id",id=m)
try:
    command.upgrade(cfg,"head")
except IntegrityError:
    assert current() == old
else:
    raise AssertionError("Invalid legacy role should stop migration")
run("UPDATE project_memberships SET role='Admin' WHERE id=:id",id=m)
report("Bad legacy rows block upgrade transactionally; no silent elevation")
command.upgrade(cfg,"head")
assert current() == new
assert row("SELECT is_active, updated_at IS NOT NULL FROM users WHERE id=:id",id=u) == (True,True)
assert row("SELECT updated_at IS NOT NULL,created_by FROM projects WHERE id=:p",p=p) == (True,u)
assert row("SELECT role FROM project_memberships WHERE id=:id",id=m) == ("Admin",)
assert row("SELECT count(*) FROM allowed_emails") == (0,)
report("Existing IDs and roles preserved; audit columns populated; no implicit approvals")
from sqlalchemy.orm import Session
from app.models import User, Project

with Session(engine) as session:
    user = session.get(User, u)
    project = session.get(Project, p)
    before_user, before_project = user.updated_at, project.updated_at
    user.display_name = "B3 updated"
    project.name = "B3 updated"
    session.commit()
    assert user.updated_at > before_user and project.updated_at > before_project
rejects("UPDATE users SET is_active=NULL WHERE id=:id", id=u)
rejects("UPDATE users SET updated_at=NULL WHERE id=:id", id=u)
rejects("UPDATE projects SET updated_at=NULL WHERE id=:id", id=p)
report("ORM updates maintain timestamps; database enforces non-null audit and activation fields")
rejects(member,id=dup,p=p,u=u,role="Member")
rejects(member,id=dup,p=p,u=inviter,role="Owner")
for role in ("Viewer", "Member", "Admin"):
    run(member,id=dup,p=p,u=inviter,role=role)
    run("DELETE FROM project_memberships WHERE id=:id",id=dup)
report("Unique membership and allowed-role constraints enforced")
insert = "INSERT INTO allowed_emails(email, invited_by) VALUES(:email,:inviter)"
run(insert,email="first@example.test",inviter=None)
run(insert,email="second@example.test",inviter=inviter)
rejects(insert,email="first@example.test",inviter=None)
rejects(insert,email=None,inviter=None)
rejects(insert,email="Upper@example.test",inviter=None)
rejects(insert,email="third@example.test",inviter=uuid4())
assert row("SELECT created_at IS NOT NULL FROM allowed_emails WHERE email='first@example.test'") == (True,)
run("DELETE FROM users WHERE id=:id",id=inviter)
assert row("SELECT invited_by FROM allowed_emails WHERE email='second@example.test'") == (None,)
report("Email PK, lowercase check, nullable inviter, timestamp default and SET NULL verified")
for email in ("", " padded@example.test "):
    run(insert,email=email,inviter=None)
    run("DELETE FROM allowed_emails WHERE email=:email",email=email)
print("KNOWN GAP: direct SQL permits blank and padded lowercase email; validate all writers in EAST-23")
command.check(cfg)
command.upgrade(cfg,"head")
assert current() == new
command.downgrade(cfg,old)
assert current() == old
assert "allowed_emails" not in inspect(engine).get_table_names()
assert row("SELECT role FROM project_memberships WHERE id=:id",id=m) == ("Admin",)
command.upgrade(cfg,"head")
assert current() == new
assert row("SELECT count(*) FROM allowed_emails") == (0,)
command.check(cfg)
report("Repeat upgrade, downgrade/re-upgrade and model alignment; rollback drops approvals by design")
print("B3 POSTGRESQL CHECK PASSED")
