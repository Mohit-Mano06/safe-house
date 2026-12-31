import {useRef,useState} from 'react'
import {ArrowRight,CalendarDays,Flag,Target} from 'lucide-react'
import {Drawer} from './Drawer'
import {sprintDate} from './sprintManagementRules'
import type {StartPreview} from './sprintLifecycle'
import {stages} from './model.mjs'
import './sprintLifecycle.css'

export function SprintStart({preview,close,start}:{preview:StartPreview;close:()=>void;start:()=>string|null}){
  const s=preview.sprint
  const [problem,setProblem]=useState('')
  const submitting=useRef(false)
  return <Drawer title="Start sprint" close={close}>{dismiss=><>
    <div className="drawer-body sl-body">
      <div className="sl-intro"><span className="sl-icon"><Flag/></span><div><span className="sm-phase" data-phase="planned">Planned</span><h2>{s.name}</h2><p className="sm-date"><CalendarDays/>{sprintDate(s)}</p></div></div>
      <div className="sm-goal"><Target/><p>{s.goal||'No sprint goal set.'}</p></div>
      <section className="sl-scope" aria-label="Sprint scope preview">
        <h3>Sprint scope</h3>
        <div className="sl-totals"><div><strong>{s.issues.length}</strong><span>Scheduled issues</span></div><div><strong>{s.points??'—'}</strong><span>Estimated points</span></div></div>
        {s.estimated<s.effortTotal&&<p className="sm-muted">{s.estimated} of {s.effortTotal} eligible issues estimated.</p>}
        <div className="sl-statuses">{stages.map((stage,i)=><div key={stage}><span><i data-status={stage}/>{stage}</span><strong>{s.counts?.[i]??'—'}</strong></div>)}</div>
      </section>
      {!s.issues.length&&<p className="sl-note">This sprint is empty. You can schedule work from the backlog after starting.</p>}
      <p className="sl-note">{s.issues.length} scheduled {s.issues.length===1?'issue':'issues'} → Active Board. Planned dates and assignments stay unchanged.</p>
      {problem&&<p role="alert" className="se-error">{problem}</p>}
    </div>
    <div className="drawer-actions"><button type="button" data-return-focus onClick={dismiss}>Cancel</button><button type="button" className="ws-primary" disabled={!!problem} onClick={()=>{
      if(submitting.current||problem)return
      submitting.current=true
      const error=start()
      if(error){submitting.current=false;setProblem(error)}
    }}>Start sprint<ArrowRight/></button></div>
  </>}</Drawer>
}
