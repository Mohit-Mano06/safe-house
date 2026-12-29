import { WorkspaceError } from './types.ts'
import type { ApiIssue, Project, ProjectReader, Role, Sprint } from './types.ts'

type Row = Record<string, unknown>
const invalid = (): never => { throw new WorkspaceError(502, 'invalid_response') }
const object = (value: unknown): Row =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Row : invalid()
const string = (value: unknown) => typeof value === 'string' ? value : invalid()
const optional = (value: unknown) => value === null ? null : string(value)
const uuid = (value: unknown) => typeof value === 'string' &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value) ? value : invalid()
const nullableId = (value: unknown) => value === null ? null : uuid(value)
function mapped<T extends string>(map: Record<string,T>, value: unknown): T {
  return typeof value === 'string' && Object.hasOwn(map,value) ? map[value] : invalid()
}
function role(value: unknown): Role | null {
  if (typeof value !== 'string') return null
  switch (value.toLowerCase()) {
    case 'admin': return 'Admin'
    case 'member': return 'Member'
    case 'viewer': return 'Viewer'
    default: return null
  }
}
function project(row: Row): Project {
  const key = string(row.key)
  if (!/^[A-Z][A-Z0-9]{1,19}$/.test(key)) invalid()
  return { id: uuid(row.id), key, name: string(row.name), createdBy: uuid(row.created_by),
    description: optional(row.description), role: role(row.role), team: [], sprint: '',
    i: [...key].reduce((sum,ch) => sum + ch.charCodeAt(0),0) % 4 }
}
function sprint(row: Row, id: string): Sprint {
  if (row.project_id !== id) invalid()
  return { id: uuid(row.id), projectId: id, name: string(row.name), goal: optional(row.goal),
    status: mapped({planned:'planned',active:'active',completed:'completed'},row.status),
    startDate: optional(row.start_date), endDate: optional(row.end_date) }
}
function issue(row: Row, p: Project): ApiIssue {
  if (row.project_id !== p.id) invalid()
  const points = row.story_points
  const assigneeId = nullableId(row.assignee_id)
  return { id: uuid(row.id), projectId: p.id, project: p.key, title: string(row.title),
    notes: optional(row.description) ?? '', sprintId: nullableId(row.sprint_id),
    parentId: nullableId(row.parent_id), assigneeId, owner: assigneeId ?? 'Unassigned',
    storyPoints: points === null ? null : typeof points === 'number' && Number.isSafeInteger(points) && points >= 0 ? points : invalid(),
    type: mapped({chapter:'Chapter',mission:'Mission',challenge:'Challenge',quest:'Quest',spike:'Spike'},row.issue_type),
    priority: mapped({low:'Low',medium:'Medium',high:'High'},row.priority),
    status: mapped({todo:'To Do',in_progress:'In Progress',done:'Done'},row.status) }
}

// Only compose this adapter with a trusted, deployment-owned API base and token provider.
export function createWorkspaceApi(base: string, getToken: () => Promise<string>, request = fetch) {
  const url = new URL(base)
  const local = ['localhost','127.0.0.1','[::1]'].includes(url.hostname)
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
    url.username || url.password || url.search || url.hash || !/^\/api\/v1\/?$/.test(url.pathname))
    throw new WorkspaceError(0,'invalid_base')
  const root = url.origin + '/api/v1'
  async function read(path: string, signal?: AbortSignal): Promise<unknown> {
    signal?.throwIfAborted()
    const token = await getToken()
    if (!token?.trim()) throw new WorkspaceError(401,'unauthorized')
    const timeout = AbortSignal.timeout(15000)
    const response = await request(root + path, {
      headers: {Authorization: 'Bearer ' + token, Accept: 'application/json'},
      signal: signal ? AbortSignal.any([signal,timeout]) : timeout,
      credentials: 'omit', cache: 'no-store', redirect: 'error',
    })
    if (!response.ok) {
      const error = await response.json().catch(() => null)
      throw new WorkspaceError(response.status, typeof error?.code === 'string' ? error.code : 'request_failed')
    }
    return response.json().catch(invalid)
  }
  async function pages<T extends {id:string}>(path: string, decode:(row:Row)=>T, signal?:AbortSignal) {
    const items: T[] = []
    const ids = new Set<string>()
    let expected: number | undefined
    for (;;) {
      const offset = items.length
      const raw = await read(path + '?limit=100&offset=' + offset, signal)
      const envelope = Array.isArray(raw) ? null : object(raw)
      const rows = envelope ? envelope.items : raw
      if (!Array.isArray(rows) || rows.length > 100) return invalid()
      if (envelope) {
        const {total,limit} = envelope
        if (envelope.offset !== offset || typeof total !== 'number' || !Number.isSafeInteger(total) ||
          typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > 100 ||
          rows.length > limit || total < offset + rows.length || (expected !== undefined && total !== expected)) return invalid()
        expected = total
      } else if (expected !== undefined) return invalid()
      for (const row of rows) {
        const item = decode(object(row))
        if (ids.has(item.id)) return invalid()
        ids.add(item.id)
        items.push(item)
      }
      if (expected === undefined ? rows.length < 100 : items.length === expected) return items
      if (!rows.length) return invalid()
    }
  }
  const reader: ProjectReader = {projects: signal => pages('/projects/',project,signal)}
  return {
    ...reader,
    async profile(signal?: AbortSignal) {
      const row = object(await read('/auth/me',signal))
      return {id:uuid(row.id), displayName:optional(row.display_name), email:optional(row.email)}
    },
    async overview(projectId: string, userId: string, signal?: AbortSignal) {
      const path = '/projects/' + uuid(projectId)
      const actor = uuid(userId)
      const detail = project(object(await read(path,signal)))
      if (detail.id !== projectId) return invalid()
      const [sprints, issues] = await Promise.all([
        pages(path+'/sprints',row=>sprint(row,projectId),signal),
        pages(path+'/issues',row=>issue(row,detail),signal),
      ])
      const active = sprints.filter(s => s.status === 'active')
      if (active.length > 1) throw new WorkspaceError(502,'ambiguous_sprint')
      const sprintIds = new Set(sprints.map(s => s.id))
      if (issues.some(i => i.sprintId && !sprintIds.has(i.sprintId))) return invalid()
      const current = active[0] ?? null
      const board = current ? issues.filter(i=>i.sprintId===current.id) : []
      const counts = current ? (['To Do','In Progress','Done'] as const)
        .map(status => board.filter(i=>i.status===status).length) : null
      return { project: {...detail,sprint:current?.name ?? ''}, issues, sprints, activeSprint:current,
        board, counts, total:current ? board.length : null,
        percent: counts && board.length ? Math.round(100 * counts[2] / board.length) : null,
        backlog: issues.filter(i=>i.sprintId===null && i.status!=='Done' && i.type!=='Chapter'),
        mine: issues.filter(i=>i.assigneeId===actor && i.status!=='Done') }
    },
  }
}
