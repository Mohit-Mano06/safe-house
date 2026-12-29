import {useLayoutEffect,useRef,useState} from 'react'
import {Bookmark,CheckCircle2,CircleDashed,CircleDot,FlaskConical,GitBranch,Plus,SquareCheck,UserRound} from 'lucide-react'
import {canWrite,type Project,type Issue} from '@/services/workspace/types'
import {people} from '../projects/artworkTheme'
import {Choice} from './Drawer'
import {destination,stages} from './model.mjs'
import {saveIssue} from './boardRules'
import './board.css'

const icons={Mission:Bookmark,Challenge:SquareCheck,Quest:GitBranch,Spike:FlaskConical}
const statusIcons=[CircleDashed,CircleDot,CheckCircle2]
type Props={
  project:Project; issues:Issue[]; shown:Issue[]; total:number
  update:(items:Issue[])=>void; edit:(i:Issue)=>void; create:(status:string)=>void
}
export function SprintBoard({project,issues,shown,total,update,edit,create}:Props){
  const write=canWrite(project.role)
  const [tab,select]=useState(stages[0])
  const [drag,pick]=useState('')
  const [hover,highlight]=useState('')
  const [notice,announce]=useState({id:'',text:'',error:false})
  const root=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if(!notice.id)return
    const target=root.current?.querySelector<HTMLButtonElement>('[data-ticket="'+CSS.escape(notice.id)+'"]')
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'nearest'})
  },[notice])
  function cancel(){pick('');highlight('')}
  function move(issue:Issue,status:string){
    cancel()
    if(issue.status===status)return
    const result=saveIssue(project,issues,{...issue,status},true)
    if(!result.error){
      update(result.items)
      select(status)
    }
    announce({id:issue.id,text:result.error || issue.id+' moved to '+status+'.',error:!!result.error})
  }
  if(!project.sprint)return <div className="sb-empty"><CircleDashed/><strong>No active sprint</strong>
    <p>Review the backlog for work planned in this project.</p><a href={destination(project,'Backlog')}>Open backlog &rarr;</a></div>
  const lanes=stages.map(s=>shown.filter(i=>i.status===s))
  return <div ref={root} className="sb">
    <div className="sb-live" role="status">{!notice.error&&notice.text}</div>
    {notice.error&&<div className="sb-alert" role="alert">{notice.text}<button onClick={()=>announce({id:'',text:'',error:false})}>Dismiss</button></div>}
    {!total?<div className="sb-empty"><strong>Your sprint is empty</strong><a href={destination(project,'Backlog')}>Open backlog &rarr;</a></div>
      :!shown.length?<p role="status">No issues match these filters.</p>:null}
    <div className="sb-tabs" role="group" aria-label="Visible column">{stages.map((s,n)=>
      <button key={s} aria-pressed={tab===s} onClick={()=>select(s)}>{s} <span>{lanes[n].length}</span></button>)}</div>
    <div className="sb-grid">{stages.map((s,n)=>{
      const Status=statusIcons[n]
      return <section key={s} aria-label={s} className="sb-lane" data-current={tab===s} data-over={hover===s}
        onDragOver={e=>{
          if(!drag || lanes[n].some(i=>i.id===drag))return
          e.preventDefault()
          e.dataTransfer.dropEffect='move'
          highlight(s)
        }}
        onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))highlight('')}}
        onDrop={e=>{
          e.preventDefault()
          const issue=shown.find(i=>i.id===drag)
          if(issue)move(issue,s)
          else cancel()
        }}>
        <div className="ws-column"><Status/>{s}<span>{lanes[n].length}</span>
          {write&&<button aria-label={'Create issue in '+s} onClick={()=>create(s)}><Plus/></button>}</div>
        {!lanes[n].length&&<div className="sb-slot">{drag?'Drop here':total>shown.length?'No matches':'No issues'}</div>}
        {lanes[n].map(i=>{
          const Icon=icons[i.type as keyof typeof icons]??SquareCheck
          return <article className="sb-ticket" key={i.id} data-drag={drag===i.id} data-priority={i.priority}
            data-moved={!notice.error&&notice.id===i.id}>
            <button className="sb-open" data-ticket={i.id} onClick={()=>edit(i)} draggable={write}
              onDragStart={e=>{
                e.dataTransfer.effectAllowed='move'
                e.dataTransfer.setData('text/plain',i.id)
                pick(i.id)
              }} onDragEnd={cancel}>
              <span className="sb-key"><Icon className={'sb-'+i.type} aria-label={i.type}/>{i.id}
                {i.parentId&&<span>in {i.parentId}</span>}</span>
              <strong title={i.title}>{i.title}</strong>
              <span className="sb-info">
                <span className="ws-level">{[1,2,3].map(k=><i key={k} style={{height:3*k+2,opacity:k>['Low','Medium','High'].indexOf(i.priority)+1?.22:1}}/>)}</span>
                {i.priority}
                <span className="sb-spacer"/>
                {i.storyPoints!=null&&<span className="sb-points" title="Story points" aria-label={i.storyPoints+' story points'}>{i.storyPoints}</span>}
                <span className="ws-avatar" title={i.owner} style={{color:people[i.owner.charCodeAt(0)%5]}}>
                  {i.owner==='Unassigned'?<UserRound aria-label="Unassigned"/>:i.owner}</span>
              </span>
            </button>
            {write&&<Choice label={'Move '+i.id+' to'} compact value={s} options={stages} change={value=>move(i,value)}/>}
          </article>
        })}
      </section>
    })}</div>
  </div>
}
