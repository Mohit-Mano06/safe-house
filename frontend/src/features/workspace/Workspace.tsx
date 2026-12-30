import {canWrite} from '@/services/workspace/types'
import {useCallback,useEffect,useRef,useState} from 'react'
import {ArrowLeft,CalendarDays,Columns3,Diamond,Layers,Library,Check,LogOut,Menu,PanelLeft,Plus,Search,SquareCheck,X,Rows3,GitBranch,ChevronsUpDown,ArrowUpRight} from 'lucide-react'
import type {Issue,Project} from '@/services/workspace/types'
import logo from '@/assets/logo.svg?inline'
import {Weave} from '../projects/Artwork'
import {tint,people} from '../projects/artworkTheme'
import {boardIssues,destination,pages,visibleIssues} from './model.mjs'
import './workspace.css'
import {Overview} from './Overview'

type Props = {
  navigationGuard: {current:((run:()=>void)=>void)|null};
  project:Project; projects:Project[]; page:string; issues:Issue[]; update:(items:Issue[])=>void
  account:string; initials:string; signOut:()=>void; signingOut:boolean; error:string
}
import {NavGlyph} from './NavGlyph'

function trackLight(event: React.PointerEvent<HTMLButtonElement>) {
  if (event.pointerType !== 'mouse' || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return
  const card = event.currentTarget
  const bounds = card.getBoundingClientRect()
  card.style.setProperty('--light-x', (event.clientX - bounds.left) + 'px')
  card.style.setProperty('--light-y', (event.clientY - bounds.top) + 'px')
}
const types={Chapter:Library,Mission:Layers,Challenge:SquareCheck,Quest:GitBranch,Spike:Diamond}
import {Backlog} from './Backlog'
import {SprintBoard} from './SprintBoard'
import {newIssue} from './creation'
import {IssuePanel} from './IssuePanel'
import {saveIssue} from './boardRules'
function Avatar({name}:{name:string}) {
  return <span className="ws-avatar" style={{color:people[name.charCodeAt(0)%5]}}>{name}</span>
}
import {Choice,Drawer,ResultArrow} from './Drawer'
export function Workspace({navigationGuard,project:p,projects,page,issues,update,account,initials,signOut,signingOut,error}:Props){
  const [small,collapse]=useState(()=>localStorage.getItem('sh-sidebar')==='small')
  const [mobile,showNav]=useState(false)
  const [global,searchGlobal]=useState('')
  const [panel,setPanel]=useState('')
  const [draft,setDraft]=useState<Issue|null>(null)
  function edit(issue:Issue|null){report('');setDraft(issue)}
  const [trail,track]=useState<string[]>([])
  const [savedKey,notice]=useState('')
  const recent=issues.find(i=>i.id===savedKey)
  function visit(next:Issue){
    if(!draft)return
    const index=trail.indexOf(next.id)
    track(index<0?[...trail,draft.id]:trail.slice(0,index))
    edit(next)
  }
  const [q,search]=useState(''),[owner,assign]=useState(''),[kind,filter]=useState('')
  const [compact,density]=useState(false)
  const [problem,report]=useState('')
  const heading=useRef<HTMLHeadingElement>(null)
  const toggle=useCallback(()=>{
    if(matchMedia('(max-width: 850px)').matches)showNav(v=>!v)
    else {localStorage.setItem('sh-sidebar',small?'wide':'small');collapse(!small)}
  },[small])
  useEffect(()=>{
    heading.current?.focus()
    const desktop=matchMedia('(min-width: 851px)')
    const dismiss=()=>showNav(false)
    desktop.addEventListener('change',dismiss)
    return ()=>desktop.removeEventListener('change',dismiss)
  },[])
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(document.querySelector('.ws dialog[open]'))return
      if(e.key==='Escape')showNav(false)
      if(e.ctrlKey||e.metaKey){
        if(e.key.toLowerCase()==='k'){e.preventDefault();setPanel('Find anything')}
        if(e.key.toLowerCase()==='b'){e.preventDefault();toggle()}
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[toggle])
  const board=page==='Board', mine=page==='My work'
  const list=board||mine||page==='Issues'||page==='Backlog'
  const all=issues.filter(i=>i.project===p.key)
  const sprint:Issue[]=boardIssues(p,all)
  const done=sprint.filter(i=>i.status==='Done').length
  const shown:Issue[]=visibleIssues(issues,p.key,page,q,owner,kind,initials,p)
  const write=canWrite(p.role)
  const source=draft && projects.find(pr=>pr.key===draft.project)
  const isNew=draft&&!issues.some(i=>i.id===draft.id)
  const query=global.trim().toLowerCase()
  const matches=projects.filter(pr=>(pr.name+' '+pr.key).toLowerCase().includes(query))
  const hits=panel==='Find anything'?issues.filter(i=>(i.id+' '+i.title).toLowerCase().includes(query)):[]
  function closePanel(){setPanel('');searchGlobal('')}
  function create(){edit(newIssue(p,issues,page))}
  function reset(){search('');assign('');filter('')}
  function card(i:Issue){
    const Icon=types[i.type as keyof typeof types]
    return <button className="ws-card" key={i.id} onClick={()=>edit(i)}
      onPointerMove={trackLight} data-priority={i.priority}>
      <span className="ws-meta"><span className={'ws-kind ws-'+i.type}><Icon/>{i.type}</span><span className="ws-key">{i.id}</span>
      <span className="ws-level" title={i.priority+' priority'} aria-label={i.priority+' priority'}>{[1,2,3].map(n=><i key={n} style={{height:3*n+2,opacity:n>['Low','Medium','High'].indexOf(i.priority)+1?.22:1}}/>)}</span></span>
      <strong>{i.title}</strong>
      <span className="ws-row"><span className="ws-priority">{board?i.priority+' priority':i.status}</span><ArrowUpRight className="ws-open-card"/><Avatar name={i.owner}/></span>
    </button>
  }
  return <div className={'ws'+(small?' ws-small':'')+(mobile?' ws-open':'')+(compact?' ws-dense':'')} style={tint(p.i)}>
    {mobile&&<button className="ws-shade" aria-label="Dismiss navigation" onClick={()=>showNav(false)}/>}
    <aside>
      <div className="ws-brand"><img src={logo} alt=""/><b>SafeHouse</b><button aria-label="Toggle sidebar" title="Toggle sidebar (Ctrl B)" onClick={toggle}><PanelLeft/></button></div>
      <button className="ws-switch" aria-label="Switch project" onClick={()=>setPanel('Switch project')}><b>{p.key}</b><span>{p.name}<small>{p.team.length} members</small></span><ChevronsUpDown/></button>
      <nav aria-label="Workspace">{pages.map((name,j)=>{
        return <div key={name}>{(j===1||j===6)&&<small>{j===1?'Workspace':'Project tools'}</small>}
          <a href={destination(p,name)} title={name} aria-label={name} aria-current={page===name?'page':undefined} onClick={()=>showNav(false)}><NavGlyph name={name}/><span>{name}</span>{name==='My work'&&<small className="ws-count">{issues.filter(i=>i.owner===initials&&i.status!=='Done').length}</small>}</a></div>
      })}</nav>
      <a href="#/" aria-label="All projects" title="All projects"><ArrowLeft/><span>All projects</span></a>
    </aside>
    <section className="ws-view" inert={mobile}>
      <div className="ws-top">
        <button className="ws-menu" aria-label="Open navigation" onClick={toggle}><Menu/></button>
        <button className="ws-name" onClick={()=>setPanel('Switch project')}>{p.name}</button><span>/</span>{page}
        <button className="ws-find" aria-label="Global search" onClick={()=>setPanel('Find anything')}><Search/><span>Search</span><kbd>Ctrl K</kbd></button>
        <button aria-label="Account menu" onClick={()=>setPanel('Account')}><Avatar name={initials}/></button>
      </div>
      <div className="ws-body">
        <div className={'ws-banner'+(page==='Overview'?' ws-overview-banner':'')}>
          <Weave i={p.i}/>
          <div><h1 tabIndex={-1} ref={heading}>{page==='Overview'?p.name:board&&p.sprint?p.sprint:page}
            {board&&p.sprint&&<em>Active</em>}</h1>
            <div className="ws-sub">{page==='Overview'?<><span>{p.key}</span><span>·</span><span>{p.role}</span></>:board&&p.sprint?<><CalendarDays/> {p.key==='SH'?'Dec 21 – Jan 3':p.name}<progress value={done} max={sprint.length||1}/>{done} of {sprint.length} done</>:mine?'Across all projects':p.name+' · '+p.role}</div>
            {board&&p.sprintGoal&&<p className="sb-goal">{p.sprintGoal}</p>}
            {board&&!write&&<span className="sb-goal">View only</span>}
            {page==='Overview'&&p.description&&<p className="ws-overview-description">{p.description}</p>}
          </div>
          {(list||page==='Overview')&&(!board||p.sprint)&&write&&!mine&&<button className="ws-primary" onClick={create}><Plus/>Create issue</button>}
        </div>
        {page==='Backlog'&&<Backlog project={p} issues={issues} update={update} edit={edit} create={create}/>}
        {list&&page!=='Backlog'&&(!board||p.sprint)&&<>
          <div className="ws-tools">
            <label><Search/><input type="search" placeholder="Search issues" aria-label="Search issues" value={q} onChange={e=>search(e.target.value)}/></label>
            <Choice label="Issue type" value={kind} options={['',...Object.keys(types).filter(t=>!board||t!=='Chapter')]} change={filter}/>
            {board&&<button aria-pressed={owner===initials} onClick={()=>assign(owner===initials?'':initials)}>Assigned to me</button>}
            <button className="ws-density"  aria-pressed={compact} onClick={()=>density(!compact)}><Rows3/>{compact?'Comfortable':'Compact'}</button>
            {!mine&&<div className="ws-team">{p.team.map(m=><button key={m} title={'Filter by '+m} aria-pressed={owner===m} onClick={()=>assign(owner===m?'':m)}><Avatar name={m}/></button>)}</div>}
          </div>
          {(q||owner||kind)&&<button onClick={reset}>{shown.length} {shown.length===1?'result':'results'} · Clear filters <X/></button>}
          {!board&&<div className="ws-list">{shown.map(card)}{!shown.length&&'No issues to show'}</div>}
        </>}
        {board&&<SprintBoard project={p} issues={issues} shown={shown} total={sprint.length} update={update} edit={edit} create={create}/>}
        {page==='Overview'&&<Overview project={p} issues={issues} assignee={initials} openIssue={edit}/>}
        {page==='Sprints'&&<div className="ws-list">
          <a href={destination(p,'Board')}><Columns3/>{p.sprint||'No active sprint'} · {done} of {sprint.length} complete</a>
          <a href={destination(p,'Backlog')}><Rows3/>Backlog · {all.filter(i=>i.sprintId===null&&i.type!=='Chapter'&&i.status!=='Done').length} issues</a>
        </div>}
        {page==='Members'&&p.team.map(m=><div className="ws-member" key={m}><Avatar name={m}/>{m===initials?account:m}</div>)}
        {page==='Settings'&&<div className="ws-list"><strong>Project key · {p.key}</strong><button onClick={toggle}><PanelLeft/>Toggle sidebar</button><a href={destination(p,'Members')}>View members</a></div>}
      </div>
      <div className="ws-foot">Demo workspace · Changes last until reload or sign-out</div>
    </section>
    {panel&&<Drawer title={panel} close={closePanel}>{()=>panel==='Account'?
      <div className="drawer-body">
        <div className="identity"><Avatar name={initials}/><strong>{account}</strong></div>
        <div className="drawer-caption">Current project</div>
        <button className="result" onClick={()=>setPanel('Switch project')}><b>{p.key}</b><span>{p.name}<small>{p.role}</small></span><ChevronsUpDown/></button>
        <button className="exit" disabled={signingOut} onClick={signOut}><LogOut/>{signingOut?'Signing out…':'Sign out'}</button>
        {error&&<span role="alert">{error}</span>}
      </div>:<>
        <div className="drawer-body">
          <div className="drawer-search"><Search/><input autoFocus placeholder={panel==='Switch project'?'Find a project':'Search projects and issues'} aria-label="Find" value={global} onChange={e=>searchGlobal(e.target.value)}/></div>
          {matches.length>0&&<div className="drawer-caption">Projects</div>}
          {matches.map(pr=><a className="result" key={pr.key} href={destination(pr,'Overview')} style={tint(pr.i)} onClick={()=>{showNav(false);closePanel()}}>
            <b>{pr.key}</b><span>{pr.name}<small>{pr.sprint||'No active sprint'} · {pr.role}</small></span>{p.key===pr.key?<Check/>:<ResultArrow/>}
          </a>)}
          {hits.length>0&&<div className="drawer-caption">Issues</div>}
          {hits.map(i=><button className="result" key={i.id} onClick={()=>{closePanel();edit(i)}}><span>{i.title}<small>{i.id} · {i.status}</small></span><ResultArrow/></button>)}
          {!matches.length&&!hits.length&&<p role="status">No matches. Try a different name or key.</p>}
        </div>
        <div className="drawer-actions"><a href="#/"><ArrowLeft/>All projects</a></div>
      </>}</Drawer>}
    {recent&&!draft&&<div className="ip-toast" role="status">{recent.id} saved
      <button onClick={()=>{notice('');edit(recent)}}>Open issue</button>
      <button aria-label="Dismiss message" onClick={()=>notice('')}><X/></button>
    </div>}
    {draft&&source&&<IssuePanel navigationGuard={navigationGuard} previous={issues.find(i=>i.id===trail.at(-1))} visit={visit} key={draft.id} issues={issues} draft={draft} project={source} isNew={!!isNew} problem={problem} change={edit} close={()=>{track([]);edit(null)}} save={saved=>{
      const result=saveIssue(source,issues,saved)
      if(result.error){report(result.error);return false}
      update(result.items)
      notice(saved.id)
      return true
    }}/>}
  </div>
}
