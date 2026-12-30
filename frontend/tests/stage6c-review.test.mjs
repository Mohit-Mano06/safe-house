import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {newIssue,creationError,describe,switchType,parentsFor} from '../src/features/workspace/creation.ts'
import {saveIssue} from '../src/features/workspace/boardRules.ts'
import {filterRows,defaults,orderKey,reorder,scopeChange,scheduleKey,sprintOptions} from '../src/features/workspace/backlogRules.ts'
import {changed,editorError,relations} from '../src/features/workspace/issueDetails.ts'
import {issueSubmitKey} from '../src/features/workspace/keyboard.ts'
import {boardIssues,overviewSummary,nextId} from '../src/features/workspace/model.mjs'
import {searchWorkspace,rememberSearch} from '../src/features/workspace/searchRules.ts'
import {defaultFilters,issueScope,matchIssue} from '../src/features/workspace/filterRules.ts'
import {defaultView,loadView,saveView,preferenceKey,sortIssues} from '../src/features/workspace/viewPreferences.ts'

const {projects,issues}=await demoWorkspace()
const [sh,orb,relay,tide]=projects
const find=(rows,id)=>rows.find(i=>i.id===id)
const scope=(rows,view,project=sh)=>issueScope(view,project,projects,rows,'AK')
const memory=()=>{const map=new Map();return {getItem:key=>map.get(key)??null,setItem:(key,value)=>map.set(key,value),removeItem:key=>map.delete(key)}}
function accepted(p,rows,draft,board=false,intent){
  const result=saveIssue(p,rows,draft,board,intent)
  assert.equal(result.error,'')
  return result.items
}
function rejected(p,rows,draft,pattern,board=false,intent){
  const result=saveIssue(p,rows,draft,board,intent)
  assert.match(result.error,pattern)
  assert.equal(result.items,rows)
}

test('full demo workflow: create all five issue types, rank, plan, schedule, search, edit and complete hierarchy',()=>{
  let rows=[...issues]
  const original=structuredClone(issues)
  const counts=()=>overviewSummary(sh,rows,'AK')
  function create(type,title,parent=null,storyPoints=null,answers={}){
    let draft=newIssue(sh,rows,'Backlog')
    draft={...switchType(draft,type),title,parentId:parent?.id??null,sprintId:type==='Quest'?parent.sprintId:null,storyPoints,owner:'AK'}
    assert.equal(creationError(sh,rows,draft,answers),'')
    rows=accepted(sh,rows,{...draft,notes:describe(draft,answers)},false,{kind:'create'})
    return find(rows,draft.id)
  }
  const chapter=create('Chapter','Release 1 milestone')
  const mission=create('Mission','Improve sprint planning',chapter,3,{'Acceptance criteria':'All work can be scheduled safely'})
  const challenge=create('Challenge','Build rank confirmation',mission,2)
  const quest=create('Quest','Confirm rank changes',challenge,0)
  const spike=create('Spike','Explore integration approach',null,null,{Question:'How to preserve rank?', 'Expected output':'Integration notes'})
  assert.equal(new Set([chapter,mission,challenge,quest,spike].map(i=>i.id)).size,5)
  assert.equal(counts().backlog,10)
  assert.equal(counts().total,9)
  assert.equal(relations(rows,quest).parent.id,challenge.id)
  assert.equal(relations(rows,chapter).children[0].id,mission.id)
  assert.ok(parentsFor(sh,rows,'Quest').some(i=>i.id===challenge.id))
  assert.equal(searchWorkspace(projects,rows,'scheduled safely',[],'SH').results[0].issue.id,mission.id)
  const rank=orderKey(sh,rows)
  sortIssues(scope(rows,'Backlog'),'Priority')
  assert.equal(orderKey(sh,rows),rank)
  rows=reorder(sh,rows,challenge.id,'SH-123',rank)
  const ordered=filterRows(scope(rows,'Backlog'),defaults).map(i=>i.id)
  assert.ok(ordered.indexOf(challenge.id)<ordered.indexOf('SH-123'))
  assert.throws(()=>scopeChange(sh,rows,chapter.id,sh.activeSprintId),/Chapters/)
  assert.throws(()=>scopeChange(sh,rows,quest.id,sh.activeSprintId),/parent/)
  rows=scopeChange(sh,rows,challenge.id,'SH-04',scheduleKey(sh,rows,challenge.id)).items
  assert.equal(find(rows,quest.id).sprintId,'SH-04')
  assert.equal(counts().total,9)
  rows=scopeChange(sh,rows,challenge.id,null,scheduleKey(sh,rows,challenge.id)).items
  assert.equal(find(rows,quest.id).sprintId,null)
  rows=scopeChange(sh,rows,mission.id,sh.activeSprintId).items
  rows=scopeChange(sh,rows,challenge.id,sh.activeSprintId).items
  assert.equal(counts().total,12)
  assert.equal(counts().backlog,7)
  assert.equal(find(rows,quest.id).storyPoints,0)
  const device=memory(),tab=memory(),key=preferenceKey('review',sh.id,'Board')
  const pref={...defaultView('Board'),filters:{...defaultFilters('Board'),search:'missing',owner:'AK'},sort:'Priority',compact:true}
  saveView(key,pref,device,tab)
  const ctx={view:'Board',project:sh,projects,issues:scope(rows,'Board'),assignee:'AK'}
  assert.equal(ctx.issues.filter(i=>matchIssue(i,pref.filters)).length,0)
  const hit=searchWorkspace(projects,rows,quest.id,[],'SH').results[0]
  const initial=hit.issue
  const edit={...initial,title:'Confirm ordered work',notes:'Searchable checklist',priority:'High'}
  assert.ok(changed(initial,edit,{}))
  rows=accepted(sh,rows,edit,false,{kind:'edit',original:initial})
  assert.deepEqual(loadView(key,ctx,device,tab),pref)
  assert.equal(searchWorkspace(projects,rows,'searchable checklist',rememberSearch([],hit.ref),'SH').results[0].issue.id,quest.id)
  const move=(id,status)=>{rows=accepted(sh,rows,{...find(rows,id),status},true)}
  rejected(sh,rows,{...find(rows,challenge.id),status:'Done'},/child/,true)
  move(quest.id,'In Progress');move(quest.id,'Done');move(challenge.id,'Done');move(mission.id,'Done')
  rows=accepted(sh,rows,{...find(rows,chapter.id),status:'Done'})
  assert.deepEqual(counts().counts,[3,3,6])
  assert.equal(relations(rows,challenge).done,1)
  rejected(sh,rows,{...find(rows,quest.id),status:'To Do'},/Reopen/,true)
  // Reopen top-down and allow a child to move again.
  rows=accepted(sh,rows,{...find(rows,chapter.id),status:'In Progress'})
  move(mission.id,'In Progress');move(challenge.id,'In Progress');move(quest.id,'To Do')
  assert.deepEqual(counts().counts,[4,5,3])
  assert.deepEqual(issues,original)
  assert.deepEqual(rows.filter(i=>i.project==='ORB'),issues.filter(i=>i.project==='ORB'))
})

test('all entry paths reject invalid fields, hierarchy, initial status, scope and stale edits without changing cache',()=>{
  const current=find(issues,'SH-134'),fresh={...newIssue(sh,issues,'Board'),title:'New challenge'}
  const invalid=[{title:'   '},{title:'x'.repeat(256)},{priority:'Urgent'},{owner:'Outside'},{storyPoints:-1},{storyPoints:NaN},{storyPoints:1.5},{type:'unknown'},{notes:null}]
  for(const patch of invalid){
    assert.ok(saveIssue(sh,issues,{...current,...patch}).error)
    assert.equal(saveIssue(sh,issues,{...fresh,...patch}).items,issues)
    assert.ok(creationError(sh,issues,{...fresh,...patch},{}))
  }
  rejected(sh,issues,{...fresh,status:'In Progress'},/To Do/)
  rejected(sh,issues,{...fresh,type:'Chapter',sprintId:null,storyPoints:0},/Chapters/)
  rejected(sh,issues,{...fresh,parentId:'SH-131'},/parent/)
  rejected(sh,issues,{...fresh,parentId:'ORB-1'},/parent/)
  rejected(sh,issues,{...fresh,type:'Quest',parentId:'SH-131',sprintId:null},/parent Challenge/)
  rejected(sh,issues,{...fresh,sprintId:'ORB-08'},/sprint/)
  rejected(sh,issues,current,/already in use/,false,{kind:'create'})
  const latest=accepted(sh,issues,{...current,title:'Edited elsewhere'})
  rejected(sh,latest,{...current,notes:'Stale draft'},/changed since/,false,{kind:'edit',original:current})
  rejected(sh,latest,{...current,status:'Done'},/changed/,true)
  const moved=accepted(sh,issues,{...current,status:'In Progress'},true)
  rejected(sh,moved,{...current,status:'Done'},/changed since/,true,{kind:'edit',original:current})
  rejected(sh,issues.filter(i=>i.id!==current.id),{...current,notes:'Removed'},/changed since/,false,{kind:'edit',original:current})
  for(const role of ['Viewer',null,'Unknown']){
    rejected({...sh,role},issues,fresh,/read only/,false,{kind:'create'})
    rejected({...sh,role},issues,{...current,status:'Done'},/read only/,true)
  }
  assert.equal(accepted(orb,issues,{...newIssue(orb,issues,'Backlog'),title:'Member-created'},false,{kind:'create'})[0].project,orb.key)
  rejected(tide,issues,{...find(issues,'TDE-1'),priority:'Low'},/read only/)
})

test('stale family confirmation, corrupt descendants, and optional sprint values cannot corrupt workflow',()=>{
  const token=scheduleKey(sh,issues,'SH-123')
  const child=find(issues,'SH-122')
  const changedRows=accepted(sh,issues,{...child,status:'In Progress'})
  assert.throws(()=>scopeChange(sh,changedRows,'SH-123',sh.activeSprintId,token),/family changed/)
  const added=accepted(sh,issues,{...newIssue(sh,issues,'Backlog',find(issues,'SH-123')),title:'New child'})
  assert.throws(()=>scopeChange(sh,added,'SH-123',sh.activeSprintId,token),/family changed/)
  const corrupted=[{...find(issues,'SH-134'),id:'SH-200',type:'Chapter',sprintId:null,storyPoints:null},
    {...find(issues,'SH-134'),id:'SH-201',parentId:'SH-200',status:'Done'},
    {...find(issues,'SH-131'),id:'SH-202',parentId:'SH-201',status:'To Do'}]
  assert.match(editorError({...corrupted[0],status:'Done'},corrupted),/SH-202/)
  rejected(sh,corrupted,{...corrupted[0],status:'Done'},/child/)
  const missingSprint={...find(issues,'SH-119'),sprintId:undefined}
  const optional=issues.map(i=>i.id===missingSprint.id?missingSprint:i)
  assert.ok(scope(optional,'Backlog').includes(missingSprint))
  assert.equal(overviewSummary(sh,optional,'AK').backlog,overviewSummary(sh,issues,'AK').backlog)
  assert.equal(find(scopeChange(sh,optional,missingSprint.id,'SH-04').items,missingSprint.id).sprintId,'SH-04')
  assert.equal(newIssue({...relay,activeSprintId:'stale'},issues,'Board').sprintId,null)
  assert.ok(!sprintOptions({...relay,activeSprintId:'stale'}).some(s=>s.id==='stale'))
  assert.equal(nextId([...issues,{...missingSprint,id:'invalid-uuid'}],'SH'),'SH-135')
})

test('title and document shortcut choose one submit path, not two; native composition is ignored',()=>{
  const key={key:'Enter',ctrlKey:false,metaKey:false,repeat:false,isComposing:false,defaultPrevented:false}
  for(const [event,title,form] of [[key,true,false],[{...key,ctrlKey:true},false,true],[{...key,metaKey:true},false,true],[{...key,isComposing:true},false,false],[{...key,defaultPrevented:true},false,false],[{...key,key:'Escape'},false,false]]){
    assert.equal(issueSubmitKey(event,'title'),title)
    assert.equal(issueSubmitKey(event,'form'),form)
  }
})

test('actual rendered board, overview, backlog, issue panel and search agree after scheduling and completion',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {SprintBoard}=await server.ssrLoadModule('/src/features/workspace/SprintBoard.tsx')
    const {Backlog}=await server.ssrLoadModule('/src/features/workspace/Backlog.tsx')
    const {Overview}=await server.ssrLoadModule('/src/features/workspace/Overview.tsx')
    const {IssuePanel}=await server.ssrLoadModule('/src/features/workspace/IssuePanel.tsx')
    const {SearchPalette}=await server.ssrLoadModule('/src/features/workspace/SearchPalette.tsx')
    const render=(Component,props)=>renderToStaticMarkup(createElement(Component,props))
    let rows=scopeChange(sh,issues,'SH-123',sh.activeSprintId).items
    const board=()=>render(SprintBoard,{project:sh,issues:rows,shown:boardIssues(sh,rows),total:boardIssues(sh,rows).length})
    const overview=()=>render(Overview,{project:sh,issues:rows,assignee:'AK'})
    const backlog=()=>render(Backlog,{project:sh,issues:rows,preferences:defaultView('Backlog')})
    const panel=id=>render(IssuePanel,{project:sh,issues:rows,draft:find(rows,id),isNew:false,problem:''})
    assert.match(board(),/data-ticket="SH-123"/)
    assert.match(board(),/data-ticket="SH-122"/)
    assert.match(overview(),/4 of 12 sprint issues done/)
    assert.doesNotMatch(backlog(),/Reorder SH-123/)
    assert.match(panel('SH-123'),/1 of 2 complete/)
    assert.match(panel('SH-123'),/Sprint 03/)
    rows=accepted(sh,rows,{...find(rows,'SH-122'),status:'Done'},true)
    assert.match(panel('SH-123'),/2 of 2 complete/)
    rows=accepted(sh,rows,{...find(rows,'SH-123'),status:'Done'},true)
    assert.match(overview(),/6 of 12 sprint issues done/)
    assert.doesNotMatch(panel('SH-123'),/Add Quest/)
    const search=render(SearchPalette,{projects,issues:rows,current:'SH',history:[{kind:'issue',project:'SH',id:'SH-123'}]})
    assert.match(search,/Keep filters when switching views/)
    assert.match(search,/class="sp-status">Done/)
    rows=accepted(sh,rows,{...find(rows,'SH-123'),status:'In Progress'},true)
    rows=scopeChange(sh,rows,'SH-123',null).items
    assert.doesNotMatch(board(),/data-ticket="SH-123"/)
    assert.match(backlog(),/Reorder SH-123/)
    assert.match(overview(),/3 of 9 sprint issues done/)
    assert.match(panel('SH-123'),/Backlog/)
  }finally{await server.close()}
})
