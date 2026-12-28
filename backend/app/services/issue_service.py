from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.issue import Issue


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
