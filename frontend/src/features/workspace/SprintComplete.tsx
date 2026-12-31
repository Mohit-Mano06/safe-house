import {useRef,useState} from 'react'
import {ArrowRight,CheckCircle2,Flag,Layers} from 'lucide-react'
import {Drawer} from './Drawer'
import type {CompletionPreview} from './sprintCompletion'
import './sprintLifecycle.css'

export function SprintComplete({preview,close,complete}:{preview:CompletionPreview;close:()=>void;complete:(destination:string|null)=>string|null}){
  const {sprint:s,unfinished,carriedDone,destinations}=preview
  const [target,setTarget]=useState<string|null|undefined>(unfinished?undefined:null)
  const [problem,setProblem]=useState('')
  const submitting=useRef(false)
  return <Drawer title="Complete sprint" close={close}>{dismiss=><>
    <div className="drawer-body sl-body">
      <div className="sl-intro"><span className="sl-icon"><Flag/></span><div><span className="sm-phase" data-phase="active">Active</span><h2>{s.name}</h2><p className="sm-muted">Review the outcome before closing.</p></div></div>
      <section className="sl-scope" aria-label="Completion preview">
        <h3>Sprint outcome</h3>
        <div className="sl-totals"><div><strong>{s.counts?.[2]??0}</strong><span>Completed</span></div><div><strong>{unfinished}</strong><span>Unfinished</span></div></div>
        {carriedDone>0&&<p className="sm-muted">{carriedDone} completed {carriedDone===1?'Quest follows its':'Quests follow their'} unfinished Challenge. Their results remain in history; their points are not counted as new effort.</p>}
      </section>
      {unfinished>0?<section className="sl-scope sl-destinations" aria-label="Destination for unfinished work">
        <h3>Move unfinished work to</h3>
        {[{id:null,name:'Backlog'},...destinations].map(d=><label key={d.id??'backlog'} className="sl-option">
          <input type="radio" name="carryover" checked={target===d.id} onChange={()=>setTarget(d.id)}/><Layers/><span>{d.name}<small>{d.id===null?'Append to the backlog':'Keep scheduled in this planned sprint'}</small></span>
        </label>)}
      </section>:<p className="sl-note">No unfinished issues need to move.</p>}
      {target!==undefined&&unfinished>0&&<p className="sl-note sl-consequence">{unfinished} unfinished {unfinished===1?'issue':'issues'} → {target===null?'Backlog':destinations.find(d=>d.id===target)?.name??'Selected sprint'}{carriedDone>0?' · '+carriedDone+' completed '+(carriedDone===1?'Quest travels':'Quests travel')+' with the parent':''}.</p>}
      <p className="sl-note">Closing captures an immutable sprint history and clears the active Board. You can then start another planned sprint.</p>
      {problem&&<p className="se-error" role="alert">{problem}</p>}
    </div>
    <div className="drawer-actions">
      {target===undefined&&!problem&&<span id="destination-hint" role="status">Choose where unfinished issues go.</span>}
      <button type="button" data-return-focus onClick={dismiss}>Cancel</button><button type="button" className="ws-primary" aria-describedby={target===undefined&&!problem?'destination-hint':undefined} disabled={target===undefined||!!problem} onClick={()=>{
      if(target===undefined||submitting.current||problem)return
      submitting.current=true
      const error=complete(target)
      if(error){submitting.current=false;setProblem(error)}
    }}><CheckCircle2/>Complete sprint<ArrowRight/></button></div>
  </>}</Drawer>
}
