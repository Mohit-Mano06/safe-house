import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {prepareSprintStart,startSprint,sprintStartBlock} from '../src/features/workspace/sprintLifecycle.ts'
import {sprintDate,sprintSummaries} from '../src/features/workspace/sprintManagementRules.ts'
import {sprintOptions,scopeChange,scheduleKey} from '../src/features/workspace/backlogRules.ts'
import {boardIssues,overviewSummary} from '../src/features/workspace/model.mjs'
import {newIssue} from '../src/features/workspace/creation.ts'

test('start a planned sprint explicitly; preserve dates, goal, IDs, issues, projects and Board scope',async()=>{
  const {projects,issues}=await demoWorkspace(),relay=projects[2]
  const p={...relay,plannedSprints:[{...relay.plannedSprints[0],goal:'Launch',startDate:'2027-01-04T00:00:00Z',endDate:'2027-01-18T00:00:00Z'},{id:'RLY-02',name:'Next sprint'}]}
  const list=projects.map(x=>x===relay?p:x)
  const scheduled=scopeChange(p,issues,'RLY-1','RLY-01',scheduleKey(p,issues,'RLY-1')).items
  const check=prepareSprintStart(p,scheduled,'RLY-01')
  assert.equal(check.error,null)
  assert.equal(check.preview.sprint.issues.length,1)
  assert.equal(check.preview.sprint.name,'Sprint 01')
  const result=startSprint(list,scheduled,p.id,check.preview,new Date('2026-12-30T12:00:00Z'))
  assert.equal(result.error,null)
  const next=result.projects[2]
  assert.equal(next.sprint,'Sprint 01')
  assert.equal(next.activeSprintId,'RLY-01')
  assert.equal(next.sprintStartedAt,'2026-12-30T12:00:00.000Z')
  assert.equal(next.sprintStartDate,'2027-01-04T00:00:00Z')
  assert.equal(next.sprintEndDate,'2027-01-18T00:00:00Z')
  assert.equal(next.sprintGoal,'Launch')
  assert.deepEqual(next.plannedSprints,[p.plannedSprints[1]])
  assert.equal(result.projects[0],list[0])
  assert.equal(p.sprint,'')
  assert.deepEqual(boardIssues(next,scheduled),check.preview.sprint.issues)
  assert.equal(overviewSummary(next,scheduled,'AK').total,1)
  assert.deepEqual(sprintOptions(next).map(s=>[s.id,s.state]),[['RLY-01','Active'],['RLY-02','Planned']])
  assert.equal(newIssue(next,scheduled,'Board').sprintId,'RLY-01')
  const active=sprintSummaries(next,scheduled)[0]
  assert.equal(active.status,'active')
  assert.match(sprintDate(active),/4 Jan 2027.*18 Jan 2027/)
  assert.match(startSprint(result.projects,scheduled,p.id,check.preview).error,/Complete the active sprint/)
})
test('empty and undated sprints are allowed, active and viewer/live projects blocked',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[2],id=p.plannedSprints[0].id
  const check=prepareSprintStart(p,issues,id)
  assert.equal(check.error,null)
  assert.deepEqual(check.preview.sprint.counts,[0,0,0])
  assert.equal(check.preview.sprint.points,null)
  const result=startSprint(projects,issues,p.id,check.preview)
  assert.equal(result.error,null)
  assert.equal(result.projects[2].sprintStartDate,null)
  assert.equal(boardIssues(result.projects[2],issues).length,0)
  assert.match(prepareSprintStart(projects[0],issues,'SH-04').error,/Complete the active sprint/)
  assert.match(sprintStartBlock({...p,role:'Viewer'}),/does not allow/)
  assert.match(sprintStartBlock({...p,id:'live-project'}),/does not allow/)
  assert.equal(sprintStartBlock({...p,role:'Member'}),null)
  assert.ok(prepareSprintStart(p,issues,'missing').error)
  assert.ok(prepareSprintStart({...p,activeSprintId:'orphan'},issues,id).error)
  assert.ok(prepareSprintStart({...p,completedSprints:[{id,projectId:p.id,status:'completed',name:'Old',goal:null,startDate:null,endDate:null}]},issues,id).error)
})
test('stale metadata, scope, permissions and cross-project requests do not activate',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[2],id=p.plannedSprints[0].id
  const preview=prepareSprintStart(p,issues,id).preview
  const changed=projects.map(x=>x===p?{...p,plannedSprints:[{...p.plannedSprints[0],name:'Different'}]}:x)
  const renamed=startSprint(changed,issues,p.id,preview)
  assert.match(renamed.error,/changed/)
  assert.equal(renamed.projects,changed)
  const scheduled=issues.map(i=>i.project===p.key&&i.id==='RLY-1'?{...i,sprintId:id}:i)
  const changedScope=startSprint(projects,scheduled,p.id,preview)
  assert.match(changedScope.error,/changed/)
  assert.equal(changedScope.projects,projects)
  assert.ok(startSprint(projects,issues,projects[1].id,preview).error)
  const revoked=projects.map(x=>x===p?{...p,role:'Viewer'}:x)
  assert.ok(startSprint(revoked,issues,p.id,preview).error)
  assert.ok(prepareSprintStart({...p,plannedSprints:[{...p.plannedSprints[0],startDate:'2027-02-01',endDate:'2027-01-01'}]},issues,id).error)
})
test('scope guard rejects chapters, orphan Quests, split families and unknown states',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[2],id=p.plannedSprints[0].id
  const base=issues.find(i=>i.project===p.key)
  for(const patch of [{type:'Chapter'},{type:'Quest',parentId:'missing'},{status:'Unknown'}]){
    const rows=[...issues.filter(i=>i!==base),{...base,sprintId:id,...patch}]
    assert.ok(prepareSprintStart(p,rows,id).error)
  }
  const challenge={...base,type:'Challenge',sprintId:id}
  const quest={...base,id:'RLY-999',type:'Quest',parentId:base.id,sprintId:null}
  assert.match(prepareSprintStart(p,[...issues.filter(i=>i!==base),challenge,quest],id).error,/share the same sprint/)
})
test('activation markup shows preview, eligibility and a scoped schedule heading',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {SprintStart}=await server.ssrLoadModule('/src/features/workspace/SprintStart.tsx')
    const {SprintDetails}=await server.ssrLoadModule('/src/features/workspace/SprintManagement.tsx')
    const {SprintEditor}=await server.ssrLoadModule('/src/features/workspace/SprintEditor.tsx')
    const {projects,issues}=await demoWorkspace(),p=projects[2],preview=prepareSprintStart(p,issues,'RLY-01').preview
    const render=(component,props)=>renderToStaticMarkup(createElement(component,props))
    const confirm=render(SprintStart,{preview})
    assert.match(confirm,/Sprint scope/)
    assert.match(confirm,/This sprint is empty/)
    assert.match(confirm,/Start sprint/)
    const planned=render(SprintDetails,{project:p,sprint:preview.sprint,startSprint:()=>{}})
    assert.match(planned,/Start sprint/)
    const sh=render(SprintDetails,{project:projects[0],sprint:sprintSummaries(projects[0],issues)[1],startSprint:()=>{}})
    assert.match(sh,/Complete the active sprint before starting another/)
    assert.match(sh,/disabled=""[^>]*>.*Start sprint/s)
    assert.doesNotMatch(render(SprintDetails,{project:{...p,role:'Viewer'},sprint:preview.sprint,startSprint:()=>{}}),/Start sprint/)
    const editor=render(SprintEditor,{project:p,intent:{kind:'create',id:'new'}})
    assert.match(editor,/class="se-schedule-heading"/)
    assert.doesNotMatch(editor,/<header(?:\s|>)/)
  }finally{await server.close()}
})
