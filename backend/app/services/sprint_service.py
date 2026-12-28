from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.sprint import Sprint


def create_sprint(db: Session, project_id, data: dict):
    sprint = Sprint(project_id=project_id, **data)
    db.add(sprint)
    db.commit()
    db.refresh(sprint)
    return sprint


def get_project_sprints(db: Session, project_id, limit: int, offset: int):
    statement = (
        select(Sprint)
        .where(Sprint.project_id == project_id)
        .order_by(Sprint.created_at, Sprint.id)
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(statement).all()


def get_sprint(db: Session, sprint_id):
    return db.get(Sprint, sprint_id)


def update_sprint(db: Session, sprint: Sprint, data: dict):
    for key, value in data.items():
        setattr(sprint, key, value)
    db.commit()
    db.refresh(sprint)
    return sprint
