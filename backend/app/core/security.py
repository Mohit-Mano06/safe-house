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
        return auth.verify_id_token(token.credentials)
    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Firebase token",
        )
