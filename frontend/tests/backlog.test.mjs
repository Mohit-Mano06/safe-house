import {test} from 'node:test'
import assert from 'node:assert/strict'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {defaults,filterRows,orderKey,reorder,scopeChange,sprintOptions} from '../src/features/workspace/backlogRules.ts'
import {saveIssue} from '../src/features/workspace/boardRules.ts'
import {overviewSummary,boardIssues} from '../src/features/workspace/model.mjs'

const {projects,issues}=await demoWorkspace()
const [p,member,relay,viewer]=projects
const pool=rows=>rows.filter(i=>i.project===p.key&&i.sprintId===null)
const ids=rows=>rows.map(i=>i.id)
const version=orderKey(p,issues)
const find=(id,rows=issues)=>rows.find(i=>i.id===id)

test('open backlog excludes scheduled, Done and Chapter rows and agrees with overview',()=>{
  const open=filterRows(pool(issues),defaults)
  assert.deepEqual(ids(open),['SH-125','SH-123','SH-122','SH-121','SH-120','SH-119'])
  assert.equal(overviewSummary(p,issues,'AK').backlog,open.length)
  assert.equal(filterRows(pool(issues),{...defaults,chapters:true}).length,7)
  assert.deepEqual(ids(filterRows(pool(issues),{...defaults,status:'Done'})),['SH-118','SH-116'])
  assert.equal(find('SH-120').storyPoints,0)
})
test('filters intersect and priority sorting never changes manual ranks',()=>{
  const matched=filterRows(pool(issues),{...defaults,search:' FILTERS ',type:'Challenge',owner:'AK',priority:'High'})
  assert.deepEqual(ids(matched),['SH-123'])
  assert.equal(filterRows(pool(issues),{...defaults,sort:'Priority'})[0].id,'SH-123')
  assert.equal(orderKey(p,issues),version)
})
test('single anchor preserves hidden rows and other projects, stale moves fail',()=>{
  const changed=reorder(p,issues,'SH-121','SH-123',version)
  assert.deepEqual(ids(pool(changed)).slice(0,5),['SH-125','SH-124','SH-121','SH-123','SH-122'])
  assert.deepEqual(boardIssues(p,changed),boardIssues(p,issues))
  assert.throws(()=>reorder(p,changed,'SH-123','SH-121',version),/changed/)
  assert.throws(()=>reorder(p,issues,'SH-125','RLY-1',version),/Destination/)
  assert.equal(pool(reorder(p,issues,'SH-125','',version)).at(-1).id,'SH-125')
})
test('scheduling a Challenge includes completed children and returning preserves statuses',()=>{
  const scheduled=scopeChange(p,issues,'SH-123',p.activeSprintId)
  assert.deepEqual(ids(scheduled.family),['SH-123','SH-122','SH-116'])
  assert.deepEqual(overviewSummary(p,scheduled.items,'AK').counts,[5,3,4])
  assert.equal(overviewSummary(p,scheduled.items,'AK').backlog,4)
  const back=scopeChange(p,scheduled.items,'SH-123',null).items
  assert.equal(find('SH-116',back).status,'Done')
  assert.equal(find('SH-116',back).sprintId,null)
  assert.equal(find('SH-123').sprintId,null)
})
test('planned sprint work retains status and stays off the active board',()=>{
  const next=scopeChange(p,issues,'SH-119','SH-04').items
  assert.equal(find('SH-119',next).status,'In Progress')
  assert.equal(boardIssues(p,next).length,9)
  assert.equal(sprintOptions(relay).length,1)
  assert.equal(scopeChange(relay,issues,'RLY-1','RLY-01').items.at(-1).sprintId,'RLY-01')
  assert.ok(scopeChange(member,issues,'ORB-1',null).items)
})
test('scope guards cover completed, Chapter, Quest, foreign issue and unknown sprint',()=>{
  for(const id of ['SH-118','SH-124','SH-122','ORB-1'])
    assert.throws(()=>scopeChange(p,issues,id,'SH-04'))
  assert.throws(()=>scopeChange(p,issues,'SH-119','RLY-01'))
  assert.throws(()=>scopeChange(p,issues,'SH-119','completed'))
})
test('viewer cannot rank, schedule or quick edit',()=>{
  assert.throws(()=>scopeChange(viewer,issues,'TDE-4',viewer.activeSprintId),/read only/)
  assert.throws(()=>reorder(viewer,issues,'TDE-4','',orderKey(viewer,issues)),/read only/)
  assert.ok(saveIssue(viewer,issues,{...find('TDE-4'),priority:'High'}).error)
})
test('editing unscheduled status or priority never assigns a sprint',()=>{
  const result=saveIssue(p,issues,{...find('SH-125'),priority:'High',status:'In Progress'})
  assert.equal(result.error,'')
  assert.equal(find('SH-125',result.items).sprintId,null)
  assert.equal(orderKey(p,result.items),version)
})
