import { ArrowRight, ArrowUpRight, CalendarDays, CheckCircle2, CircleDashed, CircleDot, Columns3, Layers, ListTodo } from 'lucide-react'
import type {Project} from '@/services/mockProjects'
import {destination,overviewSummary,seed,stages} from './model.mjs'
import './overview.css'

type Issue = ReturnType<typeof seed>[number]
type Props = { project:Project; issues:Issue[]; assignee:string; openIssue:(issue:Issue)=>void }
const statusIcons = [CircleDashed,CircleDot,CheckCircle2]
export function Overview({project,issues,assignee,openIssue}:Props) {
  const data = overviewSummary(project,issues,assignee)
  return <div className="ov-grid">
    <div className="ov-main">
      <section className="ov-panel ov-sprint" aria-labelledby="ov-sprint-title">
        <div className="ov-section-head"><span><CalendarDays/>Active sprint</span>{data.active&&<span className="ov-live"><i/>Active</span>}</div>
        {data.active ? <>
          <div className="ov-sprint-title"><h2 id="ov-sprint-title">{project.sprint}</h2><a className="ov-link" href={destination(project,'Board')}>Open board <ArrowUpRight/></a></div>
          {data.counts ? <>
            <div className="ov-progress-line">
              <div><strong>{data.percent===null?'—':data.percent+'%'}</strong><span>Complete</span></div>
              <span>{data.counts[2]} of {data.total} sprint issues done</span>
            </div>
            <progress className="ov-progress" aria-label="Active sprint completion" value={data.counts[2]} max={data.total||1}/>
            <div className="ov-counts">{stages.map((status,index)=>{
              const Icon=statusIcons[index]
              return <div key={status} data-status={status}><span><Icon/>{status}</span><strong>{data.counts?.[index]}</strong></div>
            })}</div>
            {!data.total&&<p className="ov-muted">No issues in this sprint yet.</p>}
          </> : <p className="ov-muted">Sprint progress is unavailable until all sprint data is loaded.</p>}
        </> : <div className="ov-empty">
          <span className="ov-empty-icon"><CalendarDays/></span><h2 id="ov-sprint-title">No active sprint</h2>
          <p>{project.role==='Viewer'?'View the backlog or check planned sprints.':'Review the backlog and plan the next sprint.'}</p>
          <a className="ov-link" href={destination(project,'Sprints')}>View sprints <ArrowRight/></a>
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
