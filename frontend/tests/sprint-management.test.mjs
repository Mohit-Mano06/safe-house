import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {sprintSummaries,sprintDate} from '../src/features/workspace/sprintManagementRules.ts'
import {boardIssues} from '../src/features/workspace/model.mjs'

test('sprint summary agrees with board and backlog, excludes foreign issues and chapters',async()=>{
  const {projects,issues}=await demoWorkspace(), p=projects[0]
  const [active,planned]=sprintSummaries(p,[...issues,{...issues[0],project:'RLY'},{...issues[0],type:'Chapter'}])
  assert.deepEqual(active.issues,boardIssues(p,issues))
  assert.deepEqual(active.counts,[3,3,3])
  assert.equal(planned.issues.length,1)
  assert.equal(planned.points,5)
  assert.equal(sprintDate(active),'Dec 21 - Jan 3')
  const updated=issues.map(i=>i.id===active.issues.find(i=>i.status!=='Done').id?{...i,status:'Done'}:i)
  assert.equal(sprintSummaries(p,updated)[0].counts[2],4)
})
test('planned order, missing dates, zero estimates, unknown statuses and history boundaries',async()=>{
  const {projects,issues}=await demoWorkspace(), p=projects[0]
  const completed={id:'old',projectId:p.id,name:'Old sprint',status:'completed',startDate:null,endDate:'2026-12-01',goal:null}
  const sample={...p,plannedSprints:[{id:'z',name:'Z'},{id:'a',name:'A',startDate:'2027-01-04'},{id:'b',name:'B',startDate:'2027-01-01'},{id:p.activeSprintId,name:'Duplicate'}],completedSprints:[completed,{...completed,id:'foreign',projectId:'other'}]}
  const rows=sprintSummaries(sample,[{...issues[0],sprintId:'b',storyPoints:0},{...issues[0],status:'Unknown'},{...issues[0],sprintId:'old'}])
  assert.deepEqual(rows.map(s=>s.id),[p.activeSprintId,'b','a','z','old'])
  assert.equal(rows[0].counts,null)
  assert.equal(rows[1].points,0)
  assert.equal(rows[2].points,null)
  assert.equal(sprintDate(rows[3]),'Dates not set')
  assert.equal(rows[4].counts,null)
  assert.equal(rows[4].points,null)
})
test('sprint management markup: active, planned, no active, viewer and completed states',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {SprintManagement,SprintDetails}=await server.ssrLoadModule('/src/features/workspace/SprintManagement.tsx')
    const {projects,issues}=await demoWorkspace()
    const render=project=>renderToStaticMarkup(createElement(SprintManagement,{project,issues}))
    const active=render(projects[0])
    assert.match(active,/Sprint 03/)
    assert.match(active,/Sprint 04/)
    assert.match(active,/To Do: 3, In Progress: 3, Done: 3/)
    assert.match(active,/href="#\/SH\/board"/)
    assert.match(active,/No completed sprint records available/)
    assert.match(render(projects[2]),/No active sprint/)
    assert.match(render(projects[3]),/View only/)
    assert.doesNotMatch(active,/Start sprint|Complete sprint|Create sprint/)
    const s=sprintSummaries(projects[0],issues)[1]
    const detail=renderToStaticMarkup(createElement(SprintDetails,{project:projects[0],sprint:s}))
    assert.match(detail,/aria-label="Sprint details"/)
    assert.match(detail,/SH-117/)
    assert.match(detail,/View in backlog/)
    const history=renderToStaticMarkup(createElement(SprintDetails,{project:projects[0],sprint:{...s,status:'completed'}}))
    assert.match(history,/Closure snapshot unavailable/)
    assert.doesNotMatch(history,/SH-117|View in backlog/)
  }finally{await server.close()}
})
