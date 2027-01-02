# Safe House API reference

REST API for projects, issues and sprints. Request and response bodies are JSON.

| | |
|---|---|
| Base URL (local) | `http://localhost:8000/api/v1` |
| Interactive docs | http://localhost:8000/docs |
| OpenAPI schema | http://localhost:8000/openapi.json |

Paths in this document are relative to the base URL.

## Contents

- [Authentication](#authentication)
- [Permissions](#permissions)
- [Conventions](#conventions)
- [Errors](#errors)
- [Allowed values](#allowed-values)
- [Users](#users)
- [Projects](#projects)
- [Issues](#issues)
- [Sprints](#sprints)
- [System](#system)
- [Known limitations](#known-limitations)

## Authentication

Every endpoint except [the system endpoints](#system) needs a Firebase ID token:

```
Authorization: Bearer <Firebase ID token>
```

```bash
curl http://localhost:8000/api/v1/projects/ \
  -H "Authorization: Bearer $TOKEN"
```

In `/docs`, select **Authorize** and paste the token without the word `Bearer`.

The backend needs `FIREBASE_SERVICE_ACCOUNT_PATH` and `FIREBASE_PROJECT_ID` to verify tokens. Without them, protected endpoints return `503`. The verified email must be present in the PostgreSQL `allowed_emails` table, the sign-in provider must be password or Google, and existing users must be active. A valid but unapproved, unverified or inactive user receives `403`. Missing, invalid, expired or revoked tokens receive `401`. If the verifier or approval store is unavailable, the API fails closed with `503`. See [EAST-23 access setup](east-23-access.md).

## Permissions

| Action | Who can do it |
|---|---|
| Create a project, list your projects, read your profile | Any approved, active user |
| Read a project, its issues and its sprints | The project creator, or any member |
| Create, update or delete issues and sprints | The project creator, `Admin` or `Member` |

The user who creates a project becomes its `Admin`. Members with any other role can only read.

## Conventions

- IDs are UUIDs.
- Dates use ISO 8601, for example `2027-01-04T09:00:00Z`.
- Unknown fields in a request body are ignored.
- In a `PATCH`, only the fields you send change. Sending `null` clears an optional field and is rejected for a required one.
- The project list path ends in a slash: `/projects/`.

### Pagination

The project, issue and sprint lists accept these query parameters:

| Parameter | Default | Allowed |
|---|---|---|
| `limit` | 50 | 1 to 100 |
| `offset` | 0 | 0 or more |

Items are sorted oldest first. The response is a plain array with no total count, so keep requesting until you get fewer than `limit` items.

```
GET /projects/{project_id}/issues?limit=20&offset=40
```

## Errors

Every error has the same shape:

```json
{"code": "not_found", "message": "Project not found"}
```

Check `code` in your program. `message` is for people and its wording can change.

| Status | `code` | Meaning |
|---|---|---|
| 401 | `unauthorized` | The token is missing, invalid or expired |
| 403 | `forbidden` | Account not approved/active, or project membership or role does not permit the action |
| 404 | `not_found` | The project, issue, sprint, user or path does not exist |
| 405 | `method_not_allowed` | The path does not support that method |
| 409 | `conflict` | The project key is already taken |
| 422 | `validation_error` | The request is invalid. The message names the field |
| 500 | `internal_error` | Unexpected server error. Details are only in the server log |
| 503 | `service_unavailable` | Firebase verification or the approval database is unavailable |

Example of a `422`:

```json
{
  "code": "validation_error",
  "message": "body.issue_type: Input should be 'chapter', 'mission', 'challenge', 'quest' or 'spike'"
}
```

Each endpoint below lists its errors. Any endpoint can also return `500`.

## Allowed values

Values are lowercase and case-sensitive.

| Field | Values | Default |
|---|---|---|
| Issue `issue_type` | `chapter`, `mission`, `challenge`, `quest`, `spike` | none, required |
| Issue `status` | `todo`, `in_progress`, `done` | `todo` |
| Issue `priority` | `low`, `medium`, `high` | `medium` |
| Sprint `status` | `planned`, `active`, `completed` | `planned` |

## Users

### Get or create your profile

`GET /auth/me`

Returns your user record, creating it on first use. Call this after sign-in.

**Response `200`**

```json
{
  "id": "a6e80d99-27af-4a69-bb74-1e69cdefb9a7",
  "email": "dev@example.com",
  "display_name": "Dev User",
  "created_at": "2026-12-28T13:58:56.214660"
}
```

`email` and `display_name` can be `null`.

Errors: `401`, `403`, `503`.

### Get your stored user record

`GET /users/me`

Returns the same fields as `GET /auth/me`, but does not create the record.

Errors: `401`, `403`, `404` if you have no record yet, `503`.

## Projects

### The project object

```json
{
  "id": "9761d57d-4c68-4e89-85c8-82855141b2a4",
  "name": "Safe House",
  "key": "SAFE",
  "description": null,
  "created_by": "a6e80d99-27af-4a69-bb74-1e69cdefb9a7"
}
```

### Create a project

`POST /projects/`

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | yes | 2 to 150 characters |
| `key` | string | yes | 2 to 20 characters, `A-Z` and `0-9`, starting with a letter, unique |
| `description` | string | no | |

```json
{"name": "Safe House", "key": "SAFE"}
```

**Response `201`:** the project.

Errors: `401`, `403`, `409` if the key is taken, `422`, `503`.

### List your projects

`GET /projects/`

**Response `200`:** an array of the projects you are a member of. Supports [pagination](#pagination).

Errors: `401`, `403`, `422`, `503`.

### Get a project

`GET /projects/{project_id}`

**Response `200`:** the project.

Errors: `401`, `403`, `404`, `422`, `503`.

## Issues

### The issue object

```json
{
  "id": "d33cdfb6-6451-4e59-99d9-ffeb4bb193c0",
  "project_id": "9761d57d-4c68-4e89-85c8-82855141b2a4",
  "parent_id": null,
  "title": "Add login",
  "description": null,
  "issue_type": "mission",
  "status": "todo",
  "priority": "medium",
  "story_points": null,
  "assignee_id": null,
  "sprint_id": null
}
```

### Create an issue

`POST /projects/{project_id}/issues`

| Field | Type | Required | Rules |
|---|---|---|---|
| `title` | string | yes | 1 to 255 characters |
| `issue_type` | string | yes | See [allowed values](#allowed-values) |
| `description` | string | no | |
| `priority` | string | no | Defaults to `medium` |
| `story_points` | integer | no | 0 or more |
| `parent_id` | UUID | no | An issue in the same project |
| `assignee_id` | UUID | no | The project creator or a member |
| `sprint_id` | UUID | no | A sprint in the same project |

New issues always start as `todo`. An ID that does not belong to the project returns `422`.

In `/docs`, remove the sample IDs from the request body before you run it.

```json
{"title": "Add login", "issue_type": "mission"}
```

**Response `201`:** the issue.

Errors: `401`, `403`, `404`, `422`, `503`.

### List a project's issues

`GET /projects/{project_id}/issues`

**Response `200`:** an array of issues. Supports [pagination](#pagination).

Errors: `401`, `403`, `404`, `422`, `503`.

### Update an issue

`PATCH /issues/{issue_id}`

| Field | Can be `null` |
|---|---|
| `title` | no |
| `status` | no |
| `priority` | no |
| `description` | yes |
| `story_points` | yes |
| `assignee_id` | yes |
| `sprint_id` | yes |

`issue_type` and `parent_id` cannot be changed.

```json
{"status": "in_progress", "story_points": 3}
```

**Response `200`:** the updated issue.

Errors: `401`, `403`, `404`, `422`, `503`.

### Delete an issue

`DELETE /issues/{issue_id}`

**Response `204`:** no body.

Errors: `401`, `403`, `404`, `422`, `503`.

## Sprints

### The sprint object

```json
{
  "id": "1c0fba87-f0ce-4b18-922a-b07fd7cdedd3",
  "project_id": "9761d57d-4c68-4e89-85c8-82855141b2a4",
  "name": "Sprint 1",
  "goal": null,
  "status": "planned",
  "start_date": "2027-01-04T09:00:00Z",
  "end_date": null
}
```

### Create a sprint

`POST /projects/{project_id}/sprints`

| Field | Type | Required | Rules |
|---|---|---|---|
| `name` | string | yes | 2 to 150 characters |
| `goal` | string | no | |
| `start_date` | date and time | no | |
| `end_date` | date and time | no | |

New sprints always start as `planned`.

```json
{"name": "Sprint 1", "start_date": "2027-01-04T09:00:00Z"}
```

**Response `201`:** the sprint.

Errors: `401`, `403`, `404`, `422`, `503`.

### List a project's sprints

`GET /projects/{project_id}/sprints`

**Response `200`:** an array of sprints. Supports [pagination](#pagination).

Errors: `401`, `403`, `404`, `422`, `503`.

### Update a sprint

`PATCH /sprints/{sprint_id}`

Accepts `name`, `goal`, `status`, `start_date` and `end_date`. `name` and `status` cannot be `null`.

```json
{"status": "active"}
```

**Response `200`:** the updated sprint.

Errors: `401`, `403`, `404`, `422`, `503`.

## System

These need no token. Their paths are not all under the base URL.

| Request | Response |
|---|---|
| `GET http://localhost:8000/` | `{"message": "Safe House API is running", "version": "1.0.0"}` |
| `GET http://localhost:8000/api/v1/health` | `{"status": "healthy"}` |

## Known limitations

- There is no endpoint to add or change project members.
- There is no endpoint to get a single issue or sprint.
- Projects cannot be updated or deleted, and sprints cannot be deleted.
