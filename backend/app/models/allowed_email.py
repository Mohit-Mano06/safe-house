import uuid
from datetime import datetime, timezone

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class AllowedEmail(Base):
    __tablename__ = "allowed_emails"
    __table_args__ = (
        CheckConstraint(
            "email = lower(email)",
            name="ck_allowed_emails_email_lower",
        ),
    )

    email: Mapped[str] = mapped_column(String(320), primary_key=True, nullable=False)
    invited_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
        server_default=func.now(),
    )