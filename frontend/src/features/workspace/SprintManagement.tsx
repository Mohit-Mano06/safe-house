import {ArrowRight,CalendarDays,CheckCircle2,ChevronDown,ChevronRight,Columns3,Flag,ListChecks,Plus,SquarePen,Target} from 'lucide-react'
import {IssueGlyph} from './IssueGlyph'
import type {Issue,Project} from '@/services/workspace/types'
import {canWrite} from '@/services/workspace/types'
import {destination,stages} from './model.mjs'
import {Drawer} from './Drawer'
import {formatSprintDay,sprintDate,sprintSummaries,type SprintSummary} from './sprintManagementRules'
import {canManageSprints} from './sprintEditorRules'
import {sprintStartBlock} from './sprintLifecycle'
import './sprintManagement.css'

type Props={project:Project;issues:Issue[];open:(id:string)=>void;create?:()=>void}
function Progress({s}:{s:SprintSummary}){
  if(!s.counts)return <p className="sm-muted">Progress unavailable.</p>
  const total=s.counts.reduce((sum,n)=>sum+n,0),done=s.counts[2]
  return <div className="sm-progress">
    <div className="sm-progress-heading"><strong>{done}<small> / {total} done</small></strong><span>{total?Math.round(done/total*100)+'% complete':'No issues scheduled'}</span></div>
    <div className="sm-track" role="img" aria-label={stages.map((stage,i)=>stage+': '+s.counts![i]).join(', ')}>{s.counts.map((n,i)=>n>0&&<span key={i} data-status={stages[i]} style={{flex:n}}/>)}</div>
    <div className="sm-legend">{stages.map((stage,i)=><span key={stage}><i data-status={stage}/>{stage} <b>{s.counts![i]}</b></span>)}</div>
  </div>
}
function Estimate({s}:{s:SprintSummary}){
  return <span>{s.points===null?(s.effortTotal===0&&(s.results?.length??s.issues.length)>0?'No new effort':'No estimates'):s.points+' pts'+(s.estimated<s.effortTotal?' · '+s.estimated+'/'+s.effortTotal+' estimated':'')}</span>
}
export function SprintManagement({project,issues,open,create}:Props){
  const summaries=sprintSummaries(project,issues),active=summaries.find(s=>s.status==='active'),planned=summaries.filter(s=>s.status==='planned'),completed=summaries.filter(s=>s.status==='completed')
  return <section className="sm" aria-label="Sprint management">
    <div className="sm-section"><h2>Active sprint</h2>{canManageSprints(project)&&create?<button className="ws-primary" data-sprint-create onClick={create}><Plus/>Create sprint</button>:!canWrite(project.role)&&<span className="sm-muted">View only</span>}</div>
    {active?<article className="sm-active">
      <div className="sm-card-head"><div><span className="sm-live"><i/> In progress</span><h3>{active.name}</h3><p className="sm-date"><CalendarDays/>{sprintDate(active)}</p></div><Flag className="sm-flag" aria-hidden="true"/></div>
      <div className="sm-goal"><Target/><p>{active.goal||'No sprint goal set.'}</p></div>
      <Progress s={active}/>
      <div className="sm-actions"><a className="ws-primary" href={destination(project,'Board')}><Columns3/>Open board<ArrowRight/></a><button data-sprint-open={active.id} onClick={()=>open(active.id)}>View details<ChevronRight/></button><span className="sm-muted"><Estimate s={active}/></span></div>
    </article>:<article className="sm-empty"><CalendarDays/><div><h3>No active sprint</h3><p>Review planned work in the backlog.</p></div><a href={destination(project,'Backlog')}>Open backlog<ArrowRight/></a></article>}
    <div className="sm-section"><h2>Planned sprints <span>{planned.length}</span></h2><a href={destination(project,'Backlog')}>Plan in backlog<ArrowRight/></a></div>
    <div className="sm-planned">{planned.length?planned.map(s=><button className="sm-sprint-row" key={s.id} data-sprint-open={s.id} onClick={()=>open(s.id)}>
      <span className="sm-row-icon"><CalendarDays/></span><span className="sm-row-name"><strong>{s.name}</strong><small>{sprintDate(s)}{s.goal?' · '+s.goal:''}</small></span>
      <span className="sm-row-summary">{s.issues.length} issues <small><Estimate s={s}/></small></span><ChevronRight/>
    </button>):<p className="sm-muted sm-blank">No planned sprints yet.</p>}</div>
    <details className="sm-history"><summary><ChevronDown/><CheckCircle2/><strong>Completed sprints</strong><span>{completed.length}</span></summary>
      {completed.length?completed.map(s=><button className="sm-sprint-row" key={s.id} data-sprint-open={s.id} onClick={()=>open(s.id)}><span className="sm-row-name"><strong>{s.name}</strong><small>{sprintDate(s)}</small></span><span className="sm-muted">{s.counts?s.counts[2]+" / "+s.counts.reduce((a,b)=>a+b,0)+" done":"History"}</span><ChevronRight/></button>):<p className="sm-muted sm-blank">No completed sprint records available.</p>}
    </details>
  </section>
}
export function SprintDetails({project,sprint:s,close,openIssue,openBacklog,returnIssue,editSprint,notice,startSprint,startProblem,returnAction,completeSprint,completeProblem}:{project:Project;sprint:SprintSummary;close:()=>void;openIssue:(issue:Issue)=>void;openBacklog:(id:string)=>void;returnIssue?:string|null;editSprint?:()=>void;notice?:string;startSprint?:()=>void;startProblem?:string|null;returnAction?:"edit"|"start"|"complete";completeSprint?:()=>void;completeProblem?:string|null}){
  const blocked=sprintStartBlock(project)||startProblem
  return <Drawer title="Sprint details" close={close}>{()=> <>
    <div className="drawer-body sm-detail">
      {notice&&<p className="sm-saved" role="status"><CheckCircle2/>{notice}</p>}
      <span className="sm-phase" data-phase={s.status}>{s.status}</span><h2>{s.name}</h2><p className="sm-date"><CalendarDays/>{sprintDate(s)}</p>
      {s.status==="completed"&&<p className="sm-muted">{formatSprintDay(s.completedAt)?"Closed "+formatSprintDay(s.completedAt):"Closure date unavailable"}</p>}
      <div className="sm-goal"><Target/><p>{s.goal||'No sprint goal set.'}</p></div>
      {s.status==='completed'?<>{s.results&&s.counts?<><Progress s={s}/><p className="sm-muted"><Estimate s={s}/></p><h3><ListChecks/>Sprint results <span>{s.results.length}</span></h3>{s.results.map(i=><div className="sm-result" key={i.id}><div><small>{i.id} · {i.type}</small><strong>{i.title}</strong>{i.carriedDone&&<small>Previously completed Quest</small>}</div><span>{i.status}</span></div>)}{!s.results.length&&<p className="sm-muted">No issues were scheduled.</p>}</>:<p className="sm-muted">Closure snapshot unavailable. Historical totals cannot be verified.</p>}</>:<>
      <Progress s={s}/><p className="sm-muted"><Estimate s={s}/></p>
      <h3><ListChecks/>Scheduled issues <span>{s.issues.length}</span></h3>
      {s.issues.length?s.issues.map(i=><button data-return-focus={returnIssue===i.id?true:undefined} className="sm-detail-row" key={i.id} onClick={()=>openIssue(i)}><IssueGlyph type={i.type} labeled/><span><small>{i.id} · {i.status}</small><strong>{i.title}</strong></span><ChevronRight/></button>):<p className="sm-muted">No issues scheduled.</p>}</>}
      {s.status==="active"&&canManageSprints(project)&&completeSprint&&<div className="sl-action"><button type="button" className="ws-primary" data-return-focus={!returnIssue&&returnAction==="complete"&&!completeProblem||undefined} aria-describedby={completeProblem?"completion-block":undefined} disabled={!!completeProblem} onClick={completeSprint}><CheckCircle2/>Complete sprint<ArrowRight/></button>{completeProblem&&<p id="completion-block" className="sm-muted">{completeProblem}</p>}</div>}
      {s.status==="planned"&&canManageSprints(project)&&startSprint&&<div className="sl-action"><button type="button" className="ws-primary" data-return-focus={!returnIssue&&returnAction==="start"&&!blocked||undefined} aria-describedby={blocked?"sprint-block":undefined} disabled={!!blocked} onClick={startSprint}><Flag/>Start sprint<ArrowRight/></button>{blocked&&<p id="sprint-block" className="sm-muted">{blocked}</p>}</div>}
    </div>
    {s.status!=='completed'&&<div className="drawer-actions sm-detail-actions">{s.status==='planned'&&canManageSprints(project)&&editSprint&&<button type="button" data-return-focus={!returnIssue&&(returnAction!=="start"||!!blocked)||undefined} onClick={editSprint}><SquarePen/>Edit sprint</button>}{s.status==='active'?<a className="ws-primary" href={destination(project,'Board')}>Open board<ArrowRight/></a>:<button className="ws-primary" onClick={()=>openBacklog(s.id)}>View in backlog<ArrowRight/></button>}</div>}
  </>}</Drawer>
}
