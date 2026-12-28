import importlib.util
from pathlib import Path

import pytest
from alembic.operations import Operations
from alembic.runtime.environment import EnvironmentContext
from alembic.config import Config
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, text

PATH = (
    Path(__file__).parents[1]
    / "alembic/versions/20261228_0003_restrict_issue_and_sprint_values.py"
)
spec = importlib.util.spec_from_file_location("migration_0003", PATH)
migration = importlib.util.module_from_spec(spec)
spec.loader.exec_module(migration)


def run_upgrade(issue_type: str):
    engine = create_engine("sqlite://")
    config = Config()
    config.set_main_option("script_location", str(PATH.parents[1]))
    with engine.begin() as connection:
        connection.execute(
            text("CREATE TABLE issues (issue_type, status, priority)")
        )
        connection.execute(text("CREATE TABLE sprints (status)"))
        connection.execute(
            text("INSERT INTO issues VALUES (:type, 'To Do', 'Medium')"),
            {"type": issue_type},
        )
        connection.execute(text("INSERT INTO sprints VALUES ('Planned')"))

        script = ScriptDirectory.from_config(config)
        with EnvironmentContext(config, script) as environment:
            environment.configure(connection=connection)
            with Operations.context(environment.get_context()):
                migration.upgrade()

        issue = connection.execute(text("SELECT * FROM issues")).one()
        sprint = connection.execute(text("SELECT * FROM sprints")).one()
    return tuple(issue), tuple(sprint)


def test_existing_values_are_converted():
    assert run_upgrade("Quest") == (("quest", "todo", "medium"), ("planned",))


def test_unknown_value_stops_the_migration():
    with pytest.raises(RuntimeError, match="Story"):
        run_upgrade("Story")
