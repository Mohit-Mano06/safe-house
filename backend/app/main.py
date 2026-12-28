from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, issues, projects, sprints, users
from app.core.config import settings
from app.core.errors import error_responses, register_error_handlers
from app.schemas.system import HealthResponse, RootResponse

API_V1_PREFIX = "/api/v1"

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Safe House - Jira Clone Backend API",
    responses=error_responses(500),
)

register_error_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(
    auth.router,
    prefix=f"{API_V1_PREFIX}/auth",
    tags=["Authentication"],
)
app.include_router(
    users.router,
    prefix=f"{API_V1_PREFIX}/users",
    tags=["Users"],
)
app.include_router(
    projects.router,
    prefix=f"{API_V1_PREFIX}/projects",
    tags=["Projects"],
)
app.include_router(
    issues.router,
    prefix=API_V1_PREFIX,
    tags=["Issues"],
)
app.include_router(
    sprints.router,
    prefix=API_V1_PREFIX,
    tags=["Sprints"],
)


@app.get("/", response_model=RootResponse, summary="API name and version")
def root():
    return {
        "message": "Safe House API is running",
        "version": "1.0.0",
    }


@app.get(
    f"{API_V1_PREFIX}/health",
    response_model=HealthResponse,
    summary="Check the server is up",
)
def health():
    return {"status": "healthy"}
