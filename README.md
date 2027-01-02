# Safe House

A collaborative project management and Scrum platform featuring sprint planning, backlog management, interactive Scrum boards, and reporting analytics.

## Tech Stack

| Component | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4, shadcn/ui |
| Routing | React Router |
| Data Fetching | TanStack Query |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy |
| Database | PostgreSQL 16 |
| Migrations | Alembic |
| Authentication | Firebase Admin SDK |

---

## 1. Prerequisites

Install the following software before setting up the project.

| Software | Required Version |
|---|---|
| Git | Latest stable |
| Node.js | 24.x |
| npm | 11.x |
| Python | 3.12.x |
| PostgreSQL | 16.x |

Make sure the software is added to your Windows PATH during installation where applicable.

### Verify installations

Open PowerShell and run:

```powershell
git --version
node --version
npm --version
py -3.12 --version
psql --version
```

Make sure the installed versions match the requirements before proceeding.

---

## 2. Clone the Repository

Open PowerShell and run:

```powershell
git clone https://github.com/Mohit-Mano06/safe-house.git
cd safe-house
```

### Step 1: Open PostgreSQL

Open PowerShell:

```powershell
psql -U postgres -d postgres
```

Enter the password you configured during PostgreSQL installation.

If `psql` is not recognized, add PostgreSQL's `bin` directory to your Windows PATH. It is commonly located at:

```text
C:\Program Files\PostgreSQL\16\bin
```

Alternatively, open **SQL Shell (psql)** from the Windows Start menu.

### Step 2: Create the database user

Inside the PostgreSQL terminal:

```sql
CREATE ROLE safehouse WITH LOGIN PASSWORD 'safehouse_dev';
```

If the role already exists, skip this command.

### Step 3: Create the database

```sql
CREATE DATABASE safehouse OWNER safehouse;
```

If the database already exists, skip this command.

Exit PostgreSQL:

```sql
\q
```

### Step 4: Verify the connection

In PowerShell:

```powershell
psql -h localhost -U safehouse -d safehouse -W
```

Enter the password configured for the `safehouse` user.

---

## 3. Backend Setup

Open PowerShell at the repository root and navigate to the backend:

```powershell
cd backend
```

### Step 1: Create a Python virtual environment

```powershell
py -3.12 -m venv .venv
```

Activate it:

```powershell
.venv\Scripts\Activate.ps1
```

If PowerShell blocks script execution, run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Then activate the environment again:

```powershell
.venv\Scripts\Activate.ps1
```

### Step 2: Install dependencies

```powershell
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Step 3: Configure environment variables

Create a local `.env` file using the project's `.env.example` as the template.

From inside the backend directory:

```powershell
Copy-Item .env.example .env
```

Configure the database connection and other required variables in `.env`:

```env
APP_NAME=Safe House API
APP_ENV=development
DEBUG=true

DATABASE_URL=postgresql+psycopg://safehouse:safehouse_dev@localhost:5432/safehouse

FRONTEND_URL=http://localhost:5173

FIREBASE_PROJECT_ID=
FIREBASE_SERVICE_ACCOUNT_PATH=
```

Firebase credentials should be configured when working on authentication features.

**Security:** Never commit `.env` files, Firebase service account JSON files, passwords, or API keys to GitHub.

### Step 4: Apply database migrations

From inside the backend directory, with the virtual environment activated:

```powershell
alembic upgrade head
```

This creates or updates the database schema using the existing migration files.

Check the current migration:

```powershell
alembic current
```

### Step 5: Initialize approval (once per database)

Follow [EAST-23 access setup](docs/east-23-access.md) before testing protected routes. The backend now checks PostgreSQL for approval on every protected request. Run the explicit seed command only after reviewing the target database and initial email.

### Step 6: Start the backend

```powershell
uvicorn app.main:app --reload
```

The backend will run at:

- **API base URL:** http://localhost:8000/api/v1
- **API root:** http://localhost:8000/
- **Health endpoint:** http://localhost:8000/api/v1/health
- **Swagger documentation:** http://localhost:8000/docs

The API root (`/`) remains available separately from the versioned API routes.

All application API endpoints use the `/api/v1` base path. Previous `/api/...` paths are no longer supported and return 404.

### API documentation

The full reference, with request and response examples, is in [docs/api.md](docs/api.md).

With the backend running, open http://localhost:8000/docs to browse and try every endpoint. The raw OpenAPI schema is at http://localhost:8000/openapi.json.

Every endpoint except `/` and `/api/v1/health` needs a Firebase ID token in this header:

```
Authorization: Bearer <Firebase ID token>
```

In `/docs`, select **Authorize** and paste the token without the word `Bearer`. The backend checks the verified email against its database approval list. It also needs `FIREBASE_SERVICE_ACCOUNT_PATH` and `FIREBASE_PROJECT_ID`; without them, protected endpoints return 503.

Errors are returned as `{"code": "not_found", "message": "Project not found"}`.

The project, issue and sprint lists return the oldest items first and accept `limit` (default 50, maximum 100) and `offset`.

Keep this terminal running.

---

## 4. Frontend Setup

Open a **second PowerShell window**.

Navigate to the repository's frontend directory:

```powershell
cd path\to\safe-house\frontend
```

Alternatively, if starting from the repository root:

```powershell
cd frontend
```

### Step 1: Install dependencies

```powershell
npm install
```

### Step 2: Start the development server

```powershell
npm run dev
```

The frontend will run at:

http://localhost:5173

Keep this terminal running.

---

## 5. Running the Application

The frontend and backend run independently during local development.

| Service | Command | URL |
|---|---|---|
| Frontend | `npm run dev` | http://localhost:5173 |
| Backend | `uvicorn app.main:app --reload` | http://localhost:8000 |
| API base path | — | `http://localhost:8000/api/v1` |
| Health endpoint | — | http://localhost:8000/api/v1/health |
| API root | — | http://localhost:8000/ |
| API Documentation | FastAPI Swagger UI | http://localhost:8000/docs |
| PostgreSQL | PostgreSQL service | localhost:5432 |

Ensure PostgreSQL is running before starting the backend.

For normal development, keep the backend and frontend running in separate terminals.

---

## 6. Testing and Code Quality

Run these checks before submitting changes.

### Backend

Run from the backend directory with the virtual environment activated:

```powershell
pytest -v
```

### Frontend

Run from the frontend directory.

**Linting:**

```powershell
npm run lint
```

**Type checking:**

```powershell
npm run typecheck
```

**Production build:**

```powershell
npm run build
```

**Preview production build:**

```powershell
npm run preview
```

All relevant checks should pass before submitting a Pull Request.

---

## 7. Database Migrations

Alembic manages database schema changes.

Useful commands (run from the backend directory with the virtual environment activated):

| Command | Purpose |
|---|---|
| `alembic upgrade head` | Apply all pending migrations |
| `alembic current` | Show current migration |
| `alembic history` | Show migration history |
| `alembic downgrade -1` | Roll back one migration |
| `alembic revision --autogenerate -m "description"` | Generate a migration |

**Important:** Do not modify migrations that have already been shared with the team. Create new migrations for subsequent schema changes.

---

## 8. Git Workflow

Safe House uses a **single shared development branch** for all development contributions.

### Branch Policy

| Branch | Purpose |
|---|---|
| `main` | Stable integration branch |
| `chore/repository-setup` | Shared development branch |

**Important rules:**

- `chore/repository-setup` is the only branch to be used for pushing development changes.
- Do not create separate feature branches.
- All development contributions must be committed and pushed to `chore/repository-setup`.
- All Pull Requests must target `main`.
- Changes will be merged into `main` only after team review and approval.
- Everyone is responsible for keeping the shared branch synchronized.

### Step 1: Switch to the shared development branch

```powershell
git checkout chore/repository-setup
```

If the branch does not exist locally yet, use:

```powershell
git fetch origin
git checkout -b chore/repository-setup origin/chore/repository-setup
```

### Step 2: Get the latest changes

Before starting work, pull the latest shared changes:

```powershell
git pull origin chore/repository-setup
```

### Step 3: Make your changes

Implement and test your assigned work.

Avoid editing the same files simultaneously whenever possible. Coordinate with the team before making overlapping changes.

### Step 4: Stage and commit changes

```powershell
git add .
git commit -m "Describe your changes"
```

### Step 5: Push your changes

```powershell
git push origin chore/repository-setup
```

All team contributions must be pushed to this branch.

### Step 6: Create a Pull Request

On GitHub, create a Pull Request using the following configuration:

| Setting | Branch |
|---|---|
| Base branch | `main` |
| Compare branch | `chore/repository-setup` |

The team will review the Pull Request and approve the changes before merging them into `main`.

### Step 7: After approval

Once the Pull Request is approved, it can be merged into `main`.

**Before pushing, always:**

- Pull the latest changes from `chore/repository-setup`.
- Check for conflicts.
- Test your changes.
- Ensure no environment files or secrets are committed.
- Commit only the changes you intend to share.

**Note:** Since everyone works on the same shared branch, coordinate commits and pushes to avoid conflicts. Do not force-push or rewrite shared branch history.

---

## 9. Optional: Docker Setup

Docker Compose is available as an alternative for running the database and backend.

Install Docker Desktop and make sure it is running.

From the repository root:

```powershell
docker compose up --build
```

This starts:

- PostgreSQL 16
- FastAPI backend

API base path:

http://localhost:8000/api/v1

Health endpoint:

http://localhost:8000/api/v1/health

API documentation:

http://localhost:8000/docs

To stop the containers:

```powershell
docker compose down
```

To stop containers and remove the database volume:

```powershell
docker compose down -v
```

**Warning:** Removing the volume deletes the Docker-managed database data.

If PostgreSQL is already running locally on port `5432`, stop it or change the Docker port mapping before starting Compose.

The frontend is started separately using `npm run dev`.

---

## 10. Troubleshooting

### PostgreSQL connection refused

- Ensure the PostgreSQL service is running.
- Verify that port `5432` is available.
- Check the database connection string in `.env`.

### Password authentication failed

- Verify the database username and password.
- Ensure the PostgreSQL authentication configuration permits password authentication.
- Confirm that the password matches the configured database role.

### Python dependencies not found

Ensure the backend virtual environment is activated:

```powershell
.venv\Scripts\Activate.ps1
```

Then reinstall dependencies:

```powershell
pip install -r requirements.txt
```

### PowerShell blocks virtual environment activation

Run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Then activate again:

```powershell
.venv\Scripts\Activate.ps1
```

### Frontend dependencies or build errors

From the frontend directory:

```powershell
Remove-Item node_modules -Recurse -Force
npm install
```

### Port already in use

Check whether another process is using ports `5173`, `8000`, or `5432`. Stop the conflicting process or configure a different port.

### API endpoint returns 404

Check that the endpoint uses the `/api/v1` prefix.

For example:

```text
Correct: http://localhost:8000/api/v1/health
Old:     http://localhost:8000/api/health
```

Old `/api/...` routes are intentionally no longer available.

---

## Project Status

Safe House is under active development. Features, APIs, and setup instructions may evolve as the project progresses.

**Repository:** https://github.com/Mohit-Mano06/safe-house