import firebase_admin

from firebase_admin import auth, credentials
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings

bearer_scheme = HTTPBearer()


def initialize_firebase():
    if firebase_admin._apps:
        return

    if not settings.firebase_service_account_path:
        return

    credential = credentials.Certificate(settings.firebase_service_account_path)
    firebase_admin.initialize_app(
        credential,
        {"projectId": settings.firebase_project_id},
    )


def get_current_user(
    token: HTTPAuthorizationCredentials = Depends(bearer_scheme),
):
    initialize_firebase()

    if not firebase_admin._apps:
        raise HTTPException(
            status_code=503,
            detail="Firebase authentication is not configured",
        )

    try:
        claims = auth.verify_id_token(
            token.credentials, check_revoked=True
        )
    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Firebase token",
        )

    require_approved(claims)
    return claims


def require_approved(claims: dict) -> None:
    approved = {
        email.strip().lower()
        for email in settings.safehouse_approved_emails.split(",")
        if email.strip()
    }
    if not approved:
        raise HTTPException(503, "Access list is not configured")

    email = (claims.get("email") or "").strip().lower()
    provider = claims.get("firebase", {}).get("sign_in_provider")
    if (
        claims.get("email_verified") is not True
        or provider not in {"password", "google.com"}
        or email not in approved
    ):
        raise HTTPException(403, "Your account is not approved")
