"""Explicit operator command, run only after Alembic upgrade on the intended DB."""
import argparse

from sqlalchemy.exc import SQLAlchemyError

from app.core.config import settings
from app.db.session import SessionLocal
from app.services.approval_service import seed_first_approved_email


def main() -> int:
    parser = argparse.ArgumentParser(description="Initialize the approval registry once.")
    parser.add_argument("--confirm-initial-install", action="store_true",
                        help="Confirm the target database and first initialization.")
    args = parser.parse_args()
    if not args.confirm_initial_install:
        parser.error("Confirm the intended database and initial install first")
    try:
        with SessionLocal() as db:
            created = seed_first_approved_email(db, settings.safehouse_first_approved_email)
    except ValueError:
        print("Set SAFEHOUSE_FIRST_APPROVED_EMAIL to a valid single address.")
        return 1
    except SQLAlchemyError:
        print("Approval initialization failed. Check database and migration without exposing credentials.")
        return 1
    print("First approval initialized." if created else "Bootstrap already closed. No email added.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
