import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../src/services/mockProjects.ts'
import {seed} from '../src/features/workspace/model.mjs'
import {newIssue,creationError,parentsFor,describe,switchType} from '../src/features/workspace/creation.ts'
import {saveIssue} from '../src/features/workspace/boardRules.ts'
const p=sample[0],items=seed(sample)
const draft={...newIssue(p,items,'Board'),title:'Test'}
const validate=(d,answers={})=>creationError(p,items,d,answers)
test('only board targets active sprint and new work starts unassigned in To Do',()=>{
  for(const page of ['Board','Overview','Backlog','Issues']){
    const d=newIssue(p,items,page)
    assert.equal(d.sprintId,page==='Board'?p.activeSprintId:null)
    assert.deepEqual([d.priority,d.status,d.owner,d.type],['Medium','To Do','Unassigned','Challenge'])
    assert.ok(validate(d))
  }
  assert.ok(validate({...draft,status:'Done'}))
  assert.ok(validate({...draft,owner:'unknown'}))
  assert.ok(validate({...draft,title:'x'.repeat(256)}))
})
test('Quest inherits an open Challenge sprint and remains in the same project',()=>{
  const parent=parentsFor(p,items,'Quest').find(i=>i.id==='SH-131')
  assert.equal(parent.id,'SH-131')
  const d={...newIssue(p,items,'Issues',parent),title:'Child'}
  assert.equal(validate(d),'')
  assert.equal(saveIssue(p,items,d).error,'')
  for(const parentId of [null,'SH-127','ORB-2','SH-134'])assert.ok(validate({...d,parentId}))
  assert.ok(validate({...d,sprintId:null}))
  assert.ok(validate({...draft,parentId:parent.id}))
})
test('type changes clear incompatible details while retaining title and zero estimates',()=>{
  const d={...draft,parentId:'SH-134',storyPoints:0}
  assert.equal(validate(d),'')
  for(const storyPoints of [-1,1.5])assert.ok(validate({...d,storyPoints}))
  const spike=switchType(d,'Spike')
  assert.equal(spike.storyPoints,0)
  assert.equal(spike.parentId,null)
  const chapter=switchType(d,'Chapter')
  assert.deepEqual([chapter.title,chapter.storyPoints,chapter.sprintId,chapter.parentId],['Test',null,null,null])
  assert.equal(validate(chapter),'')
})
test('Mission and Spike require guided content and preserve it in the description',()=>{
  for(const [type,answers] of [['Mission',{'Acceptance criteria':'Pass'}],['Spike',{Question:'Why?', 'Expected output':'Report'}]]){
    const d={...switchType(draft,type),notes:'Context'}
    assert.ok(validate(d))
    assert.equal(validate(d,answers),'')
    const notes=describe(d,answers)
    assert.ok(notes.startsWith('Context'))
    for(const value of Object.values(answers))assert.ok(notes.includes(value))
  }
})
