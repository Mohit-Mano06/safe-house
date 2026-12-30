export type Role = 'Admin' | 'Member' | 'Viewer'
export type Member = { userId: string; role: Role; displayName: string | null }
export type Project = {
  id: string
  name: string
  key: string
  description?: string | null
  role: Role | null
  createdBy?: string
  plannedSprints?: {id:string; name:string; goal?:string|null; startDate?:string|null; endDate?:string|null}[]
  completedSprints?: Sprint[]
  activeSprintId?: string
  sprintStartDate?: string | null
  sprintEndDate?: string | null
  sprintStartedAt?: string
  sprintDates?: string
  sprintGoal?: string
  sprint: string
  team: string[]
  i: number
}
export type SprintResult = Readonly<{id:string;title:string;type:string;status:string;storyPoints:number|null;carriedDone?:boolean}>
export type Sprint = {
  id: string
  projectId: string
  name: string
  goal: string | null
  status: 'planned' | 'active' | 'completed'
  completedAt?: string
  startedAt?: string
  dateLabel?: string
  results?: readonly SprintResult[]
  startDate: string | null
  endDate: string | null
}
export type Issue = {
  id: string
  project: string
  title: string
  sprintId?: string | null
  parentId?: string | null
  storyPoints?: number | null
  carriedDone?: boolean
  notes: string
  status: string
  type: string
  priority: string
  owner: string
}
export type ApiIssue = Issue & {
  projectId: string
  sprintId: string | null
  assigneeId: string | null
  parentId: string | null
  storyPoints: number | null
  status: 'To Do' | 'In Progress' | 'Done'
  type: 'Chapter' | 'Mission' | 'Challenge' | 'Quest' | 'Spike'
  priority: 'Low' | 'Medium' | 'High'
}
export type WorkspaceData = {projects: Project[]; issues: Issue[]}
export type ProjectReader = {
  projects(signal?: AbortSignal): Promise<Project[]>
}
export const canWrite = (role: Role | null | undefined) => role === 'Admin' || role === 'Member'
export const hasProjectAccess = (project: Project) => canWrite(project.role) || project.role === 'Viewer'
export const workspaceKey = (mode: 'demo' | 'api', uid: string, resource: string, projectId = '') =>
  ['workspace', mode, uid, resource, projectId] as const

export class WorkspaceError extends Error {
  status: number
  code: string
  constructor(status: number, code: string) {
    super(code)
    this.status = status
    this.code = code
  }
}
export function workspaceMessage(error: unknown) {
  const messages: Record<number,string> = {
    401: 'Your session expired. Sign in again.',
    403: 'You do not have access to this workspace.',
    404: 'This project is no longer available.',
    409: 'That project key is already in use.',
    422: 'Check the project details and try again.',
    503: 'The workspace service is temporarily unavailable.',
  }
  return error instanceof WorkspaceError && messages[error.status] || 'Could not load workspace data. Please try again.'
}
