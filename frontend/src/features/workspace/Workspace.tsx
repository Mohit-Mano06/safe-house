import {canWrite,hasProjectAccess} from '@/services/workspace/types'
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowLeft,CalendarDays,Check,ChevronLeft,ChevronRight,List,LogOut,Menu,PanelLeft,Plus,Search,X,ChevronsUpDown} from 'lucide-react'
import {IssueGlyph, IssuePriority} from './IssueGlyph'
import type {Issue,Project,WorkspaceData} from '@/services/workspace/types'
import logo from '@/assets/logo.svg?inline'
import {Weave} from '../projects/Artwork'
import {tint,people} from '../projects/artworkTheme'
import {boardIssues,destination,pages} from './model.mjs'
import './workspace.css'
import {IssueFilterBar} from './IssueFilterBar'
import {issueScope,issueMatcher,type FilterView} from './filterRules'
import {browserStorage,defaultView,loadView,normalizeView,preferenceKey,resetView,saveView,scopedView,sortIssues,type ViewPreferences} from './viewPreferences'
import {ViewControls} from './ViewControls'
import {SearchPalette} from './SearchPalette'
import {refKey,type SearchRef} from './searchRules'
import {Overview} from './Overview'
import {SprintManagement,SprintDetails} from './SprintManagement'
import {sprintDate,sprintSummaries} from './sprintManagementRules'
import {SprintStart} from './SprintStart'
import {SprintComplete} from './SprintComplete'
import {prepareSprintCompletion,completeSprint,type CompletionPreview} from './sprintCompletion'
import {prepareSprintStart,startSprint,type StartPreview} from './sprintLifecycle'
import {SprintEditor} from './SprintEditor'
import {canManageSprints,saveSprintMetadata,type SprintEditIntent} from './sprintEditorRules'

type Props = {
  projectArrival?:boolean;
  rememberSearch:(ref:SearchRef)=>void; readSearchHistory:()=>SearchRef[];
  backlogFocusRef?: {current:{project:string;sprint:string}|null};
  navigationGuard: {current:((run:()=>void)=>void)|null};
  project:Project; projects:Project[]; page:string; scope?:string; issues:Issue[]; update:(items:Issue[])=>void; updateProjects?:(projects:Project[])=>void;updateWorkspace?:(data:WorkspaceData)=>void
  uid:string; account:string; initials:string; signOut:()=>void; signingOut:boolean; error:string
}
import {NavGlyph} from './NavGlyph'

import {Backlog} from './Backlog'
import {SprintBoard} from './SprintBoard'
import {newIssue} from './creation'
import {IssuePanel} from './IssuePanel'
import {saveIssue} from './boardRules'
function Avatar({name}:{name:string}) {
  return <span className="ws-avatar" style={{color:people[name.charCodeAt(0)%5]}}>{name}</span>
}
import {Drawer,ResultArrow} from './Drawer'
import {ProjectMembers,MemberDetails,ProjectSettings} from './ProjectAccess'
import {memberDirectory,isDemoProject,readSidebarPreference,saveSidebarPreference,roleLabel} from './memberRules'
import {isEditableTarget,wrappedFocusIndex} from './interactionRules'
import './workspacePolish.css'
import './workspaceVisual.css'
import {inspectorEligible,inspectorPosition,inspectorViewport} from './inspectorRules'
import './inspector.css'
export function Workspace({projectArrival=false,rememberSearch,readSearchHistory,navigationGuard,backlogFocusRef,project:p,projects,page,scope:linkedScope,issues,update,updateProjects,updateWorkspace,uid,account,initials,signOut,signingOut,error}:Props){
  const [small,collapse]=useState(()=>readSidebarPreference(browserStorage('localStorage')))
  const [memberLabel,setMemberLabel]=useState<string|null>(null)
  const [memberReturnIssue,setMemberReturnIssue]=useState<string|null>(null)
  const [mobile,showNav]=useState(false)
  const [global,searchGlobal]=useState('')
  const [panel,setPanel]=useState('')
  const [palette,setPalette]=useState<SearchRef[]|null>(null)
  const [sprintDetail,setSprintDetail]=useState<string|null>(null)
  const [sprintEdit,setSprintEdit]=useState<SprintEditIntent|null>(null)
  const [startPreview,setStartPreview]=useState<StartPreview|null>(null)
  const [completionPreview,setCompletionPreview]=useState<CompletionPreview|null>(null)
  const [returnAction,setReturnAction]=useState<"edit"|"start"|"complete">("edit")
  const [sprintNotice,setSprintNotice]=useState('')
  const [returnIssue,setReturnIssue]=useState<string|null>(null)
  const [pinMode,setPinMode]=useState(false)
  const [wideViewport,setWideViewport]=useState(()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia(inspectorViewport).matches)
  const [editorVersion,bumpEditor]=useState(0)
  useEffect(()=>{
    if(typeof window.matchMedia!=='function')return
    const media=window.matchMedia(inspectorViewport)
    const resize=()=>setWideViewport(media.matches)
    media.addEventListener('change',resize)
    return ()=>media.removeEventListener('change',resize)
  },[])
  const [draft,setDraft]=useState<Issue|null>(null)
  const [baseline,setBaseline]=useState<Issue|null>(null)
  function edit(issue:Issue|null){
    if(issue&&!projects.some(p=>p.key===issue.project&&hasProjectAccess(p)))return
    const source=issue?issues.find(i=>i.id===issue.id&&i.project===issue.project)??null:null
    if(source)rememberSearch({kind:'issue',project:source.project,id:source.id})
    if(!source)setPinMode(false)
    setBaseline(source)
    notice(null);report('');setDraft(source??issue)
  }
  function changeDraft(issue:Issue){report('');notice(null);setDraft(issue)}
  const [trail,track]=useState<string[]>([])
  const [savedKey,notice]=useState<{project:string;id:string}|null>(null)
  const recent=savedKey&&projects.some(p=>p.key===savedKey.project&&hasProjectAccess(p))?issues.find(i=>i.id===savedKey.id&&i.project===savedKey.project):undefined
  function visit(next:Issue){
    if(!draft)return
    const index=trail.indexOf(next.id)
    track(index<0?[...trail,draft.id]:trail.slice(0,index))
    edit(next)
  }
  const board=page==='Board', mine=page==='My work'
  const list=board||mine||page==='Issues'||page==='Backlog'
  const view:FilterView=list?page as FilterView:'Issues'
  const scope=useMemo(()=>list?issueScope(view,p,projects,issues,initials):[],[list,view,p,projects,issues,initials])
  const ctx={view,project:p,projects,issues:scope,assignee:initials}
  const key=preferenceKey(uid,p.id,view)
  const [savedView,setSavedView]=useState(()=>{
    const saved=list?loadView(key,ctx,browserStorage('localStorage'),browserStorage('sessionStorage')):defaultView(view)
    return linkedScope?scopedView(saved,ctx,linkedScope):saved
  })
  const preferences=useMemo(()=>normalizeView(savedView,{view,project:p,projects,issues:scope,assignee:initials}),[savedView,view,p,projects,scope,initials])
  const {filters,compact}=preferences
  function changeView(next:ViewPreferences){
    const value=normalizeView(next,ctx)
    setSavedView(value)
    if(!linkedScope)saveView(key,value,browserStorage('localStorage'),browserStorage('sessionStorage'))
  }
  function restoreView(){
    setSavedView(defaultView(view))
    if(!linkedScope)resetView(key,browserStorage('localStorage'),browserStorage('sessionStorage'))
  }
  const [problem,report]=useState('')
  const clearEditor=useCallback(()=>{setDraft(null);setBaseline(null);setPinMode(false);track([]);report('')},[])
  const openOverlay=useCallback((run:()=>void)=>{
    if(navigationGuard.current)navigationGuard.current(()=>{clearEditor();run()})
    else run()
  },[navigationGuard,clearEditor])
  const openSearch=useCallback(()=>openOverlay(()=>{showNav(false);setPalette(readSearchHistory())}),[openOverlay,readSearchHistory])
  const heading=useRef<HTMLHeadingElement>(null)
  const navRef=useRef<HTMLElement>(null)
  const menuRef=useRef<HTMLButtonElement>(null)
  const wasMobile=useRef(false)
  const setSidebar=useCallback((compact:boolean)=>{
    saveSidebarPreference(compact,browserStorage('localStorage'));collapse(compact)
  },[])
  const toggle=useCallback(()=>{
    if(matchMedia('(max-width: 850px)').matches)showNav(v=>!v)
    else setSidebar(!small)
  },[small,setSidebar])
  useEffect(()=>{
    if(!document.activeElement?.closest(".bl-group"))heading.current?.focus()
    const desktop=matchMedia('(min-width: 851px)')
    const dismiss=()=>showNav(false)
    desktop.addEventListener('change',dismiss)
    return ()=>desktop.removeEventListener('change',dismiss)
  },[])
  useLayoutEffect(()=>{
    if(mobile){
      wasMobile.current=true
      navRef.current?.querySelector<HTMLElement>('[data-nav-close]')?.focus({preventScroll:true})
      return
    }
    if(!wasMobile.current)return
    wasMobile.current=false
    const frame=requestAnimationFrame(()=>{
      if(document.querySelector('.ws dialog[open]'))return
      if(menuRef.current?.getClientRects().length)menuRef.current.focus({preventScroll:true})
      else navRef.current?.querySelector<HTMLElement>('[data-nav-close]')?.focus({preventScroll:true})
    })
    return ()=>cancelAnimationFrame(frame)
  },[mobile])
  useEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.defaultPrevented||e.isComposing||document.querySelector('.ws dialog[open]'))return
      if(e.key==='Escape'&&mobile){e.preventDefault();showNav(false);return}
      if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&!e.repeat&&!isEditableTarget(e.target)){
        if(e.key.toLowerCase()==='k'){e.preventDefault();openSearch()}
        if(e.key.toLowerCase()==='b'){e.preventDefault();toggle()}
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[toggle,openSearch,mobile])
  const selectedMember=page==='Members'&&memberLabel!==null?memberDirectory(p,issues)?.find(entry=>entry.label===memberLabel):undefined
  const summaries=useMemo(()=>sprintDetail||board?sprintSummaries(p,issues):[],[p,issues,sprintDetail,board])
  const selectedSprint=sprintDetail?summaries.find(s=>s.id===sprintDetail):null
  const activeSprint=board?summaries.find(s=>s.status==="active"):null
  const startCheck=selectedSprint?.status==="planned"?prepareSprintStart(p,issues,selectedSprint.id):null
  const completionCheck=selectedSprint?.status==="active"?prepareSprintCompletion(p,issues,selectedSprint.id):null
  const all=useMemo(()=>issues.filter(i=>i.project===p.key),[issues,p.key])
  const sprint:Issue[]=useMemo(()=>boardIssues(p,all),[p,all])
  const done=sprint.filter(i=>i.status==='Done').length
  const shown=useMemo(()=>sortIssues(scope.filter(issueMatcher(filters)),preferences.sort),[scope,filters,preferences.sort])
  const write=canWrite(p.role)
  const source=draft && projects.find(pr=>pr.key===draft.project&&hasProjectAccess(pr))
  const isNew=!!draft&&!baseline
  const canPin=!!source&&inspectorEligible(page,wideViewport,isNew)
  const pinned=canPin&&pinMode
  const position=inspectorPosition(shown,draft)
  const activeKey=draft?refKey({kind:'issue',project:draft.project,id:draft.id}):null
  useLayoutEffect(()=>{
    if(pinned)document.querySelector<HTMLElement>('.ws-card[aria-current=true]')?.scrollIntoView({block:'nearest',inline:'nearest'})
  },[pinned,activeKey])
  function focusIssueList(){
    const row=document.querySelector<HTMLElement>('.ws-card[aria-current=true]')
    ;(row??document.querySelector<HTMLElement>('.ws .if-search input')??heading.current)?.focus()
  }
  function requestEdit(issue:Issue){
    const nextKey=refKey({kind:'issue',project:issue.project,id:issue.id})
    if(activeKey===nextKey){document.querySelector<HTMLElement>('[data-inspector-heading]')?.focus({preventScroll:true});return}
    const run=()=>{track([]);edit(issue)}
    if(navigationGuard.current)navigationGuard.current(run);else run()
  }
  function closeEditor(){
    const previous=activeKey,restore=inspectorEligible(page,true,isNew)
    clearEditor()
    if(restore)requestAnimationFrame(()=>{
      const row=Array.from(document.querySelectorAll<HTMLElement>('[data-inspector-key]')).find(el=>el.dataset.inspectorKey===previous)
      ;(row??heading.current)?.focus({preventScroll:true})
    })
  }
  const query=global.trim().toLowerCase()
  const matches=projects.filter(hasProjectAccess).filter(pr=>(pr.name+' '+pr.key).toLowerCase().includes(query))
  const myOpen=useMemo(()=>issueScope('My work',p,projects,issues,initials).filter(i=>i.status!=='Done').length,[p,projects,issues,initials])
  function closePanel(){setPanel('');searchGlobal('')}
  function create(){requestEdit(newIssue(p,issues,page))}
  function card(i:Issue){
    const rowKey=refKey({kind:'issue',project:i.project,id:i.id}),selected=pinned&&activeKey===rowKey
    return <button className="ws-card" key={rowKey} onClick={()=>requestEdit(i)}
      data-inspector-key={rowKey} aria-current={selected?'true':undefined} aria-controls={selected?'pinned-issue-inspector':undefined} data-priority={i.priority}>
      <span className="ws-meta"><span className={'ws-kind ws-'+i.type}><IssueGlyph type={i.type}/>{i.type}</span><span className="ws-key">{i.id}</span>{mine&&<span className="ws-project-key" title={projects.find(pr=>pr.key===i.project)?.name}>{i.project}</span>}</span>
      <strong>{i.title}</strong>
      <span className="ws-row"><IssuePriority value={i.priority}/><span className="ws-priority">{i.status}</span><Avatar name={i.owner}/></span>
    </button>
  }
  return <div className={'ws'+(small?' ws-small':'')+(mobile?' ws-open':'')+(compact?' ws-dense':'')+(pinned?' ws-inspecting':'')} style={tint(p.i)} data-project-arrival={projectArrival&&page==='Overview'?true:undefined}>
    {mobile&&<button className="ws-shade" tabIndex={-1} aria-hidden="true" aria-label="Dismiss navigation" onClick={()=>showNav(false)}/>}
    <aside id="workspace-navigation" ref={navRef} role={mobile?"dialog":undefined} aria-modal={mobile?true:undefined} aria-label="Workspace navigation" onKeyDown={e=>{
      if(!mobile||e.key!=="Tab")return
      const items=Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a[href],button:not(:disabled)")).filter(el=>el.getClientRects().length)
      const next=wrappedFocusIndex(items.indexOf(document.activeElement as HTMLElement),items.length,e.shiftKey)
      if(next>=0){e.preventDefault();items[next].focus()}
    }}>
      <div className="ws-brand"><img src={logo} alt=""/><b>SafeHouse</b><button data-nav-close aria-label={mobile?"Close navigation":"Toggle sidebar"} aria-expanded={mobile||!small} title={mobile?"Close navigation":"Toggle sidebar (Ctrl B)"} onClick={toggle}><PanelLeft/></button></div>
      <button className="ws-switch" aria-label="Switch project" onClick={()=>openOverlay(()=>{showNav(false);setPanel('Switch project')})}><b>{p.key}</b><span>{p.name}<small>{isDemoProject(p)?p.team.length+' demo members':'Roster unavailable'}</small></span><ChevronsUpDown/></button>
      <nav aria-label="Workspace">{pages.map((name,j)=>{
        return <div key={name}>{(j===1||j===6)&&<small>{j===1?'Workspace':'Project tools'}</small>}
          <a href={destination(p,name)} title={name} aria-label={name} aria-current={page===name?'page':undefined} onClick={()=>showNav(false)}><NavGlyph name={name}/><span>{name}</span>{name==='My work'&&<small className="ws-count">{myOpen}</small>}</a></div>
      })}</nav>
      <a href="#/" aria-label="All projects" title="All projects"><ArrowLeft/><span>All projects</span></a>
    </aside>
    <section className="ws-view" inert={mobile}>
      <div className="ws-top">
        <button className="ws-menu" ref={menuRef} aria-label="Open navigation" aria-expanded={mobile} aria-controls="workspace-navigation" onClick={toggle}><Menu/></button>
        <button className="ws-name" onClick={()=>openOverlay(()=>setPanel('Switch project'))}>{p.name}</button><span aria-hidden="true">/</span><span className="ws-crumb">{page}</span>
        <button className="ws-find" aria-label="Search all projects" onClick={()=>openSearch()}><Search/><span>Search all projects</span><kbd>Ctrl K</kbd></button>
        <button aria-label="Account menu" onClick={()=>openOverlay(()=>setPanel('Account'))}><Avatar name={initials}/></button>
      </div>
      <div className="ws-body">
        <div className={'ws-banner'+(page==='Overview'?' ws-overview-banner':' ws-compact-banner')}>
          {page==='Overview'&&<Weave i={p.i}/>}
          <div><h1 tabIndex={-1} ref={heading}>{page==='Overview'?p.name:board&&p.sprint?p.sprint:page}
            {board&&p.sprint&&<em>Active</em>}</h1>
            <div className="ws-sub">{page==='Overview'?<><span>{p.key}</span><span>·</span><span>{p.role}</span></>:board&&p.sprint?<><CalendarDays/> {activeSprint?sprintDate(activeSprint):'Dates not set'}<progress aria-label="Sprint progress" value={done} max={sprint.length||1}/>{done} of {sprint.length} done</>:mine?(filters.project==='All projects'?'Across accessible projects':'Assigned to you in '+(projects.find(pr=>pr.key===filters.project)?.name??filters.project)):roleLabel(p.role)}</div>
            {board&&p.sprintGoal&&<p className="sb-goal">{p.sprintGoal}</p>}
            {!mine&&!write&&<span className="sb-goal">View only · Editing requires Member or Admin access</span>}
            {page==='Overview'&&p.description&&<p className="ws-overview-description">{p.description}</p>}
          </div>
          {(list||page==='Overview')&&(!board||p.sprint)&&write&&!mine&&<button className="ws-primary" onClick={create}><Plus/>Create issue</button>}
        </div>
        {linkedScope&&<div className="ws-linked-view"><span>Temporary view · Changes here won't replace your saved view.</span><a href={destination(p,page)}>Return to saved view <ArrowLeft/></a></div>}
        {page==='Backlog'&&<Backlog focusTargetRef={backlogFocusRef} project={p} issues={issues} update={update} edit={edit} create={create} preferences={preferences} changeView={changeView} resetView={restoreView}/>}
        {list&&page!=='Backlog'&&(!board||p.sprint)&&<>
          <IssueFilterBar view={page as FilterView} project={p} projects={projects} issues={scope} assignee={initials}
            value={filters} change={next=>changeView({...preferences,filters:next})} matched={shown.length} total={scope.length}
            extras={<ViewControls view={view} value={preferences} change={changeView} reset={restoreView}/>}/>
          {!board&&<div className="ws-list">{shown.map(card)}{!shown.length&&<div className="if-empty"><p role="status">{scope.length?'No issues match these filters.':'No issues to show.'}</p>{scope.length>0&&<button type="button" onClick={()=>changeView({...preferences,filters:defaultView(view).filters})}>Clear filters</button>}</div>}</div>}
        </>}
        {board&&<SprintBoard project={p} issues={issues} shown={shown} total={sprint.length} update={update} edit={edit} create={create} clearFilters={()=>changeView({...preferences,filters:defaultView(view).filters})}/>}
        {page==='Overview'&&<Overview project={p} issues={issues} assignee={initials} openIssue={edit}/>}
        {page==='Sprints'&&<SprintManagement project={p} issues={issues} open={id=>{setReturnAction("edit");setSprintNotice("");setReturnIssue(null);setSprintDetail(id)}} create={updateProjects?()=>{if(canManageSprints(p)){setSprintNotice("");setSprintEdit({kind:"create",id:crypto.randomUUID()})}}:undefined}/>}
        {page==='Members'&&<ProjectMembers project={p} issues={issues} open={label=>{setMemberReturnIssue(null);setMemberLabel(label)}}/>}
        {page==='Settings'&&<ProjectSettings project={p} compact={small} setCompact={setSidebar}/>}
      </div>
      <div className="ws-foot">Demo workspace · Issue changes reset on reload or sign-out</div>
    </section>
    {selectedMember&&!draft&&<MemberDetails project={p} entry={selectedMember} returnIssueId={memberReturnIssue} close={()=>{
      setMemberLabel(null);setMemberReturnIssue(null);requestAnimationFrame(()=>Array.from(document.querySelectorAll<HTMLButtonElement>('[data-member-label]')).find(el=>el.dataset.memberLabel===selectedMember.label)?.focus({preventScroll:true}))
    }} openIssue={issue=>{setMemberReturnIssue(issue.id);edit(issue)}}/>}
    {palette&&<SearchPalette projects={projects} issues={issues} current={p.key} history={palette}
      close={()=>setPalette(null)} select={hit=>{
        setPalette(null)
        if(hit.issue)requestEdit(hit.issue)
        else {
          rememberSearch(hit.ref)
          showNav(false)
          location.hash=destination(hit.project,'Overview')
        }
      }}/>}
    {panel&&<Drawer title={panel} close={closePanel}>{()=>panel==='Account'?
      <div className="drawer-body">
        <div className="identity"><Avatar name={initials}/><strong>{account}</strong></div>
        <div className="drawer-caption">Current project</div>
        <button className="result" onClick={()=>setPanel('Switch project')}><b>{p.key}</b><span>{p.name}<small>{roleLabel(p.role)}</small></span><ChevronsUpDown/></button>
        <button className="exit" disabled={signingOut} onClick={signOut}><LogOut/>{signingOut?'Signing out…':'Sign out'}</button>
        {error&&<span role="alert">{error}</span>}
      </div>:<>
        <div className="drawer-body">
          <div className="drawer-search"><Search/><input autoFocus placeholder='Find a project' aria-label="Find a project" value={global} onChange={e=>searchGlobal(e.target.value)}/></div>
          {matches.length>0&&<div className="drawer-caption">Projects</div>}
          {matches.map(pr=><a className="result" key={pr.key} href={destination(pr,'Overview')} aria-current={p.key===pr.key?'true':undefined} style={tint(pr.i)} onClick={()=>{showNav(false);closePanel()}}>
            <b>{pr.key}</b><span>{pr.name}<small>{p.key===pr.key?'Current project · ':''}{pr.sprint||'No active sprint'} · {pr.role}</small></span>{p.key===pr.key?<Check/>:<ResultArrow/>}
          </a>)}
          {!matches.length&&<p role="status">No matches. Try a different name or key.</p>}
        </div>
        <div className="drawer-actions"><a href="#/"><ArrowLeft/>All projects</a></div>
      </>}</Drawer>}
    {recent&&!draft&&<div className="ip-toast" role="status">{recent.id} saved
      <button onClick={()=>{notice(null);edit(recent)}}>Open issue</button>
      <button aria-label="Dismiss message" onClick={()=>notice(null)}><X/></button>
    </div>}
    {selectedSprint&&!draft&&!sprintEdit&&!startPreview&&!completionPreview&&<SprintDetails project={p} sprint={selectedSprint} returnIssue={returnIssue} notice={sprintNotice} returnAction={returnAction} completeProblem={completionCheck?.error} completeSprint={updateWorkspace&&selectedSprint.status==="active"?()=>{if(completionCheck?.preview){setSprintNotice("");setReturnIssue(null);setReturnAction("complete");setCompletionPreview(completionCheck.preview)}}:undefined} startProblem={startCheck?.error} startSprint={updateProjects&&selectedSprint.status==="planned"?()=>{if(startCheck?.preview){setSprintNotice("");setReturnIssue(null);setReturnAction("start");setStartPreview(startCheck.preview)}}:undefined} editSprint={updateProjects&&selectedSprint.status==="planned"?()=>{const original=p.plannedSprints?.find(s=>s.id===selectedSprint.id);if(original&&canManageSprints(p)){setSprintNotice("");setReturnIssue(null);setReturnAction("edit");setSprintEdit({kind:"edit",original:{...original}})}}:undefined} close={()=>{setSprintDetail(null);setReturnIssue(null);requestAnimationFrame(()=>{const trigger=Array.from(document.querySelectorAll<HTMLButtonElement>("[data-sprint-open]")).find(el=>el.dataset.sprintOpen===selectedSprint.id);const group=trigger?.closest("details");if(group)group.open=true;trigger?.focus({preventScroll:true})})}} openIssue={i=>{setReturnIssue(i.id);edit(i)}} openBacklog={id=>{if(backlogFocusRef)backlogFocusRef.current={project:p.key,sprint:id};location.hash=destination(p,'Backlog')}}/>}
    {completionPreview&&updateWorkspace&&<SprintComplete preview={completionPreview} close={()=>setCompletionPreview(null)} complete={target=>{
      const result=completeSprint(projects,issues,p.id,completionPreview,target)
      if(result.error)return result.error
      updateWorkspace(result.data);setSprintDetail(completionPreview.sprint.id);setSprintNotice("Sprint completed.");setCompletionPreview(null);return null
    }}/>}
    {startPreview&&updateProjects&&<SprintStart preview={startPreview} close={()=>setStartPreview(null)} start={()=>{
      const result=startSprint(projects,issues,p.id,startPreview)
      if(result.error)return result.error
      updateProjects(result.projects);setSprintDetail(startPreview.sprint.id);setSprintNotice("Sprint started.");setStartPreview(null);return null
    }}/>}
    {sprintEdit&&updateProjects&&<SprintEditor project={p} intent={sprintEdit} navigationGuardRef={navigationGuard} close={()=>{setSprintEdit(null);if(sprintEdit.kind==="create")requestAnimationFrame(()=>document.querySelector<HTMLElement>("[data-sprint-create]")?.focus())}} save={fields=>{
      const result=saveSprintMetadata(projects,p.id,fields,sprintEdit)
      if(result.error!==null)return result.error
      updateProjects(result.projects);setSprintDetail(result.id);setReturnIssue(null);setSprintNotice(sprintEdit.kind==="create"?"Sprint created.":"Sprint updated.");setSprintEdit(null);return null
    }}/>}
    {draft&&source&&<IssuePanel pinned={pinned} pinAction={canPin?()=>setPinMode(v=>!v):undefined} inspectorNavigation={pinned?<div className="inspector-context">
      <div className="inspector-position" role="status">{position.index>=0?'Issue '+(position.index+1)+' of '+shown.length:'Outside the current view'}</div>
      <button type="button" aria-label="Focus issue list" title="Focus issue list" onClick={focusIssueList}><List/></button>
      <button type="button" aria-label="Previous issue" title="Previous issue" disabled={!position.previous} onClick={()=>position.previous&&requestEdit(position.previous)}><ChevronLeft/></button>
      <button type="button" aria-label="Next issue" title="Next issue" disabled={!position.next} onClick={()=>position.next&&requestEdit(position.next)}><ChevronRight/></button>
      {recent&&recent.project===draft.project&&recent.id===draft.id&&<span className="inspector-saved" role="status"><Check/>Saved</span>}
    </div>:undefined} navigationGuard={navigationGuard} previous={issues.find(i=>i.id===trail.at(-1)&&i.project===draft.project)} visit={visit} key={refKey({kind:'issue',project:draft.project,id:draft.id})+':'+editorVersion} issues={issues} draft={draft} project={source} isNew={isNew} problem={problem} change={changeDraft} close={closeEditor} save={(saved,newParent)=>{
      // Commit both rows to the demo state only after both writes validate.
      const parentResult=newParent?saveIssue(source,issues,newParent,false,{kind:'create'}):null
      if(parentResult?.error){report(parentResult.error);return false}
      const result=saveIssue(source,parentResult?.items??issues,saved,false,baseline?{kind:'edit',original:baseline}:{kind:'create'})
      if(result.error){report(result.error);return false}
      update(result.items)
      rememberSearch({kind:'issue',project:saved.project,id:saved.id})
      notice({project:saved.project,id:saved.id})
      if(pinned){
        const updated=result.items.find(i=>i.project===saved.project&&i.id===saved.id)!
        setDraft(updated);setBaseline(updated);bumpEditor(v=>v+1)
      }
      return true
    }}/>}
  </div>
}
