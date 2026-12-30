import {useLayoutEffect,useRef,useState} from 'react'
import {Bookmark,CheckCircle2,CircleDashed,CircleDot,FlaskConical,GitBranch,Plus,SquareCheck,UserRound} from 'lucide-react'
import {canWrite,type Project,type Issue} from '@/services/workspace/types'
import {people} from '../projects/artworkTheme'
import {Choice} from './Drawer'
import {destination,stages} from './model.mjs'
import {saveIssue} from './boardRules'
import {canManageSprints} from './sprintEditorRules'
import {startBoardDrag} from './boardDrag'
import './board.css'

const icons={Mission:Bookmark,Challenge:SquareCheck,Quest:GitBranch,Spike:FlaskConical}
const statusIcons=[CircleDashed,CircleDot,CheckCircle2]
type Props={
  project:Project; issues:Issue[]; shown:Issue[]; total:number
  update:(items:Issue[])=>void; edit:(i:Issue)=>void; create:()=>void
}
export function SprintBoard({project,issues,shown,total,update,edit,create}:Props){
  const write=canWrite(project.role)
  const [tab,select]=useState(stages[0])
  const gesture=useRef<ReturnType<typeof startBoardDrag>|null>(null)
  useLayoutEffect(()=>()=>gesture.current?.finish(),[issues,project,shown])
  const [notice,announce]=useState({id:'',text:'',error:false})
  const root=useRef<HTMLDivElement>(null)
  useLayoutEffect(()=>{
    if(!notice.id)return
    const target=root.current?.querySelector<HTMLButtonElement>('[data-ticket="'+CSS.escape(notice.id)+'"]')
    target?.focus({preventScroll:true})
    target?.scrollIntoView({block:'nearest'})
  },[notice])
  function move(issue:Issue,status:string){
    if(issue.status===status)return
    const result=saveIssue(project,issues,{...issue,status},true,{kind:'edit',original:issue})
    if(!result.error){
      update(result.items)
      select(status)
    }
    announce({id:issue.id,text:result.error || issue.id+' moved to '+status+'.',error:!!result.error})
  }
  if(!project.sprint)return <div className="sb-empty"><CircleDashed/><strong>No active sprint</strong>
    <p>Review the backlog for work planned in this project.</p>{canManageSprints(project)&&<a href={destination(project,'Sprints')}>Manage sprints &rarr;</a>}<a href={destination(project,'Backlog')}>Open backlog &rarr;</a></div>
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
      return <section key={s} aria-label={s} className="sb-lane" data-current={tab===s} data-lane={s}>
        <div className="ws-column"><Status/>{s}<span>{lanes[n].length}</span>
          {write&&s==='To Do'&&<button aria-label={'Create issue in '+s} onClick={create}><Plus/></button>}</div>
        {!lanes[n].length&&<div className="sb-slot">{total>shown.length?'No matches':'No issues'}</div>}
        {lanes[n].map(i=>{
          const Icon=icons[i.type as keyof typeof icons]??SquareCheck
          return <article className="sb-ticket" key={i.id} data-priority={i.priority}
            data-moved={!notice.error&&notice.id===i.id}>
            <button className="sb-open" data-ticket={i.id} draggable={false}
              data-movable={write}
              onPointerDown={e=>{
                if(!e.isPrimary||e.button!==0)return
                gesture.current?.finish()
                gesture.current=null
                const board=root.current
                if(!board||!write||e.pointerType==='touch'||board.clientWidth<=735)return
                gesture.current=startBoardDrag(e.currentTarget,board,e.nativeEvent,i.status,status=>move(i,status))
              }}
              onClick={e=>{
                if(!e.detail||!gesture.current?.dragged())edit(i)
              }}>
              <span className="sb-key"><Icon className={'sb-'+i.type} aria-label={i.type}/>{i.id}
                {i.parentId&&<span>in {i.parentId}</span>}</span>
              <strong title={i.title}>{i.title}</strong>
              <span className="sb-info">
                <span className="ws-level">{[1,2,3].map(k=><i key={k} style={{height:3*k+2,opacity:k>['Low','Medium','High'].indexOf(i.priority)+1?.22:1}}/>)}</span>
                {i.priority}
                <span className="sb-spacer"/>
                {i.storyPoints!=null&&<span className="sb-points" title={i.carriedDone&&i.status==="Done"?"Previously completed; not counted as new effort":"Story points"} aria-label={i.storyPoints+' story points'+(i.carriedDone&&i.status==="Done"?", previously completed":"")}>{i.storyPoints}</span>}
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
