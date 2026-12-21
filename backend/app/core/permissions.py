import uuid

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.project import Project, ProjectMembership
from app.services.auth_service import get_or_create_user


def require_project_access(
    db: Session,
    firebase_user: dict,
    project_id: uuid.UUID,
    allowed_roles: set[str] | None = None,
):
    user = get_or_create_user(db, firebase_user)

    project = db.get(Project, project_id)

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found",
        )

    if project.created_by == user.id:
        return user

    membership = db.scalar(
        select(ProjectMembership).where(
            ProjectMembership.project_id == project_id,
            ProjectMembership.user_id == user.id,
        )
    )

    if membership is None:
        raise HTTPException(
            status_code=403,
            detail="You are not a member of this project",
        )

    if allowed_roles is not None and membership.role not in allowed_roles:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to perform this action",
        )

    return user
