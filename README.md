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

### Verify installations

Run the following commands in your terminal:

```bash
git --version
node --version
npm --version
python3 --version
psql --version
```

**Windows users:** If `python3` is not recognized, use:

```powershell
py -3.12 --version
```

Make sure the installed versions match the requirements before proceeding.

---

## 2. Clone the Repository

```bash
git clone https://github.com/Mohit-Mano06/safe-house.git
cd safe-house
```

---

## 3. Database Setup

Safe House uses PostgreSQL 16.

Make sure the PostgreSQL server is running before proceeding.

### Step 1: Open PostgreSQL

**macOS (MacPorts installation):**

```bash
sudo -u postgres psql -d postgres
```

**Windows:**

```bash
psql -U postgres -d postgres
```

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

```bash
psql -h localhost -U safehouse -d safehouse -W
```

Enter the password configured for the `safehouse` user.

---

## 4. Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

### Step 1: Create a Python virtual environment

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

### Step 2: Install dependencies

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Step 3: Configure environment variables

Create a local `.env` file using the project's `.env.example` as the template.

If the template is in the backend directory:

**macOS / Linux:**

```bash
cp .env.example .env
```

**Windows:**

```powershell
Copy-Item .env.example .env
```

Configure the database connection and other required variables:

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

From inside the backend directory:

```bash
alembic upgrade head
```

This creates or updates the database schema using the existing migration files.

Check the current migration:

```bash
alembic current
```

### Step 5: Start the backend

```bash
uvicorn app.main:app --reload
```

The backend will run at:

- API: http://localhost:8000
- Swagger documentation: http://localhost:8000/docs
- Health endpoint: http://localhost:8000/health

Keep this terminal running.

---

## 5. Frontend Setup

Open a second terminal and navigate to the frontend directory from the repository root:

```bash
cd frontend
```

### Step 1: Install dependencies

```bash
npm install
```

### Step 2: Start the development server

```bash
npm run dev
```

The frontend will run at:

http://localhost:5173

Keep this terminal running.

---

## 6. Running the Application

The frontend and backend run independently during local development.

| Service | Command | URL |
|---|---|---|
| Frontend | `npm run dev` | http://localhost:5173 |
| Backend | `uvicorn app.main:app --reload` | http://localhost:8000 |
| API Documentation | FastAPI Swagger UI | http://localhost:8000/docs |
| PostgreSQL | PostgreSQL service | localhost:5432 |

Ensure PostgreSQL is running before starting the backend.

---

## 7. Testing and Code Quality

Run these checks before submitting changes.

### Backend

Run from the backend directory with the virtual environment activated:

```bash
pytest -v
```

### Frontend

Run from the frontend directory.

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

All relevant checks should pass before submitting a Pull Request.

---

## 8. Database Migrations

Alembic manages database schema changes.

Useful commands:

| Command | Purpose |
|---|---|
| `alembic upgrade head` | Apply all pending migrations |
| `alembic current` | Show current migration |
| `alembic history` | Show migration history |
| `alembic downgrade -1` | Roll back one migration |
| `alembic revision --autogenerate -m "description"` | Generate a migration |

**Important:** Do not modify migrations that have already been shared with the team. Create new migrations for subsequent schema changes.

---

## 9. Git Workflow

All development should happen through feature branches and Pull Requests.

### Step 1: Get the latest changes

```bash
git checkout main
git pull origin main
```

### Step 2: Create a feature branch

```bash
git checkout -b feature/your-feature-name
```

### Step 3: Stage and commit changes

```bash
git add .
git commit -m "Describe your changes"
```

### Step 4: Push your branch

```bash
git push -u origin feature/your-feature-name
```

### Step 5: Open a Pull Request

Create a Pull Request on GitHub targeting `main`.

Before submitting, ensure that:

- Your changes are tested.
- Linting and type checking pass.
- No environment files or secrets are committed.
- Your branch is synchronized with the latest changes from `main`.

---

## 10. Optional: Docker Setup

Docker Compose is available as an alternative for running the database and backend.

From the repository root:

```bash
docker compose up --build
```

This starts:

- PostgreSQL 16
- FastAPI backend

API documentation:

http://localhost:8000/docs

To stop the containers:

```bash
docker compose down
```

To stop containers and remove the database volume:

```bash
docker compose down -v
```

**Warning:** Removing the volume deletes the Docker-managed database data.

If PostgreSQL is already running locally on port `5432`, stop it or change the Docker port mapping before starting Compose.

The frontend is started separately using `npm run dev`.

---

## 11. Troubleshooting

### PostgreSQL connection refused

- Ensure PostgreSQL is running.
- Verify that port `5432` is available.
- Check the database connection string in `.env`.

### Password authentication failed

- Verify the database username and password.
- Ensure the PostgreSQL authentication configuration permits password authentication.
- Confirm that the password matches the configured database role.

### Python dependencies not found

Ensure the backend virtual environment is activated:

```bash
source .venv/bin/activate
```

Then reinstall dependencies:

```bash
pip install -r requirements.txt
```

### Frontend dependencies or build errors

Try reinstalling frontend dependencies:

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

Check whether another process is