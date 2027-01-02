"""Record one-time approval bootstrap without reseeding revoked accounts."""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "20270102_0005"
down_revision: Union[str, None] = "20270101_0004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "approval_bootstrap",
        sa.Column("id", sa.Integer(), autoincrement=False, nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=False,
                  server_default=sa.func.now()),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint("id = 1", name="ck_approval_bootstrap_singleton"),
    )


def downgrade() -> None:
    op.drop_table("approval_bootstrap")
