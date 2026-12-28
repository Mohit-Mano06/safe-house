"""convert issue and sprint values to the allowed set

Revision ID: 20261228_0003
Revises: 20261221_0002
Create Date: 2026-12-28
"""

from typing import Sequence, Union

from alembic import context, op
import sqlalchemy as sa


revision: str = "20261228_0003"
down_revision: Union[str, None] = "20261221_0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

# Frozen here on purpose: a migration must not change when the app's enums do.
COLUMNS = {
    ("issues", "issue_type"): (
        "chapter",
        "mission",
        "challenge",
        "quest",
        "spike",
    ),
    ("issues", "status"): ("todo", "in_progress", "done"),
    ("issues", "priority"): ("low", "medium", "high"),
    ("sprints", "status"): ("planned", "active", "completed"),
}


def normalized(column):
    """'To Do' -> 'todo', 'In Progress' -> 'in_progress', 'High' -> 'high'."""
    value = sa.func.replace(
        sa.func.replace(sa.func.lower(sa.func.trim(column)), "-", "_"),
        " ",
        "_",
    )
    return sa.case((value == "to_do", "todo"), else_=value)


def upgrade() -> None:
    for (table_name, column_name), allowed in COLUMNS.items():
        column = sa.column(column_name, sa.String())
        table = sa.table(table_name, column)

        if not context.is_offline_mode():
            unknown = (
                op.get_bind()
                .execute(
                    sa.select(column)
                    .select_from(table)
                    .where(normalized(column).not_in(allowed))
                    .distinct()
                )
                .scalars()
                .all()
            )
            if unknown:
                raise RuntimeError(
                    f"Cannot convert {table_name}.{column_name}: unknown "
                    f"values {unknown}. Change them to one of {list(allowed)} "
                    "and run the migration again."
                )

        op.execute(table.update().values({column_name: normalized(column)}))


def downgrade() -> None:
    # The original spelling is not recorded, and the old code accepts any text.
    pass
