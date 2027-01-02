import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.pagination import Pagination
from app.core.errors import error_responses
from app.core.permissions import require_project_access
from app.core.security import get_current_user
from app.db.session import get_db
from app.schemas.project import ProjectCreate, ProjectResponse
from app.services import project_service
from app.services.auth_service import get_or_create_user

router = APIRouter()


@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=201,
    summary="Create a project",
    responses=error_responses(401, 403, 409, 422, 503),
)
def create_project(
    data: ProjectCreate,
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = get_or_create_user(db, firebase_user)
    try:
        return project_service.create_project(db, data.model_dump(), user.id)
    except IntegrityError:
        db.rollback()
        if not project_service.get_project_by_key(db, data.key):
            raise
        raise HTTPException(
            status_code=409,
            detail=f"A project with key {data.key} already exists",
        )


@router.get(
    "/",
    response_model=list[ProjectResponse],
    summary="List your projects",
    responses=error_responses(401, 403, 422, 503),
)
def list_projects(
    page: Pagination = Depends(),
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    user = get_or_create_user(db, firebase_user)
    return project_service.get_user_projects(
        db, user.id, page.limit, page.offset
    )


@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
    summary="Get a project",
    responses=error_responses(401, 403, 404, 422, 503),
)
def get_project(
    project_id: uuid.UUID,
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_project_access(
        db,
        firebase_user,
        project_id,
    )
    project = project_service.get_project(db, project_id)
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project
