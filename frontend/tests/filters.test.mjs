import {test} from 'node:test'
import assert from 'node:assert/strict'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {defaultFilters,changedFilters,clearFilter,matchIssue,issueScope,sprintFilters,sprintKey} from '../src/features/workspace/filterRules.ts'
import {filterRows,defaults,orderKey} from '../src/features/workspace/backlogRules.ts'
const {projects,issues}=await demoWorkspace()
const [p]=projects
const scoped=(view,rows=issues,allowed=projects)=>issueScope(view,p,allowed,rows,'AK')
const ids=rows=>rows.map(i=>i.id)
test('board, backlog and issue scopes stay distinct, My work respects project access and identity',()=>{
  const revoked=projects.map(v=>v.key==='SH'?{...v,role:null}:v)
  assert.equal(scoped('Board').length,9)
  assert.ok(scoped('Board').every(i=>i.sprintId===p.activeSprintId&&i.type!=='Chapter'))
  assert.ok(scoped('Backlog').every(i=>i.sprintId===null&&i.project===p.key))
  assert.ok(scoped('Issues').every(i=>i.project===p.key))
  assert.ok(scoped('My work').every(i=>i.owner==='AK'))
  assert.equal(scoped('Board',issues,revoked).length,0)
  assert.ok(scoped('My work',issues,revoked).every(i=>i.project!=='SH'))
})
test('shared matching intersects fields, includes descriptions and permits zero-point issues',()=>{
  const row={...issues.find(i=>i.id==='SH-123'),notes:'Critical release'}
  const f={...defaultFilters('Backlog'),search:'filters RELEASE',type:'Challenge',priority:'High',owner:'AK',status:'To Do'}
  assert.ok(matchIssue(row,f))
  assert.ok(!matchIssue(row,{...f,priority:'Low'}))
  assert.ok(!matchIssue(row,{...f,owner:'RM'}))
  assert.ok(!matchIssue(row,{...f,status:'Done'}))
  assert.ok(matchIssue(issues.find(i=>i.id==='SH-120'),defaultFilters('Backlog')))
})
test('backlog defaults and clear chips retain manual ranks and view-specific defaults',()=>{
  const original=orderKey(p,issues)
  const f={...defaults,owner:'AK',status:'Done',chapters:true,sort:'Priority'}
  assert.deepEqual(changedFilters('Backlog',f),['status','owner','chapters'])
  const next=clearFilter('Backlog',f,'status')
  assert.equal(next.status,'Open')
  assert.equal(next.owner,'AK')
  assert.equal(next.sort,'Priority')
  filterRows(scoped('Backlog'),f)
  assert.equal(orderKey(p,issues),original)
  assert.deepEqual(changedFilters('Issues',defaultFilters('Issues')),[])
  assert.equal(defaultFilters('Issues').status,'All statuses')
})
test('sprint selection uses project-qualified IDs and can filter unscheduled work',()=>{
  const rows=[...issues,{...issues[0],id:'SH-900',sprintId:'historical'},{...issues[0],id:'ORB-900',project:'ORB',sprintId:p.activeSprintId}]
  const names=sprintFilters(projects,rows,true)
  assert.match(names.get(sprintKey('SH',p.activeSprintId)),/SH.*Sprint 03/)
  assert.ok(names.has(sprintKey('SH','historical')))
  assert.ok(names.has(sprintKey('ORB',p.activeSprintId)))
  const f={...defaultFilters('My work'),sprint:sprintKey('SH',p.activeSprintId)}
  assert.ok(rows.filter(i=>matchIssue(i,f)).every(i=>i.project==='SH'&&i.sprintId===p.activeSprintId))
  assert.ok(rows.filter(i=>matchIssue(i,{...f,sprint:'Backlog'})).every(i=>i.sprintId==null))
  assert.ok(ids(rows.filter(i=>matchIssue(i,{...f,project:'ORB'}))).length===0)
})
