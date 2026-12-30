import type {Issue,Project} from '../../services/workspace/types.ts'
import {canManageSprints,sprintFieldError,sprintFields} from './sprintEditorRules.ts'
import {sprintSummaries,type SprintSummary} from './sprintManagementRules.ts'

export type StartPreview={projectId:string;sprint:SprintSummary;signature:string}
type PreviewResult={preview:StartPreview;error:null}|{preview:null;error:string}
export function sprintStartBlock(project:Project){
  if(!canManageSprints(project))return 'This project does not allow sprint changes.'
  if(project.sprint||project.activeSprintId)return 'Complete the active sprint before starting another.'
  return null
}
export function prepareSprintStart(project:Project,issues:Issue[],id:string):PreviewResult{
  const fail=(error:string)=>({preview:null,error})
  const blocked=sprintStartBlock(project)
  if(blocked)return fail(blocked)
  const planned=project.plannedSprints??[]
  const matches=planned.filter(s=>s.id===id)
  if(!id||matches.length!==1||project.completedSprints?.some(s=>s.id===id))return fail('This sprint is no longer available to start.')
  const record=matches[0]
  const fields=sprintFields(record)
  if(sprintFieldError(fields)||[record.startDate,record.endDate].some(d=>d&&!Number.isFinite(Date.parse(d)))||
    (record.startDate&&record.endDate&&Date.parse(record.endDate)<Date.parse(record.startDate)))return fail('Review the sprint name and dates before starting.')
  const local=issues.filter(i=>i.project===project.key)
  const scope=local.filter(i=>i.sprintId===id)
  if(scope.some(i=>i.type==='Chapter')||new Set(scope.map(i=>i.id)).size!==scope.length)return fail('Review the sprint scope before starting.')
  for(const i of scope){
    if(i.type==='Quest'&&!local.some(p=>p.id===i.parentId&&p.type==='Challenge'&&p.sprintId===id))return fail('A Quest must be scheduled with its parent Challenge.')
    if(i.type==='Challenge'&&local.some(q=>q.type==='Quest'&&q.parentId===i.id&&q.sprintId!==id))return fail('A Challenge and its Quests must share the same sprint.')
  }
  const sprint=sprintSummaries(project,issues).find(s=>s.id===id&&s.status==='planned')
  if(!sprint||!sprint.counts)return fail('The sprint scope cannot be verified.')
  // Capture all displayed and scheduling-relevant fields. Order changes alone do not invalidate the preview.
  const signature=JSON.stringify([project.id,id,record.name,record.goal??null,record.startDate??null,record.endDate??null,
    scope.map(i=>[i.id,i.type,i.parentId??null,i.title,i.status,i.storyPoints??null,i.carriedDone??false,i.owner,i.priority,i.notes]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))])
  return {preview:{projectId:project.id,sprint,signature},error:null}
}
export function startSprint(projects:Project[],issues:Issue[],projectId:string,expected:StartPreview,now=new Date()):
  {projects:Project[];error:string|null}{
  const fail=(error:string)=>({projects,error})
  const project=projects.find(p=>p.id===projectId)
  if(!project||expected.projectId!==projectId)return fail('This sprint is no longer available in this project.')
  const current=prepareSprintStart(project,issues,expected.sprint.id)
  if(current.error!==null)return fail(current.error)
  if(current.preview.signature!==expected.signature)return fail('Sprint details or scope changed. Return to details and review again.')
  if(!Number.isFinite(now.getTime()))return fail('The start time is unavailable. Try again.')
  const s=current.preview.sprint
  const next:Project={...project,sprint:s.name,activeSprintId:s.id,sprintGoal:s.goal??undefined,
    sprintStartDate:s.startDate,sprintEndDate:s.endDate,sprintDates:undefined,sprintStartedAt:now.toISOString(),
    plannedSprints:project.plannedSprints!.filter(p=>p.id!==s.id)}
  return {projects:projects.map(p=>p===project?next:p),error:null}
}
