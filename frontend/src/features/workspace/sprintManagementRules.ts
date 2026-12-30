import type {Issue,Project,Sprint} from '../../services/workspace/types.ts'
import {activeId,stages} from './model.mjs'
import {availablePlannedSprints} from './sprintRecords.ts'

export type SprintSummary = Omit<Sprint,'projectId'> & {dateLabel?:string; issues:Issue[]; counts:number[]|null; points:number|null; estimated:number; effortTotal:number}
export function sprintSummaries(project:Project,issues:Issue[]):SprintSummary[]{
  const active=activeId(project)
  const records:Omit<SprintSummary,'issues'|'counts'|'points'|'estimated'|'effortTotal'>[]=[
    ...(active?[{id:active,name:project.sprint,status:'active' as const,goal:project.sprintGoal??null,startDate:project.sprintStartDate??null,endDate:project.sprintEndDate??null,dateLabel:project.sprintDates,startedAt:project.sprintStartedAt}]:[]),
    ...availablePlannedSprints(project).map(s=>({id:s.id,name:s.name,goal:s.goal??null,status:'planned' as const,startDate:s.startDate??null,endDate:s.endDate??null})),
    ...(project.completedSprints??[]).filter(s=>s.projectId===project.id&&s.status==='completed')
  ]
  const seen=new Set<string>()
  return records.filter(s=>{if(seen.has(s.id))return false;seen.add(s.id);return true}).map(s=>{
    const rows=s.status==='completed'?[]:issues.filter(i=>i.project===project.key&&i.sprintId===s.id&&i.type!=='Chapter')
    const source=s.status==='completed'?s.results:rows
    const effort=source?.filter(i=>!(i.carriedDone&&i.type==='Quest'&&i.status==='Done'))??[]
    const estimates=effort.filter(i=>typeof i.storyPoints==='number'&&Number.isFinite(i.storyPoints)&&i.storyPoints>=0)
    return {...s,issues:rows,counts:source&&source.every(i=>stages.includes(i.status))?stages.map(status=>source.filter(i=>i.status===status).length):null,
      points:estimates.length?estimates.reduce((sum,i)=>sum+i.storyPoints!,0):null,estimated:estimates.length,effortTotal:effort.length}
  }).sort((a,b)=>{
    const rank={active:0,planned:1,completed:2}
    if(a.status!==b.status)return rank[a.status]-rank[b.status]
    const date=(s:SprintSummary)=>{const t=Date.parse((s.status==='completed'?s.completedAt??s.endDate:s.startDate)??'');return Number.isFinite(t)?t:Infinity}
    const da=date(a),db=date(b)
    return (da===db?0:a.status==='completed'&&da!==Infinity&&db!==Infinity?db-da:da-db)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id)
  })
}
export function formatSprintDay(value?:string|null){if(!value)return '';const d=new Date(value);return Number.isFinite(d.getTime())?new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(d):''}
export function sprintDate(s:SprintSummary){
  const start=formatSprintDay(s.startDate),end=formatSprintDay(s.endDate)
  return s.dateLabel || (start&&end?start+' – '+end:start?'Starts '+start:end?'Ends '+end:'Dates not set')
}
