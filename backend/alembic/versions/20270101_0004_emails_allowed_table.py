"""Add user/project audit fields, membership constraints, and allowed_emails."""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20270101_0004"
down_revision: Union[str, None] = "20261228_0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. users: is_active + updated_at
    op.add_column(
        "users",
        sa.Column(
            "is_active",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true(),
        ),
    )
    op.add_column(
        "users",
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # 2. projects: updated_at
    op.add_column(
        "projects",
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
    )

    # 3. project_memberships: unique (project_id, user_id) + role check
    op.create_unique_constraint(
        "uq_project_memberships_project_user",
        "project_memberships",
        ["project_id", "user_id"],
    )
    op.create_check_constraint(
        "ck_project_memberships_role_valid",
        "project_memberships",
        "role IN ('Admin', 'Member', 'Viewer')",
    )

    # 4. allowed_emails table
    op.create_table(
        "allowed_emails",
        sa.Column("email", sa.String(length=320), primary_key=True, nullable=False),
        sa.Column(
            "invited_by",
            sa.Uuid(),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.func.now(),
        ),
        sa.CheckConstraint(
            "email = lower(email)",
            name="ck_allowed_emails_email_lower",
        ),
    )

def downgrade() -> None:
    op.drop_table("allowed_emails")

    op.drop_constraint(
        "ck_project_memberships_role_valid",
        "project_memberships",
        type_="check",
    )
    op.drop_constraint(
        "uq_project_memberships_project_user",
        "project_memberships",
        type_="unique",
    )

    op.drop_column("projects", "updated_at")
    op.drop_column("users", "updated_at")
    op.drop_column("users", "is_active")