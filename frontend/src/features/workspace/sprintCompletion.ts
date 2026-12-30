import type {Issue,Project,Sprint,SprintResult,WorkspaceData} from '../../services/workspace/types.ts'
import {canManageSprints} from './sprintEditorRules.ts'
import {activeId} from './model.mjs'
import {completionBlockers,fieldError} from './issueValidation.ts'
import {sprintSummaries,type SprintSummary} from './sprintManagementRules.ts'

export type CompletionPreview={projectId:string;sprint:SprintSummary;signature:string;unfinished:number;carriedDone:number;movingIds:string[];destinations:{id:string;name:string}[]}
type PreviewResult={preview:CompletionPreview;error:null}|{preview:null;error:string}
export function prepareSprintCompletion(project:Project,issues:Issue[],id:string):PreviewResult{
  const fail=(error:string)=>({preview:null,error})
  if(!canManageSprints(project))return fail('This project does not allow sprint changes.')
  if(!id||activeId(project)!==id||project.completedSprints?.some(s=>s.id===id)||project.plannedSprints?.some(s=>s.id===id))return fail('This sprint is no longer active.')
  const local=issues.filter(i=>i.project===project.key)
  const scope=local.filter(i=>i.sprintId===id)
  if(new Set(local.map(i=>i.id)).size!==local.length||scope.some(i=>fieldError(i)))return fail('Review invalid or duplicate issues before completing this sprint.')
  for(const i of scope){
    if(i.type==='Quest'&&!local.some(p=>p.id===i.parentId&&p.type==='Challenge'&&p.sprintId===id))return fail('A Quest must share the sprint of its parent Challenge.')
    if(i.type==='Challenge'&&local.some(q=>q.type==='Quest'&&q.parentId===i.id&&q.sprintId!==id))return fail('A Challenge and its Quests must share the same sprint.')
    if(i.status==='Done'&&completionBlockers(local,i).length)return fail('Complete or reopen parents with unfinished descendants before closing.')
  }
  const sprint=sprintSummaries(project,issues).find(s=>s.id===id&&s.status==='active')
  if(!sprint||!sprint.counts)return fail('Sprint scope cannot be verified.')
  const unfinished=scope.filter(i=>i.status!=='Done')
  const openParents=new Set(unfinished.filter(i=>i.type==='Challenge').map(i=>i.id))
  const carriedDone=scope.filter(i=>i.type==='Quest'&&i.status==='Done'&&i.parentId&&openParents.has(i.parentId))
  const movingIds=[...unfinished,...carriedDone].map(i=>i.id)
  const planned=project.plannedSprints??[]
  const destinations=planned.filter(s=>s.id!==id&&planned.filter(p=>p.id===s.id).length===1&&!project.completedSprints?.some(c=>c.id===s.id)).map(s=>({id:s.id,name:s.name}))
  const signature=JSON.stringify([project.id,id,sprint.name,sprint.goal,sprint.startDate,sprint.endDate,sprint.dateLabel??null,sprint.startedAt??null,
    scope.map(i=>[i.id,i.title,i.type,i.status,i.parentId??null,i.storyPoints??null,i.carriedDone??false,i.owner,i.priority,i.notes]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),
    destinations.map(s=>[s.id,s.name]).sort((a,b)=>a[0].localeCompare(b[0]))])
  return {preview:{projectId:project.id,sprint,signature,unfinished:unfinished.length,carriedDone:carriedDone.length,movingIds,destinations},error:null}
}
export function completeSprint(projects:Project[],issues:Issue[],projectId:string,expected:CompletionPreview,destination:string|null|undefined,now=new Date()):
  {data:WorkspaceData;error:string|null}{
  const fail=(error:string)=>({data:{projects,issues},error})
  const project=projects.find(p=>p.id===projectId)
  if(!project||expected.projectId!==projectId)return fail('Sprint unavailable in this project.')
  const current=prepareSprintCompletion(project,issues,expected.sprint.id)
  if(current.error!==null)return fail(current.error)
  const fresh=current.preview
  if(fresh.signature!==expected.signature)return fail('Sprint scope or destinations changed. Return to details and review again.')
  if(fresh.unfinished&&destination===undefined)return fail('Choose where unfinished work should go.')
  if(destination!=null&&!fresh.destinations.some(s=>s.id===destination))return fail('Choose a planned sprint in this project.')
  if(!Number.isFinite(now.getTime()))return fail('Completion time unavailable. Try again.')
  const s=fresh.sprint,completedAt=now.toISOString()
  const results:readonly SprintResult[]=Object.freeze(s.issues.map(i=>Object.freeze({id:i.id,title:i.title,type:i.type,status:i.status,storyPoints:i.storyPoints??null,carriedDone:i.carriedDone??false})))
  const record:Sprint={id:s.id,projectId:project.id,name:s.name,goal:s.goal,status:'completed',startDate:s.startDate,endDate:s.endDate,dateLabel:s.dateLabel,startedAt:s.startedAt,completedAt,results}
  const next:Project={...project,sprint:'',activeSprintId:undefined,sprintGoal:undefined,sprintStartDate:undefined,sprintEndDate:undefined,sprintDates:undefined,sprintStartedAt:undefined,completedSprints:[...(project.completedSprints??[]),record]}
  const moved=new Set(fresh.movingIds)
  const carry=issues.filter(i=>i.project===project.key&&moved.has(i.id))
  const remaining=issues.filter(i=>!carry.includes(i))
  // Append moved rows in the existing order. Backlog ordering is preserved for everyone else.
  const nextIssues=[...remaining,...carry.map(i=>({...i,sprintId:destination??null,carriedDone:i.type==='Quest'&&i.status==='Done'?true:undefined}))]
  return {data:{projects:projects.map(p=>p===project?next:p),issues:nextIssues},error:null}
}
