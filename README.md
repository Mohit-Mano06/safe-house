# Safe House

A collaborative Jira-inspired project management application built with React, TypeScript, FastAPI, and PostgreSQL.

## 1. Tech Stack

| Component | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | Tailwind CSS v4, shadcn/ui |
| Routing | React Router |
| Data Fetching | TanStack Query |
| Backend | Python, FastAPI |
| ORM | SQLAlchemy 2 |
| Database | PostgreSQL 16 |
| Migrations | Alembic |
| Authentication | Firebase Admin SDK |
| API Documentation | FastAPI / Swagger UI |

## 2. Prerequisites

Install the following before setting up the project.

| Software | Version |
|---|---|
| Git | Latest stable |
| Node.js | 24.x |
| npm | 11.x |
| Python | 3.12.x |
| PostgreSQL | 16.x |

Verify installations:

```bash
git --version
node --version
npm --version
python3 --version
psql --version
```

**Note:** On Windows, use `py -3.12` instead of `python3` if the latter is unavailable.

## 3. Clone the Repository

```bash
git clone https://github.com/Mohit-Mano06/safe-house.git
cd safe-house
```

The project contains two main directories:

```text
safe-house/
├── frontend/
├── backend/
├── docker-compose.yml
└── README.md
```

## 4. Database Setup (PostgreSQL)

Make sure PostgreSQL 16 is installed and the server is running.

Open the PostgreSQL terminal:

```bash
psql -U postgres -d postgres
```

Create the project user and database:

```sql
CREATE ROLE safehouse WITH LOGIN PASSWORD 'safehouse_dev';
CREATE DATABASE safehouse OWNER safehouse;
```

Exit PostgreSQL:

```sql
\q
```

Test the database connection:

```bash
psql -h localhost -U safehouse -d safehouse
```

Enter the password:

```text
safehouse_dev
```

## 5. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

### Create a Python virtual environment

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
```

**Windows (PowerShell):**

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
```

### Install dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Configure environment variables

Create a local `.env` file:

**macOS / Linux:**

```bash
cp .env.example .env
```

**Windows:**

```powershell
Copy-Item .env.example .env
```

Update the `.env` file:

```env
APP_NAME=Safe House API
APP_ENV=development
DEBUG=true

DATABASE_URL=postgresql+psycopg://safehouse:safehouse_dev@localhost:5432/safehouse

FRONTEND_URL=http://localhost:5173

FIREBASE_PROJECT_ID=
FIREBASE_SERVICE_ACCOUNT_PATH=
```

The Firebase variables can remain empty while working on backend features that do not require Firebase authentication. Configure them when setting up authentication.

**Important:** Never commit `.env` or Firebase service account credentials to Git.

### Run database migrations

From inside the `backend` directory:

```bash
alembic upgrade head
```

This creates the required database tables using the project's migration files.

To check the current migration:

```bash
alembic current
```

To view migration history:

```bash
alembic history
```

### Start the backend server

```bash
uvicorn app.main:app --reload
```

Backend runs at:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

Health endpoint:

http://127.0.0.1:8000/health

Keep this terminal running.

## 6. Frontend Setup

Open a second terminal and navigate to the frontend directory from the repository root:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend runs at:

http://localhost:5173

Keep this terminal running.

## 7. Running the Complete Application

You should now have two terminal sessions running:

| Service | Command | URL |
|---|---|---|
| Frontend | `npm run dev` | http://localhost:5173 |
| Backend | `uvicorn app.main:app --reload` | http://127.0.0.1:8000 |
| API Docs | Provided by FastAPI | http://127.0.0.1:8000/docs |
| Database | PostgreSQL | localhost:5432 |

Make sure PostgreSQL is running before starting the backend.

## 8. Running Tests and Checks

### Backend

Run from the `backend` directory with the virtual environment activated:

```bash
pytest -v
```

### Frontend

Run from the `frontend` directory.

**Linting:**

```bash
npm run lint
```

**Type checking:**

```bash
npm run typecheck
```

**Production build:**

```bash
npm run build
```

**Preview production build:**

```bash
npm run preview
```

## 9. Useful Development Commands

### Backend

| Command | Purpose |
|---|---|
| `uvicorn app.main:app --reload` | Start development server |
| `pytest -v` | Run backend tests |
| `alembic upgrade head` | Apply migrations |
| `alembic current` | Check current migration |
| `alembic revision --autogenerate -m "description"` | Generate migration |
| `alembic downgrade -1` | Roll back one migration |

### Frontend

| Command | Purpose |
|---|---|
| `npm run dev` | Start development server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |
| `npm run build` | Build production application |
| `npm run preview` | Preview production build |

## 10. Git Workflow

Always work on a separate branch rather than directly modifying `main`.

Get the latest changes:

```bash
git checkout main
git pull origin main
```

Create a feature branch:

```bash
git checkout -b feature/your-feature-name
```

Check your changes:

```bash
git status
```

Stage and commit:

```bash
git add .
git commit -m "Describe your changes"
```

Push your branch:

```bash
git push -u origin feature/your-feature-name
```

Open a Pull Request on GitHub targeting `main`.

Before submitting a PR, run the relevant tests and checks.

## 11. Environment and Security Notes

- Never commit `.env` files.
- Never commit Firebase service account JSON files.
- Do not hardcode passwords, API keys, or access tokens.
- Use environment variables for local configuration.
- Do not modify existing database migrations that have already been shared; create new migrations instead.
- Keep your local branch synchronized with `main`.
- Do not commit generated directories such as `node_modules`, `.venv`, or `dist`.

## 12. Troubleshooting

### PostgreSQL connection refused

Check whether PostgreSQL is running and listening on port `5432`.

### Database authentication failed

Verify the username, password, database name, and `DATABASE_URL` in `backend/.env`.

### Python module not found

Ensure the backend virtual environment is activated and dependencies are installed:

```bash
pip install -r requirements.txt
```

### Frontend dependency errors

Try reinstalling dependencies:

```bash
rm -rf node_modules
npm install
```

On Windows PowerShell:

```powershell
Remove-Item node_modules -Recurse -Force
npm install
```

### Port already in use

Check whether another application is already using port `5173`, `8000`, or `5432`. Stop the conflicting process or configure a different port.

---

## Project Status

Safe House is under active development. Features and setup instructions may evolve as development progresses.

**Repository:** https://github.com/Mohit-Mano06/safe-house