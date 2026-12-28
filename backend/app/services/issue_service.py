from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.issue import Issue
from app.models.project import Project, ProjectMembership
from app.models.sprint import Sprint


def find_invalid_reference(db: Session, project_id, data: dict) -> str | None:
    """Return the first ID field that does not belong to the project."""
    for field, model in (("parent_id", Issue), ("sprint_id", Sprint)):
        if data.get(field):
            target = db.get(model, data[field])
            if target is None or target.project_id != project_id:
                return field

    assignee_id = data.get("assignee_id")
    if assignee_id and db.get(Project, project_id).created_by != assignee_id:
        membership = db.scalar(
            select(ProjectMembership).where(
                ProjectMembership.project_id == project_id,
                ProjectMembership.user_id == assignee_id,
            )
        )
        if membership is None:
            return "assignee_id"

    return None


def create_issue(db: Session, project_id, data: dict):
    issue = Issue(project_id=project_id, **data)
    db.add(issue)
    db.commit()
    db.refresh(issue)
    return issue


def get_project_issues(db: Session, project_id, limit: int, offset: int):
    statement = (
        select(Issue)
        .where(Issue.project_id == project_id)
        .order_by(Issue.created_at, Issue.id)
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(statement).all()


def get_issue(db: Session, issue_id):
    return db.get(Issue, issue_id)


def update_issue(db: Session, issue: Issue, data: dict):
    for key, value in data.items():
        setattr(issue, key, value)
    db.commit()
    db.refresh(issue)
    return issue


def delete_issue(db: Session, issue: Issue):
    db.delete(issue)
    db.commit()
