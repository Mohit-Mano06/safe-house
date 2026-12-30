// Every backend endpoint, one function each. Field names match docs/api.md.
import { send } from './apiRequest.mjs'
import { getWorkspaceIdToken } from './firebase'

export const issueTypes = ['chapter', 'mission', 'challenge', 'quest', 'spike'] as const
export const issueStatuses = ['todo', 'in_progress', 'done'] as const
export const priorities = ['low', 'medium', 'high'] as const
export const sprintStatuses = ['planned', 'active', 'completed'] as const

export type User = { id: string; email: string | null; display_name: string | null; created_at: string }
export type Project = { id: string; name: string; key: string; description: string | null; created_by: string }
export type Issue = {
  id: string; project_id: string; parent_id: string | null; title: string; description: string | null
  issue_type: (typeof issueTypes)[number]; status: (typeof issueStatuses)[number]; priority: (typeof priorities)[number]
  story_points: number | null; assignee_id: string | null; sprint_id: string | null
}
export type Sprint = {
  id: string; project_id: string; name: string; goal: string | null; status: (typeof sprintStatuses)[number]
  start_date: string | null; end_date: string | null
}
// Request bodies are built from forms; the backend validates them.
export type Body = Record<string, string | number | null>

const base: string = import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8000/api/v1' : '')
const call = async <T>(method: string, path: string, body?: Body) =>
  (await send(base, await getWorkspaceIdToken(), method, path, body)) as T
const page = (offset: number, limit: number) => `?limit=${limit}&offset=${offset}`
export const PAGE = 50

export const api = {
  root: async () => (await send(base && new URL(base).origin, null, 'GET', '/')) as { message: string; version: string },
  health: async () => (await send(base, null, 'GET', '/health')) as { status: string },
  authMe: () => call<User>('GET', '/auth/me'),
  usersMe: () => call<User>('GET', '/users/me'),

  listProjects: (offset = 0, limit = PAGE) => call<Project[]>('GET', '/projects/' + page(offset, limit)),
  getProject: (id: string) => call<Project>('GET', `/projects/${encodeURIComponent(id)}`),
  createProject: (body: Body) => call<Project>('POST', '/projects/', body),

  listIssues: (projectId: string, offset = 0, limit = PAGE) =>
    call<Issue[]>('GET', `/projects/${encodeURIComponent(projectId)}/issues` + page(offset, limit)),
  createIssue: (projectId: string, body: Body) => call<Issue>('POST', `/projects/${encodeURIComponent(projectId)}/issues`, body),
  updateIssue: (id: string, body: Body) => call<Issue>('PATCH', `/issues/${id}`, body),
  deleteIssue: (id: string) => call<void>('DELETE', `/issues/${id}`),

  listSprints: (projectId: string, offset = 0, limit = PAGE) =>
    call<Sprint[]>('GET', `/projects/${encodeURIComponent(projectId)}/sprints` + page(offset, limit)),
  createSprint: (projectId: string, body: Body) => call<Sprint>('POST', `/projects/${encodeURIComponent(projectId)}/sprints`, body),
  updateSprint: (id: string, body: Body) => call<Sprint>('PATCH', `/sprints/${id}`, body),
}
