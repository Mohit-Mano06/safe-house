import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {searchWorkspace,rememberSearch} from '../src/features/workspace/searchRules.ts'
import {defaultFilters,issueScope,matchIssue,filterOptions,sprintKey,clearFilter} from '../src/features/workspace/filterRules.ts'
import {defaultView,loadView,normalizeView,preferenceKey,saveView,resetView,sortIssues,sortOptions} from '../src/features/workspace/viewPreferences.ts'
import {saveIssue} from '../src/features/workspace/boardRules.ts'
import {orderKey,reorder,filterRows,scopeChange} from '../src/features/workspace/backlogRules.ts'
import {readLocation,destination,boardIssues} from '../src/features/workspace/model.mjs'
import {listProjects} from '../src/features/projects/filter.mjs'

const {projects,issues}=await demoWorkspace()
const [sh,orb,,tide]=projects
const preferences=(view,project=sh,rows=issues,allowed=projects)=>({view,project,projects:allowed,issues:issueScope(view,project,allowed,rows,'AK'),assignee:'AK'})
const memory=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)}}
const find=(rows,id)=>rows.find(i=>i.id===id)

test('global search opens filtered-out issues without changing saved view; edited text is searchable',()=>{
  const device=memory(),tab=memory(),ctx=preferences('Board'),key=preferenceKey('one',sh.id,'Board')
  const view={...defaultView('Board'),filters:{...defaultFilters('Board'),search:'no matching cards',priority:'High'},sort:'Priority',compact:true}
  saveView(key,view,device,tab)
  assert.equal(ctx.issues.filter(i=>matchIssue(i,view.filters)).length,0)
  const hit=searchWorkspace(projects,issues,'ＳＨ-１３０',[],'SH').results[0]
  assert.equal(hit.issue.id,'SH-130')
  const saved=saveIssue(hit.project,issues,{...hit.issue,notes:'Café review'})
  assert.equal(saved.error,'')
  assert.equal(searchWorkspace(projects,saved.items,'cafe\u0301 review',[],'SH').results[0].issue.id,hit.issue.id)
  assert.ok(matchIssue(find(saved.items,hit.issue.id),{...defaultFilters('Issues'),search:'ＣＡＦＥ\u0301'}))
  const history=rememberSearch([],hit.ref)
  assert.equal(searchWorkspace(projects,saved.items,'',history,'SH').recent[0].issue.notes,'Café review')
  assert.deepEqual(loadView(key,preferences('Board',sh,saved.items),device,tab),view)
  assert.equal(boardIssues(sh,saved.items).length,boardIssues(sh,issues).length)
})

test('My work project change invalidates incompatible sprint, but clear project keeps a valid sprint',()=>{
  const ctx=preferences('My work'),value=defaultView('My work')
  const shSprint=sprintKey('SH',sh.activeSprintId)
  const selected=normalizeView({...value,filters:{...value.filters,project:'SH',sprint:shSprint}},ctx)
  assert.equal(selected.filters.sprint,shSprint)
  const choices=filterOptions(ctx.view,sh,projects,ctx.issues,'AK','SH')
  assert.ok(choices.sprint.includes(shSprint))
  assert.ok(!choices.sprint.includes(sprintKey('ORB',orb.activeSprintId)))
  const next=normalizeView({...selected,filters:{...selected.filters,project:'ORB'}},ctx)
  assert.equal(next.filters.sprint,'Any sprint')
  assert.ok(ctx.issues.filter(i=>matchIssue(i,next.filters)).every(i=>i.project==='ORB'&&i.owner==='AK'))
  const clear=normalizeView({...selected,filters:clearFilter('My work',selected.filters,'project')},ctx)
  assert.equal(clear.filters.sprint,shSprint)
  assert.equal(clear.filters.project,'All projects')
})

test('revoked project is excluded from picker, route, search, recent history and My work',()=>{
  const allowed=projects.map(p=>p.key==='SH'?{...p,role:null}:p)
  assert.ok(!listProjects(allowed,'','recent').some(p=>p.key==='SH'))
  assert.equal(readLocation(allowed,destination(sh,'Board')),null)
  const result=searchWorkspace(allowed,issues,'', [{kind:'issue',project:'SH',id:'SH-130'}],'ORB')
  assert.ok(![...result.recent,...result.results].some(h=>h.project.key==='SH'))
  assert.equal(searchWorkspace(allowed,issues,'SH-130',[],'ORB').total,0)
  const ctx=preferences('My work',orb,issues,allowed)
  assert.ok(ctx.issues.every(i=>i.project!=='SH'))
  const restored=normalizeView({filters:{project:'SH',sprint:sprintKey('SH',sh.activeSprintId)}},ctx)
  assert.equal(restored.filters.project,'All projects')
  assert.equal(restored.filters.sprint,'Any sprint')
  const viewer=searchWorkspace(allowed,issues,'TDE-1',[],'ORB').results[0]
  assert.equal(viewer.project.role,'Viewer')
  assert.ok(saveIssue(viewer.project,issues,{...viewer.issue,title:'Blocked'}).error)
  assert.equal(find(issues,'TDE-1').title,viewer.issue.title)
})

test('manual rank, scheduled groups and sprint totals survive sorting, reordering, and scheduling',()=>{
  const before=orderKey(sh,issues),base={...defaultFilters('Backlog'),sort:'Manual'}
  const rows=preferences('Backlog').issues
  const manual=filterRows(rows,base).map(i=>i.id)
  for(const sort of sortOptions.Backlog)sortIssues(rows,sort)
  assert.equal(orderKey(sh,issues),before)
  assert.deepEqual(filterRows(rows,base).map(i=>i.id),manual)
  const ranked=reorder(sh,issues,'SH-121','SH-123',before)
  const after=filterRows(preferences('Backlog',sh,ranked).issues,base).map(i=>i.id)
  assert.ok(after.indexOf('SH-121')<after.indexOf('SH-123'))
  const moved=scopeChange(sh,ranked,'SH-123',sh.activeSprintId).items
  assert.equal(boardIssues(sh,moved).length,12)
  assert.equal(boardIssues(sh,moved).filter(i=>i.status==='Done').length,4)
  assert.ok(!preferences('Backlog',sh,moved).issues.some(i=>['SH-123','SH-122','SH-116'].includes(i.id)))
  assert.equal(searchWorkspace(projects,moved,'SH-123',[],'SH').results[0].issue.sprintId,sh.activeSprintId)
  assert.throws(()=>reorder(sh,moved,'SH-121','SH-123',before),/changed/)
})

test('actual workspace server markup restores preferences across routes, reload, account and project scopes',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  const originalWindow=Object.getOwnPropertyDescriptor(globalThis,'window')
  const device=memory(),tab=memory()
  try{
    const {Workspace}=await server.ssrLoadModule('/src/features/workspace/Workspace.tsx')
    Object.defineProperty(globalThis,'window',{configurable:true,value:{localStorage:device,sessionStorage:tab}})
    function render(page,project=sh,uid='one',allowed=projects,items=issues){
      return renderToStaticMarkup(createElement(Workspace,{uid,project,projects:allowed,page,issues:items,account:'Demo',initials:'AK',navigationGuard:{current:null},readSearchHistory:()=>[],rememberSearch:()=>{},update:()=>{},signOut:()=>{},signingOut:false,error:''}))
    }
    const key=preferenceKey('one',sh.id,'Board')
    saveView(key,{filters:{...defaultFilters('Board'),search:'SH-134'},sort:'Priority',compact:true},device,tab)
    const board=render('Board')
    assert.match(board,/class="ws ws-dense"/)
    assert.match(board,/aria-label="Sort, Priority"/)
    assert.match(board,/1 of 9 issues/)
    assert.match(board,/3 of 9 done/)
    assert.match(board,/data-ticket="SH-134"/)
    assert.doesNotMatch(board,/data-ticket="SH-133"/)
    assert.doesNotMatch(render('Issues'),/class="ws ws-dense"/)
    assert.doesNotMatch(render('Board',orb),/class="ws ws-dense"/)
    assert.doesNotMatch(render('Board',sh,'two'),/class="ws ws-dense"/)
    assert.match(render('Board'),/1 of 9 issues/)
    const mineKey=preferenceKey('one',sh.id,'My work')
    saveView(mineKey,{filters:{...defaultFilters('My work'),project:'SH'},sort:'Priority',compact:true},device,tab)
    assert.match(render('My work',orb),/aria-label="Project, SafeHouse"/)
    const hidden=projects.map(p=>p.key==='SH'?{...p,role:null}:p)
    const removed=render('My work',orb,'one',hidden)
    assert.match(removed,/aria-label="Project, All projects"/)
    assert.doesNotMatch(removed,/SH-130|SH-123|SafeHouse<\/strong>/)
    const count=issueScope('My work',orb,hidden,issues,'AK').filter(i=>i.status!=='Done').length
    assert.ok(removed.includes('class="ws-count">'+count+'</small>'))
    resetView(key,device,tab)
    const reset=render('Board')
    assert.match(reset,/9 of 9 issues/)
    assert.match(reset,/aria-label="Sort, Board order"/)
    assert.doesNotMatch(reset,/Reset view|class="ws ws-dense"/)
    assert.match(render('My work',orb),/aria-label="Project, SafeHouse"/)
    const backlogKey=preferenceKey('one',sh.id,'Backlog')
    saveView(backlogKey,{filters:{...defaultFilters('Backlog'),search:'does not exist'},sort:'Priority',compact:true},device,tab)
    const empty=render('Backlog')
    assert.match(empty,/No issues match these filters/)
    assert.match(empty,/Sprint 03/)
    assert.match(empty,/Sprint 04/)
    assert.doesNotMatch(empty,/Reorder SH-/)
    resetView(backlogKey,device,tab)
    assert.match(render('Backlog'),/Reorder SH-123/)
    const viewer=render('Board',tide)
    assert.doesNotMatch(viewer,/Create issue|data-movable="true"/)
    Object.defineProperty(globalThis,'window',{configurable:true,value:{get localStorage(){throw Error('disabled')},get sessionStorage(){throw Error('disabled')}}})
    assert.match(render('Board'),/9 of 9 issues/)
  }finally{
    if(originalWindow)Object.defineProperty(globalThis,'window',originalWindow)
    else delete globalThis.window
    await server.close()
  }
})
