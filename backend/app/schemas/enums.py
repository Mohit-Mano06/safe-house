from enum import StrEnum


class IssueType(StrEnum):
    CHAPTER = "chapter"
    MISSION = "mission"
    CHALLENGE = "challenge"
    QUEST = "quest"
    SPIKE = "spike"


class IssueStatus(StrEnum):
    TODO = "todo"
    IN_PROGRESS = "in_progress"
    DONE = "done"


class Priority(StrEnum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


class SprintStatus(StrEnum):
    PLANNED = "planned"
    ACTIVE = "active"
    COMPLETED = "completed"
