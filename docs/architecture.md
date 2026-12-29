# Safe House: Current Architecture

Snapshot of the `mock-frontend` branch, including uncommitted changes, on 2026-12-26. It shows what the code does today, not what is planned.

## 1. System overview

Solid lines are wired up in code. Dotted lines are expected but not built yet.

```mermaid
flowchart LR
    user([User])

    subgraph fe["Frontend (React 19, Vite, Tailwind v4) :5173"]
        login["App.tsx<br/>mock login screen"]
    end

    subgraph be["Backend (FastAPI) :8000"]
        cors["CORS middleware"]
        routes["API routers<br/>auth, users, projects,<br/>issues, sprints"]
        security["core/security<br/>bearer token check"]
        perms["core/permissions<br/>project roles"]
        services["Services<br/>auth, project, issue, sprint"]
        models["SQLAlchemy models"]
    end

    db[("PostgreSQL 16 :5432")]
    firebase["Firebase Authentication<br/>(external)"]

    user --> login
    login -. "REST calls (not built)" .-> cors
    login -. "sign-in (not built)" .-> firebase
    cors --> routes
    routes --> security
    security -- "verify ID token" --> firebase
    routes --> perms
    routes --> services
    perms --> services
    perms --> models
    services --> models
    models --> db
```

## 2. Authenticated request flow

This is the backend flow for a project-scoped call. No client makes it yet.

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Router
    participant S as core/security
    participant F as Firebase
    participant P as core/permissions
    participant V as Service
    participant D as PostgreSQL

    C->>R: Request with Bearer ID token
    R->>S: get_current_user
    S->>F: verify_id_token
    F-->>S: Decoded claims (else 401)
    R->>P: require_project_access
    P->>D: Get or create user, load project and membership
    P-->>R: User (else 403 or 404)
    R->>V: Run operation
    V->>D: Query or commit
    D-->>V: Rows
    V-->>R: Model objects
    R-->>C: JSON response
```

If no Firebase service account path is configured, protected endpoints return 503.

## 3. Data model

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : creates
    USERS ||--o{ PROJECT_MEMBERSHIPS : has
    PROJECTS ||--o{ PROJECT_MEMBERSHIPS : has
    PROJECTS ||--o{ SPRINTS : contains
    PROJECTS ||--o{ ISSUES : contains
    SPRINTS |o--o{ ISSUES : schedules
    USERS |o--o{ ISSUES : "assigned to"
    ISSUES |o--o{ ISSUES : "parent of"

    USERS {
        uuid id PK
        string firebase_uid UK
        string email UK "nullable"
        string display_name
        datetime created_at
    }
    PROJECTS {
        uuid id PK
        string name
        string key UK
        text description
        uuid created_by FK
        datetime created_at
    }
    PROJECT_MEMBERSHIPS {
        uuid id PK
        uuid project_id FK
        uuid user_id FK
        string role
    }
    SPRINTS {
        uuid id PK
        uuid project_id FK
        string name
        text goal
        string status
        datetime start_date
        datetime end_date
        datetime created_at
    }
    ISSUES {
        uuid id PK
        uuid project_id FK
        uuid parent_id FK
        uuid sprint_id FK
        uuid assignee_id FK
        string title
        text description
        string issue_type
        string status
        string priority
        int story_points
        datetime created_at
    }
```

## 4. Local deployment and CI

```mermaid
flowchart TB
    subgraph compose["Docker Compose"]
        f["frontend<br/>node:22-alpine, Vite dev server<br/>:5173"]
        b["backend<br/>uv, Python 3.12<br/>alembic upgrade, then uvicorn<br/>:8000"]
        d[("db<br/>postgres:16<br/>:5432")]
        vol[("postgres_data volume")]
        f -- "depends_on" --> b
        b -- "SQL" --> d
        d --> vol
    end

    subgraph ci["GitHub Actions: PRs and pushes to main"]
        t["Backend: pytest"]
        l["Frontend: lint, typecheck, build"]
        g["Gitleaks secret scan"]
        c["Compose config validation"]
    end
```

## 5. API surface

| Method | Path | Access |
|---|---|---|
| GET | `/`, `/api/health` | Public |
| GET | `/api/auth/me` | Signed in (creates the user if missing) |
| GET | `/api/users/me` | Signed in (404 if the user is missing) |
| POST, GET | `/api/projects/` | Signed in |
| GET | `/api/projects/{project_id}` | Creator or member |
| POST | `/api/issues/{project_id}`, `/api/sprints/{project_id}` | Creator, Admin or Member |
| GET | `/api/issues/{project_id}`, `/api/sprints/{project_id}` | Creator or member |
| PATCH | `/api/issues/item/{issue_id}`, `/api/sprints/item/{sprint_id}` | Creator, Admin or Member |
| DELETE | `/api/issues/item/{issue_id}` | Creator, Admin or Member |

## 6. Gaps to address in the design

- **Frontend:** only a mock login. React Router and TanStack Query are installed but unused, there is no Firebase client SDK, and `pages/DashboardPage.tsx` and `pages/LoginPage.tsx` are empty.
- **Members:** no endpoint adds or changes project members, so only the creator gets a membership through the API.
- **Reference checks:** creating or updating an issue does not check that `sprint_id`, `parent_id` or `assignee_id` belongs to the same project.
- **Duplicate endpoint:** `/api/auth/me` and `/api/users/me` overlap. The latter has no response model, so it returns the stored user fields unfiltered.
- **Free-text values:** role, status, priority and issue type have no enum or database constraint.
- **Membership uniqueness:** nothing prevents duplicate `(project_id, user_id)` rows.
- **Docker auth:** Compose passes no Firebase settings, so protected endpoints return 503 there.
- **Version drift:** the README asks for Node 24, while CI and Docker use Node 22.
- **README:** it lists `/health`, but the route is `/api/health`.
- **Reporting:** the README mentions reporting analytics and Scrum boards; neither has dedicated code yet.
