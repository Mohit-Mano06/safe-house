from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, Integer, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ApprovalBootstrap(Base):
    """Durable marker preventing a repeat of initial allowlist seeding."""
    __tablename__ = "approval_bootstrap"
    __table_args__ = (CheckConstraint("id = 1", name="ck_approval_bootstrap_singleton"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=False)
    completed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
