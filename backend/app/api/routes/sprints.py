import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.pagination import Pagination
from app.core.errors import error_responses
from app.core.permissions import require_project_access
from app.core.security import get_current_user
from app.db.session import get_db
from app.schemas.sprint import (
    SprintCreate,
    SprintResponse,
    SprintUpdate,
)
from app.services import sprint_service

router = APIRouter()


@router.post(
    "/projects/{project_id}/sprints",
    response_model=SprintResponse,
    status_code=201,
    summary="Create a sprint in a project",
    responses=error_responses(401, 403, 404, 422, 503),
)
def create_sprint(
    project_id: uuid.UUID,
    data: SprintCreate,
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_project_access(
        db,
        firebase_user,
        project_id,
        {"Admin", "Member"},
    )
    return sprint_service.create_sprint(db, project_id, data.model_dump())


@router.get(
    "/projects/{project_id}/sprints",
    response_model=list[SprintResponse],
    summary="List a project's sprints",
    responses=error_responses(401, 403, 404, 422, 503),
)
def list_sprints(
    project_id: uuid.UUID,
    page: Pagination = Depends(),
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_project_access(
        db,
        firebase_user,
        project_id,
    )
    return sprint_service.get_project_sprints(
        db, project_id, page.limit, page.offset
    )


@router.patch(
    "/sprints/{sprint_id}",
    response_model=SprintResponse,
    summary="Update a sprint",
    responses=error_responses(401, 403, 404, 422, 503),
)
def update_sprint(
    sprint_id: uuid.UUID,
    data: SprintUpdate,
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sprint = sprint_service.get_sprint(db, sprint_id)
    if not sprint:
        raise HTTPException(status_code=404, detail="Sprint not found")
    require_project_access(
        db,
        firebase_user,
        sprint.project_id,
        {"Admin", "Member"},
    )
    return sprint_service.update_sprint(
        db,
        sprint,
        data.model_dump(exclude_unset=True),
    )
