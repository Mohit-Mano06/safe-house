from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.project import Project, ProjectMembership


def create_project(db: Session, data: dict, user_id):
    project = Project(**data, created_by=user_id)
    db.add(project)
    db.flush()

    membership = ProjectMembership(
        project_id=project.id,
        user_id=user_id,
        role="Admin",
    )
    db.add(membership)
    db.commit()
    db.refresh(project)
    return project


def get_user_projects(db: Session, user_id, limit: int, offset: int):
    statement = (
        select(Project)
        .join(ProjectMembership)
        .where(ProjectMembership.user_id == user_id)
        .order_by(Project.created_at, Project.id)
        .limit(limit)
        .offset(offset)
    )
    return db.scalars(statement).all()


def get_project(db: Session, project_id):
    return db.get(Project, project_id)


def get_project_by_key(db: Session, key: str):
    return db.scalar(select(Project).where(Project.key == key))
