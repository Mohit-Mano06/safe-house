"""Database approval helpers. No approval is created on normal application startup."""
from email_validator import EmailNotValidError, validate_email
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.allowed_email import AllowedEmail
from app.models.approval_bootstrap import ApprovalBootstrap


def normalize_email(value: object) -> str:
    if not isinstance(value, str):
        raise ValueError("A valid email address is required")
    email = value.strip().lower()
    try:
        validate_email(email, check_deliverability=False)
    except EmailNotValidError:
        raise ValueError("A valid email address is required") from None
    return email


def seed_first_approved_email(db: Session, value: object) -> bool:
    """One explicit bootstrap per DB, even if its allowlist later becomes empty.

    The singleton PK serializes concurrent bootstrap attempts. A pre-populated
    registry also closes bootstrap without adding a new address.
    """
    try:
        with db.begin():
            if db.get(ApprovalBootstrap, 1) is not None:
                return False
            db.add(ApprovalBootstrap(id=1))
            db.flush()
            if db.scalar(select(AllowedEmail.email).limit(1)) is not None:
                return False
            db.add(AllowedEmail(email=normalize_email(value), invited_by=None))
        return True
    except IntegrityError:
        # A competing bootstrap transaction may have won the singleton insert.
        with db.begin():
            if db.get(ApprovalBootstrap, 1) is not None:
                return False
        raise
