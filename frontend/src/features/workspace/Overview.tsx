import { ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, CircleDashed, CircleDot, Columns3, Layers, ListTodo } from 'lucide-react'
import type {Issue,Project} from '@/services/workspace/types'
import {destination,overviewSummary,scopedDestination,stages} from './model.mjs'
import './overview.css'

type Props = { project:Project; issues:Issue[]; assignee:string; openIssue:(issue:Issue)=>void }
const statusIcons = [CircleDashed,CircleDot,CheckCircle2]
const sprintScopes=['sprint-todo','sprint-in-progress','sprint-done']
export function Overview({project,issues,assignee,openIssue}:Props) {
  const data = overviewSummary(project,issues,assignee)
  return <div className="ov-grid">
    <div className="ov-main">
      <section className="ov-panel ov-sprint" aria-labelledby="ov-sprint-title">
        <div className="ov-section-head"><span><CalendarDays/>Active sprint</span>{data.active&&<span className="ov-live"><i/>Active</span>}</div>
        {data.active ? <>
          <div className="ov-sprint-title"><h2 id="ov-sprint-title">{project.sprint}</h2><a className="ov-link" href={destination(project,'Board')}>Open board <ArrowUpRight/></a></div>
          <p className="ov-goal">{project.sprintGoal||'No sprint goal set'}</p>
          {data.counts ? <>
            <div className="ov-progress-line" role="group" aria-label={data.counts[2]+' of '+data.total+' sprint issues done'}>
              <div><strong>{data.counts[2]}<small> / {data.total}</small></strong><span>Issues completed</span></div>
            </div>
            <div className="sm-track" role="img" aria-label={stages.map((stage,i)=>stage+': '+data.counts![i]).join(', ')}>{data.counts.map((n,i)=>n>0&&<span key={i} data-status={stages[i]} style={{flex:n}}/>)}</div>
            <div className="ov-counts">{stages.map((status,index)=>{
              const Icon=statusIcons[index]
              return <a key={status} data-status={status} href={scopedDestination(project,sprintScopes[index])} aria-label={status+', '+data.counts?.[index]+' sprint issues'}><span><Icon/>{status}</span><strong>{data.counts?.[index]}</strong><ArrowUpRight className="ov-count-arrow" aria-hidden="true"/></a>
            })}</div>
            {!data.total&&<p className="ov-muted">No issues in this sprint yet.</p>}
          </> : <p className="ov-muted">Sprint progress is unavailable until all sprint data is loaded.</p>}
        </> : <div className="ov-empty">
          <span className="ov-empty-icon"><CalendarDays/></span><h2 id="ov-sprint-title">No active sprint</h2>
          <p>{project.role==='Viewer'?'Review the work awaiting a sprint.':'Review planned work and start the next sprint.'}</p>
          <a className="ov-link" href={destination(project,project.role==='Viewer'?'Backlog':'Sprints')}>{project.role==='Viewer'?'Open backlog':'Manage sprints'} <ArrowRight/></a>
        </div>}
      </section>
      <section className="ov-panel ov-backlog" aria-labelledby="ov-backlog-title">
        <div className="ov-section-head"><span><Layers/>Backlog</span><a className="ov-link" href={destination(project,'Backlog')}>Open backlog <ArrowUpRight/></a></div>
        <div className="ov-backlog-body"><h2 id="ov-backlog-title">{data.backlog===null?'—':data.backlog}</h2><span>{data.backlog===1?'Issue':'Issues'} without a sprint</span></div>
      </section>
    </div>
    <div className="ov-side">
      <section className="ov-panel" aria-labelledby="ov-work-title">
        <div className="ov-section-head"><h2 id="ov-work-title"><ListTodo/>My work</h2><span className="ov-muted">{data.mine.length} open</span></div>
        <p className="ov-muted">Assigned to you in this project</p>
        {data.mine.length ? <div className="ov-issues">{data.mine.slice(0,5).map((issue:Issue)=><button type="button" className="ov-issue" key={issue.id} onClick={()=>openIssue(issue)}>
          <span className="ov-issue-marker" data-status={issue.status}><CircleDot/></span>
          <span className="ov-issue-info"><strong>{issue.title}</strong><small>{issue.id} · {issue.status}</small></span><ArrowUpRight/>
        </button>)}</div> : <div className="ov-work-empty"><CheckCircle2/><span>No open issues assigned to you.</span></div>}
        {data.mine.length>5&&<a className="ov-link ov-footer-link" href={scopedDestination(project,'project-open')}>See all {data.mine.length} in this project <ArrowRight/></a>}
        <a className="ov-link ov-footer-link" href={destination(project,'My work')}>My work across projects <ArrowRight/></a>
      </section>
      <section className="ov-panel ov-navigation" aria-label="Project shortcuts">
        <a href={destination(project,'Board')}><Columns3/><span>Board</span><ArrowUpRight/></a>
        <a href={destination(project,'Issues')}><ListTodo/><span>All issues</span><ArrowUpRight/></a>
        <a href={destination(project,'Sprints')}><CalendarDays/><span>Sprints</span><ArrowUpRight/></a>
      </section>
    </div>
  </div>
}
