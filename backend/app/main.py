from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, issues, projects, sprints, users
from app.core.config import settings

app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Safe House - Jira Clone Backend API",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_url],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(users.router, prefix="/api/users", tags=["Users"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
app.include_router(issues.router, prefix="/api/issues", tags=["Issues"])
app.include_router(sprints.router, prefix="/api/sprints", tags=["Sprints"])


@app.get("/")
def root():
    return {
        "message": "Safe House API is running",
        "version": "1.0.0",
    }


@app.get("/api/health")
def health():
    return {"status": "healthy"}
