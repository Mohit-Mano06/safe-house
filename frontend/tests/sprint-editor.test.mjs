import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {sprintFields,sprintDraftChanged,sprintFieldError,saveSprintMetadata} from '../src/features/workspace/sprintEditorRules.ts'
import {sprintSummaries} from '../src/features/workspace/sprintManagementRules.ts'
import {sprintOptions,scopeChange,scheduleKey} from '../src/features/workspace/backlogRules.ts'
import {boardIssues} from '../src/features/workspace/model.mjs'

const fields={name:'  Planning sprint  ',goal:'  Deliver work  ',startDate:'2027-01-04',endDate:'2027-01-18'}
const create={kind:'create',id:'demo-new-sprint'}
test('defaults to two weeks across year/month, supports optional dates and detects changed drafts',()=>{
  const draft=sprintFields(undefined,new Date(2026,11,30,12))
  assert.deepEqual(draft,{name:'',goal:'',startDate:'2026-12-30',endDate:'2027-01-13'})
  assert.equal(sprintDraftChanged(draft,{...draft}),false)
  assert.equal(sprintDraftChanged(draft,{...draft,goal:'new goal'}),true)
  for(const patch of [{startDate:'',endDate:''},{startDate:''},{endDate:''},{endDate:fields.startDate},{goal:''},{name:'a'.repeat(150)}]){
    assert.equal(sprintFieldError({...fields,...patch}),null)
  }
})
test('rejects short, long, blank names, impossible dates and reversed ranges',()=>{
  for(const patch of [{name:' '},{name:'x'},{name:'a'.repeat(151)},{startDate:'2027-02-29'},{endDate:'2027-04-31'},{startDate:'2027-13-01'},{startDate:'0000-01-01'},{startDate:'not-a-date'},{endDate:'2026-12-31'}]){
    assert.ok(sprintFieldError({...fields,...patch}),JSON.stringify(patch))
  }
  assert.equal(sprintFieldError({...fields,startDate:'2028-02-29',endDate:''}),null)
})
test('create stays planned, scope and other projects remain unchanged, new sprint is schedulable',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[0]
  const result=saveSprintMetadata(projects,p.id,fields,create)
  assert.equal(result.error,null)
  assert.equal(result.id,create.id)
  const next=result.projects[0]
  assert.deepEqual(next.plannedSprints.at(-1),{id:create.id,name:'Planning sprint',goal:'Deliver work',startDate:'2027-01-04T00:00:00.000Z',endDate:'2027-01-18T00:00:00.000Z'})
  assert.equal(next.activeSprintId,p.activeSprintId)
  assert.equal(result.projects[1],projects[1])
  assert.equal(p.plannedSprints.length,1)
  assert.deepEqual(boardIssues(next,issues),boardIssues(p,issues))
  assert.equal(sprintOptions(next).find(s=>s.id===create.id).state,'Planned')
  assert.equal(sprintSummaries(next,issues).find(s=>s.id===create.id).issues.length,0)
  const moved=scopeChange(next,issues,'SH-123',create.id,scheduleKey(next,issues,'SH-123'))
  assert.equal(moved.items.find(i=>i.id==='SH-123').sprintId,create.id)
  assert.equal(moved.items.find(i=>i.id==='SH-122').sprintId,create.id)
  const retry=saveSprintMetadata(result.projects,p.id,fields,create)
  assert.match(retry.error,/exists/)
  assert.equal(retry.projects,result.projects)
})
test('edit metadata preserves ID, issue membership and original timestamps where unchanged',async()=>{
  const {projects,issues}=await demoWorkspace()
  const original={...projects[0].plannedSprints[0],goal:'Goal',startDate:'2027-01-04T09:00:00Z',endDate:'2027-01-18T10:00:00Z'}
  const p={...projects[0],plannedSprints:[original]}
  const source=[p,...projects.slice(1)]
  const next=saveSprintMetadata(source,p.id,{...sprintFields(original),name:'Renamed sprint'},{kind:'edit',original})
  assert.equal(next.error,null)
  assert.equal(next.id,original.id)
  assert.deepEqual(next.projects[0].plannedSprints[0],{...original,name:'Renamed sprint'})
  assert.deepEqual(sprintSummaries(next.projects[0],issues).find(s=>s.id===original.id).issues,sprintSummaries(p,issues).find(s=>s.id===original.id).issues)
  const cleared=saveSprintMetadata(next.projects,p.id,{name:'Renamed sprint',goal:' ',startDate:'',endDate:''},{kind:'edit',original:next.projects[0].plannedSprints[0]})
  assert.deepEqual(cleared.projects[0].plannedSprints[0],{id:original.id,name:'Renamed sprint',goal:null,startDate:null,endDate:null})
  assert.equal(saveSprintMetadata(next.projects,p.id,fields,{kind:'edit',original}).projects,next.projects)
})
test('rejects non-demo, viewer, stale, cross-project, active and completed mutations',async()=>{
  const {projects}=await demoWorkspace(),p=projects[0],original=p.plannedSprints[0]
  for(const id of ['unknown',projects[3].id]){
    const result=saveSprintMetadata(projects,id,fields,create)
    assert.ok(result.error);assert.equal(result.projects,projects)
  }
  const live=[{...p,id:'real-project'}]
  assert.ok(saveSprintMetadata(live,'real-project',fields,create).error)
  assert.equal(saveSprintMetadata(projects,projects[1].id,fields,create).error,null)
  assert.ok(saveSprintMetadata(projects,projects[1].id,fields,{kind:'edit',original}).error)
  const missing=[{...p,plannedSprints:[]}]
  assert.ok(saveSprintMetadata(missing,p.id,fields,{kind:'edit',original}).error)
  const active=[{...p,activeSprintId:original.id,plannedSprints:[original]}]
  assert.match(saveSprintMetadata(active,p.id,fields,{kind:'edit',original}).error,/Only planned/)
  const history=[{...p,completedSprints:[{id:original.id,projectId:p.id,name:original.name,status:'completed',goal:null,startDate:null,endDate:null}]}]
  assert.match(saveSprintMetadata(history,p.id,fields,{kind:'edit',original}).error,/Only planned/)
})
test('sprint editor markup exposes optional dates, role gates, planned edit only and no lifecycle actions',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {SprintEditor}=await server.ssrLoadModule('/src/features/workspace/SprintEditor.tsx')
    const {SprintManagement,SprintDetails}=await server.ssrLoadModule('/src/features/workspace/SprintManagement.tsx')
    const {projects,issues}=await demoWorkspace()
    const render=(component,props)=>renderToStaticMarkup(createElement(component,props))
    const admin=render(SprintManagement,{project:projects[0],issues,create:()=>{}})
    assert.match(admin,/Create sprint/)
    assert.doesNotMatch(render(SprintManagement,{project:projects[3],issues,create:()=>{}}),/Create sprint/)
    const summary=sprintSummaries(projects[0],issues)
    assert.match(render(SprintDetails,{project:projects[0],sprint:summary[1],editSprint:()=>{}}),/Edit sprint/)
    assert.doesNotMatch(render(SprintDetails,{project:projects[0],sprint:summary[0],editSprint:()=>{}}),/Edit sprint/)
    assert.doesNotMatch(render(SprintDetails,{project:projects[3],sprint:summary[1],editSprint:()=>{}}),/Edit sprint/)
    const editor=render(SprintEditor,{project:projects[0],intent:create})
    for(const label of ['Sprint name','Sprint goal','Start date','End date','Clear dates','Create sprint'])assert.match(editor,new RegExp(label))
    assert.match(editor,/maxLength="150"/i)
    assert.doesNotMatch(editor,/Start sprint|Complete sprint|Delete sprint/)
    const edit=render(SprintEditor,{project:projects[0],intent:{kind:'edit',original:projects[0].plannedSprints[0]}})
    assert.match(edit,/Sprint 04/)
    assert.match(edit,/disabled=""[^>]*>.*Save changes/s)
  }finally{await server.close()}
})
