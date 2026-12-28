import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.pagination import Pagination
from app.core.errors import error_responses
from app.core.permissions import require_project_access
from app.core.security import get_current_user
from app.db.session import get_db
from app.schemas.issue import IssueCreate, IssueResponse, IssueUpdate
from app.services import issue_service

router = APIRouter()


def require_valid_references(db: Session, project_id, data: dict):
    field = issue_service.find_invalid_reference(db, project_id, data)
    if field:
        raise HTTPException(
            status_code=422,
            detail=f"body.{field}: not found in this project",
        )


@router.post(
    "/projects/{project_id}/issues",
    response_model=IssueResponse,
    status_code=201,
    summary="Create an issue in a project",
    responses=error_responses(401, 403, 404, 422, 503),
)
def create_issue(
    project_id: uuid.UUID,
    data: IssueCreate,
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    require_project_access(
        db,
        firebase_user,
        project_id,
        {"Admin", "Member"},
    )
    values = data.model_dump()
    require_valid_references(db, project_id, values)
    return issue_service.create_issue(db, project_id, values)


@router.get(
    "/projects/{project_id}/issues",
    response_model=list[IssueResponse],
    summary="List a project's issues",
    responses=error_responses(401, 403, 404, 422, 503),
)
def list_issues(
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
    return issue_service.get_project_issues(
        db, project_id, page.limit, page.offset
    )


@router.patch(
    "/issues/{issue_id}",
    response_model=IssueResponse,
    summary="Update an issue",
    responses=error_responses(401, 403, 404, 422, 503),
)
def update_issue(
    issue_id: uuid.UUID,
    data: IssueUpdate,
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    issue = issue_service.get_issue(db, issue_id)
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    require_project_access(
        db,
        firebase_user,
        issue.project_id,
        {"Admin", "Member"},
    )
    values = data.model_dump(exclude_unset=True)
    require_valid_references(db, issue.project_id, values)
    return issue_service.update_issue(db, issue, values)


@router.delete(
    "/issues/{issue_id}",
    status_code=204,
    summary="Delete an issue",
    responses=error_responses(401, 403, 404, 422, 503),
)
def delete_issue(
    issue_id: uuid.UUID,
    firebase_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    issue = issue_service.get_issue(db, issue_id)
    if not issue:
        raise HTTPException(status_code=404, detail="Issue not found")
    require_project_access(
        db,
        firebase_user,
        issue.project_id,
        {"Admin", "Member"},
    )
    issue_service.delete_issue(db, issue)
