from dataclasses import dataclass

from fastapi import Query


@dataclass
class Pagination:
    limit: int = Query(50, ge=1, le=100, description="Most items to return")
    offset: int = Query(0, ge=0, description="Items to skip")
