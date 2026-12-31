import {useLayoutEffect,useRef,useState} from 'react'
import {ArrowDownUp,CheckCircle2,ChevronRight,CircleDashed,CircleDot,GripVertical,Layers,Plus,X} from 'lucide-react'
import {IssueGlyph} from './IssueGlyph'
import {canWrite,type Issue,type Project} from '@/services/workspace/types'
import {IssueFilterBar} from './IssueFilterBar'
import {changedFilters,defaultFilters} from './filterRules'
import {Choice,Drawer} from './Drawer'
import {filterRows,orderKey,reorder,scheduleKey,scopeChange,sprintOptions} from './backlogRules'
import {ViewControls} from './ViewControls'
import type {ViewPreferences} from './viewPreferences'
import {startBoardDrag} from './boardDrag'
import {stages} from './model.mjs'
import {saveIssue} from './boardRules'
import './backlog.css'

type Props={focusTargetRef?:{current:{project:string;sprint:string}|null};project:Project;issues:Issue[];update:(items:Issue[])=>void;edit:(i:Issue)=>void;create:()=>void;preferences:ViewPreferences;changeView:(value:ViewPreferences)=>void;resetView:()=>void}
type Action={issue:Issue;version:string;familyVersion:string;target?:string|null}
export function Backlog({project:p,issues,update,edit,create,preferences,changeView,resetView,focusTargetRef}:Props){
  const f={...preferences.filters,sort:preferences.sort}
  const [action,show]=useState<Action|null>(null)
  const [notice,tell]=useState('')
  const root=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    const target=focusTargetRef?.current
    if(!target||target.project!==p.key)return
    focusTargetRef!.current=null
    const group=Array.from(root.current?.querySelectorAll<HTMLDetailsElement>("details[data-lane]")??[]).find(el=>el.dataset.lane==="sprint:"+target.sprint)
    if(group){group.open=true;group.querySelector("summary")?.focus();group.scrollIntoView({block:"nearest"})}
  },[focusTargetRef,p.key])
  const drag=useRef<ReturnType<typeof startBoardDrag>|null>(null)
  useLayoutEffect(()=>()=>drag.current?.finish(),[issues,p,preferences])
  const write=canWrite(p.role)
  const local=issues.filter(i=>i.project===p.key)
  const pool=local.filter(i=>i.sprintId==null)
  const shown=filterRows(pool,f)
  const version=orderKey(p,issues)
  const sprints=sprintOptions(p)
  const manual=f.sort==='Manual'
  const active=changedFilters('Backlog',f).length>0
  const actionFor=(issue:Issue):Action=>({issue,version,familyVersion:scheduleKey(p,issues,issue.id)})
  function apply(run:()=>Issue[],msg:string){
    try{update(run());tell(msg)}
    catch(e){tell(e instanceof Error?e.message:'Unable to move this issue. Try again.')}
    show(null)
  }
  function rank(a:Action,before:string){
    if(!manual)return
    apply(()=>reorder(p,issues,a.issue.id,before,a.version),a.issue.id+' moved '+(before?'before '+before:'to the end of the backlog')+'.')
  }
  function change(i:Issue,patch:Partial<Issue>){
    const result=saveIssue(p,issues,{...i,...patch},false,{kind:'edit',original:i})
    if(result.error)return tell(result.error)
    update(result.items)
    tell(i.id+' updated.')
  }
  function transfer(a:Action,target:string|null){
    apply(()=>{
      if(a.version!==version || a.issue!==local.find(i=>i.id===a.issue.id))throw Error('The issue list changed. Review and retry.')
      return scopeChange(p,issues,a.issue.id,target,a.familyVersion).items
    },a.issue.id+' moved to '+(sprints.find(s=>s.id===target)?.name??'Backlog')+'.')
  }
  function row(i:Issue){
    const Status=[CircleDashed,CircleDot,CheckCircle2][stages.indexOf(i.status)]??CircleDashed
    const free=i.sprintId==null
    // Capture only when opening a move/drag, not on every row render.
    const actionForRow=()=>actionFor(i)
    return <article key={i.id} className="bl-row" data-lane={free?'before:'+i.id:undefined}>
      {write&&free&&manual?<button className="bl-grip" title="Drag to rank or schedule" aria-label={'Reorder '+i.id}
        onClick={e=>{if(!e.detail||!drag.current?.dragged())show(actionForRow())}}
        onPointerDown={e=>{
          if(!root.current||!e.isPrimary||e.button!==0)return
          const a=actionForRow()
          drag.current?.finish()
          drag.current=startBoardDrag(e.currentTarget,root.current,e.nativeEvent,'before:'+i.id,dest=>{
            if(dest.startsWith('sprint:'))show({...a,target:dest.slice(7)})
            else if(dest.startsWith('before:'))rank(a,dest.slice(7))
          },i.id+'  '+i.title)
        }}><GripVertical/></button>:<span/>}
      <button className="bl-title" onClick={()=>edit(i)}>
        <IssueGlyph type={i.type} labeled/><span>{i.id}</span>
        <strong title={i.title}>{i.title}</strong>{i.parentId&&<small>{i.parentId}</small>}
      </button>
      <span className="bl-status" data-state={i.status} title={i.status}><Status aria-label={i.status}/><span>{i.status}</span></span>
      <div className="bl-priority" data-level={i.priority}><Choice label={i.id+' priority'} value={i.priority} options={['High','Medium','Low']} disabled={!write} change={priority=>change(i,{priority})}/></div>
      <span className="bl-pts" title={i.carriedDone&&i.status==="Done"?"Previously completed; not counted as new effort":"Story points"}>{i.storyPoints??'–'}</span>
      <div className="bl-owner"><Choice label={i.id+' assignee'} value={i.owner==='Unassigned'?'—':i.owner} options={['—',...p.team]} disabled={!write} change={owner=>change(i,{owner:owner==='—'?'Unassigned':owner})}/></div>
      {write?<button className="bl-move" title="Move issue" aria-label={'Move '+i.id} onClick={()=>show(actionForRow())}><ArrowDownUp/><span>Move</span></button>:<span/>}
    </article>
  }
  const moving=action?.issue
  const family=moving?.type==='Challenge'?local.filter(i=>i.parentId===moving.id&&i.type==='Quest'):[]
  const parent=moving?.parentId?local.find(i=>i.id===moving.parentId):null
  return <div className="bl" ref={root}>
    <IssueFilterBar view="Backlog" project={p} projects={[p]} issues={local} assignee="" value={f}
      change={next=>changeView({...preferences,filters:next})} matched={shown.length} total={pool.length}
      extras={<ViewControls view="Backlog" value={preferences} change={changeView} reset={resetView}/>}/>
    {notice&&<div className="bl-notice" role="status">{notice}<button aria-label="Dismiss" onClick={()=>tell('')}><X/></button></div>}
    {!p.sprint&&<p className="bl-note">No active sprint. {sprints.length?'Review planned work below.':'Keep unscheduled work here.'}</p>}
    {sprints.map(s=>{
      const work=local.filter(i=>i.sprintId===s.id&&i.type!=='Chapter')
      const done=work.filter(i=>i.status==='Done').length
      return <details key={s.id} className="bl-group" data-lane={'sprint:'+s.id}>
        <summary><ChevronRight/><strong>{s.name}</strong><span data-phase={s.state}>{s.state}</span>
          <small>{work.length} {work.length===1?'issue':'issues'}</small><progress aria-label={s.name+' progress'} value={done} max={work.length||1}/><small>{done} done</small></summary>
        {work.map(row)}{!work.length&&<p className="bl-note">No issues scheduled.</p>}
      </details>
    })}
    <section className="bl-group" aria-label="Ranked backlog">
      <div className="bl-heading"><Layers/><strong>Backlog</strong><small>{shown.length} of {pool.length}</small>
        {f.type==='All types'&&<button aria-pressed={f.chapters} onClick={()=>changeView({...preferences,filters:{...preferences.filters,chapters:!f.chapters}})}>{f.chapters?'Hide':'Show'} chapters</button>}
        {!write&&<small>View only</small>}
      </div>
      {write&&!manual&&<p className="bl-note bl-rank-hint">Switch to Manual to reorder <button type="button" onClick={()=>changeView({...preferences,sort:'Manual'})}>Use manual order</button></p>}
      {shown.map(row)}
      {!shown.length&&<div className="bl-blank">{!pool.length?'No unscheduled issues yet.':active?'No issues match these filters.':'No open work. Check Done or show chapters.'}{active&&<button type="button" onClick={()=>changeView({...preferences,filters:defaultFilters('Backlog')})}>Clear filters</button>}</div>}
      {write&&<div className="bl-tail" data-lane="before:"><button onClick={create}><Plus/>Create issue</button></div>}
    </section>
    {moving&&action&&<Drawer title={'Move '+moving.id} close={()=>show(null)}>{()=> <div className="drawer-body bl-actions">
      <strong>{moving.title}</strong>
      {moving.type==='Quest'?<><p>Schedule this Quest with its parent Challenge.</p>
        {parent&&<button onClick={()=>show(actionFor(parent))}>Move {parent.id} &rarr;</button>}</>
        :moving.type==='Chapter'?<p>Chapters stay in the backlog.</p>
        :moving.status==='Done'?<p>Only open work can be scheduled.</p>
        :<>
          {!!family.length&&<p>{family.length} {family.length===1?'Quest follows':'Quests follow'} this Challenge: {family.map(i=>i.id+' ('+i.status+')').join(', ')}.</p>}
          {action.target!==undefined?<button className="ws-primary" onClick={()=>transfer(action,action.target!)}>Confirm move to {sprints.find(s=>s.id===action.target)?.name??'Backlog'}</button>
          :<>
            <div className="drawer-caption">Schedule</div>
            {sprints.filter(s=>s.id!==moving.sprintId).map(s=><button key={s.id} onClick={()=>show({...action,target:s.id})}>{s.name} &middot; {s.state}</button>)}
            {!sprints.length&&<p>No active or planned sprint.</p>}
            {moving.sprintId&&<button onClick={()=>show({...action,target:null})}>Return to backlog</button>}
          </>}
        </>}
      {moving.sprintId==null&&action.target===undefined&&(manual?<><div className="drawer-caption">Move before</div>
        {shown.filter(i=>i.id!==moving.id).map(i=><button key={i.id} onClick={()=>rank(action,i.id)}>{i.id} &middot; {i.title}</button>)}
        <button onClick={()=>rank(action,'')}>Move to end of backlog</button>
      </>:<p>Switch to Manual order to reorder issues.</p>)}
    </div>}</Drawer>}
  </div>
}
