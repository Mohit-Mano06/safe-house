import firebase_admin
from firebase_admin import auth, credentials
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import func, or_, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.models.allowed_email import AllowedEmail
from app.models.user import User
from app.services.approval_service import normalize_email

bearer_scheme = HTTPBearer(auto_error=False)


def initialize_firebase():
    if firebase_admin._apps:
        return

    if not settings.firebase_service_account_path or not settings.firebase_project_id:
        return

    credential = credentials.Certificate(settings.firebase_service_account_path)
    firebase_admin.initialize_app(
        credential,
        {"projectId": settings.firebase_project_id},
    )


def get_current_user(
    token: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    if token is None:
        raise HTTPException(401, "Missing or invalid Firebase token",
                            headers={"WWW-Authenticate": "Bearer"})

    try:
        initialize_firebase()
    except Exception:
        raise HTTPException(503, "Firebase authentication is unavailable") from None

    if not firebase_admin._apps:
        raise HTTPException(503, "Firebase authentication is not configured")

    try:
        claims = auth.verify_id_token(token.credentials, check_revoked=True)
    except (ValueError, auth.InvalidIdTokenError, auth.ExpiredIdTokenError,
            auth.RevokedIdTokenError, auth.UserDisabledError, auth.UserNotFoundError):
        raise HTTPException(401, "Invalid or expired Firebase token",
                            headers={"WWW-Authenticate": "Bearer"}) from None
    except Exception:
        raise HTTPException(503, "Firebase authentication is unavailable") from None

    if not isinstance(claims, dict) or not isinstance(claims.get("uid"), str):
        raise HTTPException(401, "Invalid or expired Firebase token")
    if not claims["uid"].strip() or len(claims["uid"]) > 128:
        raise HTTPException(401, "Invalid or expired Firebase token")
    if settings.firebase_project_id and claims.get("aud") != settings.firebase_project_id:
        raise HTTPException(401, "Invalid or expired Firebase token")

    email = require_approved(db, claims)
    # Only the verified identity is used. Normalize the persisted address as well.
    return {**claims, "email": email}


def require_approved(db: Session, claims: dict) -> str:
    denied = HTTPException(403, "Your account is not approved")
    provider = claims.get("firebase")
    if (
        claims.get("email_verified") is not True
        or not isinstance(provider, dict)
        or provider.get("sign_in_provider") not in {"password", "google.com"}
    ):
        raise denied
    try:
        email = normalize_email(claims.get("email"))
    except ValueError:
        raise denied from None

    uid = claims["uid"]
    try:
        if db.get(AllowedEmail, email) is None:
            raise denied
        users = db.scalars(
            select(User).where(
                or_(User.firebase_uid == uid, func.lower(func.trim(User.email)) == email)
            )
        ).all()
        for user in users:
            # Do not let a new UID claim someone's existing account.
            if user.firebase_uid != uid or not user.is_active:
                raise denied
            if user.email is not None and user.email.strip().lower() != email:
                # Changed identity needs explicit administrative reconciliation.
                raise denied
    except SQLAlchemyError:
        raise HTTPException(503, "Account approval service is unavailable") from None
    return email
