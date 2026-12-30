import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {saveSprintMetadata,sprintFields} from '../src/features/workspace/sprintEditorRules.ts'
import {sprintSummaries,formatSprintDay} from '../src/features/workspace/sprintManagementRules.ts'
import {prepareSprintStart,startSprint} from '../src/features/workspace/sprintLifecycle.ts'
import {prepareSprintCompletion,completeSprint} from '../src/features/workspace/sprintCompletion.ts'
import {scopeChange,sprintOptions,orderKey} from '../src/features/workspace/backlogRules.ts'
import {saveIssue} from '../src/features/workspace/boardRules.ts'
import {newIssue,creationError} from '../src/features/workspace/creation.ts'
import {boardIssues,overviewSummary} from '../src/features/workspace/model.mjs'
import {defaultView} from '../src/features/workspace/viewPreferences.ts'

const now=new Date('2026-12-30T12:00:00Z')
const fields={name:'Release prep',goal:'Deliver release',startDate:'2027-01-04',endDate:'2027-01-18'}
async function journey(){
  let {projects,issues}=await demoWorkspace()
  const untouched=projects[0],other=issues.filter(i=>i.project!=='RLY')
  const project=()=>projects.find(p=>p.key==='RLY')
  const find=id=>issues.find(i=>i.project==='RLY'&&i.id===id)
  const create=(id,name)=>{
    const result=saveSprintMetadata(projects,project().id,{...fields,name},{kind:'create',id})
    assert.equal(result.error,null);projects=result.projects
  }
  const save=(draft,intent,fromBoard=false)=>{
    const result=saveIssue(project(),issues,draft,fromBoard,intent)
    assert.equal(result.error,'');issues=result.items
  }
  const start=id=>{
    const preview=prepareSprintStart(project(),issues,id)
    assert.equal(preview.error,null)
    const result=startSprint(projects,issues,project().id,preview.preview,now)
    assert.equal(result.error,null);projects=result.projects
  }
  const close=(id,destination)=>{
    const check=prepareSprintCompletion(project(),issues,id)
    assert.equal(check.error,null)
    const result=completeSprint(projects,issues,project().id,check.preview,destination,now)
    assert.equal(result.error,null);({projects,issues}=result.data)
  }
  create('RLY-review-a','Release prep')
  create('RLY-review-b','Follow-up')
  const original=project().plannedSprints.find(s=>s.id==='RLY-review-a')
  const renamed=saveSprintMetadata(projects,project().id,{...sprintFields(original),name:'Release readiness'},{kind:'edit',original})
  assert.equal(renamed.error,null);projects=renamed.projects
  assert.equal(sprintSummaries(project(),issues).find(s=>s.id==='RLY-review-a').name,'Release readiness')
  let challenge={...newIssue(project(),issues,'Backlog'),title:'Deliver feature',storyPoints:5}
  assert.equal(creationError(project(),issues,challenge,{}),'')
  save(challenge,{kind:'create'})
  let quest={...newIssue(project(),issues,'Backlog',find(challenge.id)),title:'Verify feature',storyPoints:2}
  assert.equal(creationError(project(),issues,quest,{}),'')
  save(quest,{kind:'create'})
  issues=scopeChange(project(),issues,challenge.id,'RLY-review-a').items
  assert.equal(find(quest.id).sprintId,'RLY-review-a')
  start('RLY-review-a')
  assert.equal(project().sprint,'Release readiness')
  assert.equal(boardIssues(project(),issues).length,2)
  assert.equal(overviewSummary(project(),issues,'AK').total,2)
  assert.ok(prepareSprintStart(project(),issues,'RLY-review-b').error)
  save({...find(challenge.id),status:'In Progress'},{kind:'edit',original:find(challenge.id)},true)
  save({...find(quest.id),status:'Done'},{kind:'edit',original:find(quest.id)},true)
  close('RLY-review-a','RLY-review-b')
  const first=structuredClone(project().completedSprints[0])
  assert.equal(first.results.length,2)
  assert.equal(first.results.find(i=>i.id===quest.id).status,'Done')
  assert.equal(find(quest.id).carriedDone,true)
  assert.equal(find(challenge.id).sprintId,'RLY-review-b')
  assert.equal(boardIssues(project(),issues).length,0)
  assert.equal(sprintSummaries(project(),issues).find(s=>s.id==='RLY-review-b').points,5)
  assert.ok(!sprintOptions(project()).some(s=>s.id==='RLY-review-a'))
  start('RLY-review-b')
  assert.equal(boardIssues(project(),issues).length,2)
  save({...find(challenge.id),status:'Done'},{kind:'edit',original:find(challenge.id)},true)
  close('RLY-review-b',null)
  const second=structuredClone(project().completedSprints[1])
  assert.equal(sprintSummaries(project(),issues).find(s=>s.id==='RLY-review-b').points,5)
  assert.equal(second.results.find(i=>i.id===quest.id).carriedDone,true)
  assert.deepEqual(project().completedSprints[0],first)
  assert.match(saveIssue(project(),issues,{...find(quest.id),status:'To Do'}).error,/parent Challenge/)
  const oldOrder=JSON.parse(orderKey(project(),issues))
  save({...find(challenge.id),status:'To Do'},{kind:'edit',original:find(challenge.id)})
  assert.deepEqual(JSON.parse(orderKey(project(),issues)),[...oldOrder,challenge.id,quest.id])
  save({...find(quest.id),status:'To Do'},{kind:'edit',original:find(quest.id)})
  assert.equal(find(quest.id).carriedDone,undefined)
  save({...find(challenge.id),title:'Reopened feature'},{kind:'edit',original:find(challenge.id)})
  assert.deepEqual(project().completedSprints,[first,second])
  assert.equal(projects[0],untouched)
  assert.deepEqual(issues.filter(i=>i.project!=='RLY'),other)
  return {projects,issues,project:project(),challenge:find(challenge.id),quest:find(quest.id)}
}

test('complete 6D journey across create, edit, schedule, activate, carryover, second close and reopen',async()=>{
  await journey()
})
test('scope guards agree across activation and completion, including malformed ancestors and duplicate local IDs',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[2],id=p.plannedSprints[0].id
  const base=issues.find(i=>i.project===p.key)
  const active={...p,sprint:'Active',activeSprintId:id,plannedSprints:[]}
  for(const patch of [{title:' '},{storyPoints:-1},{type:'Challenge',parentId:'missing'},{type:'Mission',parentId:base.id}]){
    const rows=issues.map(i=>i===base?{...i,sprintId:id,...patch}:i)
    assert.ok(prepareSprintStart(p,rows,id).error)
    assert.ok(prepareSprintCompletion(active,rows,id).error)
  }
  const parent={...base,id:'RLY-999',type:'Mission',status:'Done'}
  const rows=[...issues.filter(i=>i!==base),{...base,type:'Challenge',status:'To Do',parentId:parent.id,sprintId:id},parent]
  assert.match(prepareSprintStart(p,rows,id).error,/Reopen/)
  assert.match(prepareSprintCompletion(active,rows,id).error,/Reopen/)
  const duplicates=[...issues,{...base}]
  assert.ok(prepareSprintStart(p,duplicates,id).error)
  assert.ok(prepareSprintCompletion(active,duplicates,id).error)
})
test('completed sprint collisions and ambiguous planned records never become scheduling targets',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[2],id=p.plannedSprints[0].id
  const old={id,projectId:p.id,status:'completed',name:'Closed',startDate:null,endDate:null,goal:null,completedAt:'invalid',results:[]}
  const bad={...p,completedSprints:[old],plannedSprints:[...p.plannedSprints,{id:'dup',name:'One'},{id:'dup',name:'Two'}]}
  assert.deepEqual(sprintOptions(bad),[])
  assert.deepEqual(sprintSummaries(bad,issues).map(s=>[s.id,s.status]),[[id,'completed']])
  assert.ok(prepareSprintStart(bad,issues,id).error)
  assert.equal(formatSprintDay('invalid'),'')
  assert.throws(()=>scopeChange(bad,issues,'RLY-1',id),/Sprint unavailable/)
})
test('rendered workspace screens show the same post-lifecycle state, historical titles and reopen affordances',async()=>{
  const {project,projects,issues,challenge,quest}=await journey()
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {SprintManagement,SprintDetails}=await server.ssrLoadModule('/src/features/workspace/SprintManagement.tsx')
    const {SprintBoard}=await server.ssrLoadModule('/src/features/workspace/SprintBoard.tsx')
    const {Backlog}=await server.ssrLoadModule('/src/features/workspace/Backlog.tsx')
    const {Overview}=await server.ssrLoadModule('/src/features/workspace/Overview.tsx')
    const {IssuePanel}=await server.ssrLoadModule('/src/features/workspace/IssuePanel.tsx')
    const {SprintEditor}=await server.ssrLoadModule('/src/features/workspace/SprintEditor.tsx')
    const render=(Component,props)=>renderToStaticMarkup(createElement(Component,props))
    const base={project,projects,issues}
    assert.match(render(SprintManagement,{...base,create:()=>{}}),/Completed sprints/)
    assert.match(render(SprintBoard,{...base,shown:[],total:0}),/No active sprint/)
    assert.match(render(Overview,{...base,assignee:'AK'}),/No active sprint/)
    assert.match(render(Backlog,{...base,preferences:defaultView('Backlog')}),/Reopened feature/)
    const historic=sprintSummaries(project,issues).find(s=>s.id==='RLY-review-a')
    const details=render(SprintDetails,{project,sprint:historic})
    assert.match(details,/Deliver feature/)
    assert.doesNotMatch(details,/Reopened feature/)
    assert.match(render(SprintDetails,{project,sprint:{...historic,completedAt:'bad'}}),/Closure date unavailable/)
    const panel=render(IssuePanel,{...base,draft:challenge,isNew:false,problem:''})
    assert.match(panel,/Backlog/)
    assert.match(panel,new RegExp(quest.id))
    const editor=render(SprintEditor,{project,intent:{kind:'create',id:'new'}})
    assert.match(editor,/class="se-schedule-heading"/)
    assert.doesNotMatch(editor,/<header(?:\s|>)/)
  }finally{await server.close()}
})
