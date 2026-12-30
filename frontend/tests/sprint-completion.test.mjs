import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {prepareSprintCompletion,completeSprint} from '../src/features/workspace/sprintCompletion.ts'
import {prepareSprintStart,startSprint} from '../src/features/workspace/sprintLifecycle.ts'
import {sprintSummaries} from '../src/features/workspace/sprintManagementRules.ts'
import {sprintOptions} from '../src/features/workspace/backlogRules.ts'
import {boardIssues} from '../src/features/workspace/model.mjs'
import {saveIssue} from '../src/features/workspace/boardRules.ts'

const finishedAt=new Date('2026-12-30T12:00:00Z')
test('complete active sprint to backlog, preserve immutable scope and append unfinished work',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[0]
  const {preview,error}=prepareSprintCompletion(p,issues,'SH-03')
  assert.equal(error,null)
  assert.equal(preview.unfinished,6)
  assert.equal(preview.carriedDone,0)
  assert.equal(completeSprint(projects,issues,p.id,preview,undefined).error,'Choose where unfinished work should go.')
  const result=completeSprint(projects,issues,p.id,preview,null,finishedAt)
  assert.equal(result.error,null)
  const next=result.data.projects[0],rows=result.data.issues
  assert.equal(next.sprint,'')
  assert.equal(next.activeSprintId,undefined)
  assert.equal(next.completedSprints[0].completedAt,finishedAt.toISOString())
  assert.equal(next.completedSprints[0].results.length,9)
  assert.ok(Object.isFrozen(next.completedSprints[0].results))
  assert.equal(boardIssues(next,rows).length,0)
  assert.equal(sprintOptions(next).some(s=>s.id==='SH-03'),false)
  assert.equal(result.data.projects[1],projects[1])
  assert.deepEqual(rows.slice(-6).map(i=>i.id),preview.movingIds)
  assert.ok(rows.slice(-6).every(i=>i.sprintId===null))
  assert.equal(rows.filter(i=>i.project==='SH'&&i.sprintId==='SH-03').length,3)
  const history=sprintSummaries(next,rows)[1]
  assert.deepEqual(history.counts,[3,3,3])
  assert.equal(history.results.length,9)
  assert.equal(completeSprint(result.data.projects,rows,p.id,preview,null).error,'This sprint is no longer active.')
})
test('carryover to planned sprint keeps completed Quest with unfinished Challenge without counting effort twice',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[0]
  const mixed=issues.map(i=>i.id==='SH-130'?{...i,status:'Done'}:i)
  const {preview}=prepareSprintCompletion(p,mixed,'SH-03')
  assert.equal(preview.unfinished,5)
  assert.equal(preview.carriedDone,1)
  const result=completeSprint(projects,mixed,p.id,preview,'SH-04')
  assert.equal(result.error,null)
  const next=result.data.projects[0],rows=result.data.issues
  assert.equal(rows.find(i=>i.id==='SH-130').sprintId,'SH-04')
  assert.equal(rows.find(i=>i.id==='SH-130').carriedDone,true)
  assert.equal(rows.find(i=>i.id==='SH-131').sprintId,'SH-04')
  const plan=sprintSummaries(next,rows).find(s=>s.id==='SH-04')
  assert.equal(plan.effortTotal,plan.issues.length-1)
  assert.equal(plan.results,undefined)
  const points=plan.issues.filter(i=>!i.carriedDone).reduce((n,i)=>n+(i.storyPoints??0),0)
  assert.equal(plan.points,points)
  const activation=prepareSprintStart(next,rows,'SH-04')
  assert.equal(activation.error,null)
  const started=startSprint(result.data.projects,rows,p.id,activation.preview)
  assert.equal(started.error,null)
  assert.equal(boardIssues(started.projects[0],rows).length,7)
  assert.deepEqual(sprintSummaries(started.projects[0],rows).find(s=>s.id==='SH-03').counts,[3,2,4])
})
test('stale confirmation, viewer, foreign target and malformed hierarchy reject without changing cache',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[0]
  const {preview}=prepareSprintCompletion(p,issues,'SH-03')
  for(const target of ['RLY-01','SH-03','missing']){
    const result=completeSprint(projects,issues,p.id,preview,target)
    assert.ok(result.error);assert.equal(result.data.projects,projects);assert.equal(result.data.issues,issues)
  }
  const modified=issues.map(i=>i.id==='SH-134'?{...i,title:'Changed'}:i)
  assert.match(completeSprint(projects,modified,p.id,preview,null).error,/changed/)
  const revoked=projects.map(x=>x===p?{...p,role:'Viewer'}:x)
  assert.ok(completeSprint(revoked,issues,p.id,preview,null).error)
  assert.ok(completeSprint(projects,issues,projects[1].id,preview,null).error)
  assert.ok(prepareSprintCompletion(p,issues.map(i=>i.id==='SH-130'?{...i,sprintId:null}:i),'SH-03').error)
  assert.ok(prepareSprintCompletion(p,issues.map(i=>i.id==='SH-131'?{...i,status:'Done'}:i),'SH-03').error)
})
test('empty sprint closure and reopen preserve snapshot; closed Quest requires parent first',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[0]
  const preview=prepareSprintCompletion(p,issues,'SH-03').preview
  const {data}=completeSprint(projects,issues,p.id,preview,null)
  const closed=data.projects[0],snapshot=structuredClone(closed.completedSprints)
  const quest=data.issues.find(i=>i.id==='SH-126'),parent=data.issues.find(i=>i.id==='SH-127')
  assert.match(saveIssue(closed,data.issues,{...quest,status:'To Do'}).error,/parent Challenge/)
  assert.match(saveIssue(closed,data.issues,{...parent,title:'Changed'}).error,/read only/)
  const reopened=saveIssue(closed,data.issues,{...parent,status:'To Do'})
  assert.equal(reopened.error,'')
  assert.equal(reopened.items.find(i=>i.id===parent.id).sprintId,null)
  assert.equal(reopened.items.find(i=>i.id===quest.id).sprintId,null)
  assert.deepEqual(closed.completedSprints,snapshot)
  const relay=projects[2],emptyStart=prepareSprintStart(relay,issues,'RLY-01').preview
  const started=startSprint(projects,issues,relay.id,emptyStart).projects
  const empty=prepareSprintCompletion(started[2],issues,'RLY-01').preview
  const emptyClosed=completeSprint(started,issues,relay.id,empty,null)
  assert.equal(emptyClosed.error,null)
  assert.deepEqual(emptyClosed.data.projects[2].completedSprints[0].results,[])
})
test('completion drawer requires explicit destination and history renders saved outcome only',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {SprintComplete}=await server.ssrLoadModule('/src/features/workspace/SprintComplete.tsx')
    const {SprintDetails}=await server.ssrLoadModule('/src/features/workspace/SprintManagement.tsx')
    const {projects,issues}=await demoWorkspace(),p=projects[0]
    const {preview}=prepareSprintCompletion(p,issues,'SH-03')
    const markup=renderToStaticMarkup(createElement(SprintComplete,{preview}))
    assert.match(markup,/Move unfinished work to/)
    assert.match(markup,/Backlog/)
    assert.match(markup,/Sprint 04/)
    assert.match(markup,/disabled=""[^>]*>.*Complete sprint/s)
    const {data}=completeSprint(projects,issues,p.id,preview,null)
    const history=sprintSummaries(data.projects[0],data.issues).find(s=>s.status==='completed')
    const drawer=renderToStaticMarkup(createElement(SprintDetails,{project:data.projects[0],sprint:history}))
    assert.match(drawer,/Sprint results/)
    assert.match(drawer,/SH-134/)
    assert.doesNotMatch(drawer,/Closure snapshot unavailable|Edit sprint|Complete sprint/)
  }finally{await server.close()}
})
