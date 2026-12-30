import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../src/services/mockProjects.ts'
import {seed} from '../src/features/workspace/model.mjs'
import {saveIssue} from '../src/features/workspace/boardRules.ts'
import {changed,editorError,relations} from '../src/features/workspace/issueDetails.ts'
const rows=seed(sample)
const parent=rows.find(i=>i.id==='SH-131')
const child=rows.find(i=>i.id==='SH-130')
test('detail counts and links are project scoped',()=>{
  const family=relations([...rows,{...child,id:'SH-900',status:'Done'},{...child,project:'OTHER'}],parent)
  assert.equal(family.done,1)
  assert.equal(family.children.length,2)
  assert.deepEqual(family.open,[child])
  assert.equal(relations(rows,child).parent,parent)
  assert.equal(relations(rows,{...child,project:'OTHER'}).parent,undefined)
})
test('completion names blockers and clears once the last child is done',()=>{
  const done={...parent,status:'Done'}
  assert.match(editorError(done,rows),/SH-130/)
  const result=saveIssue(sample[0],rows,{...child,status:'Done'})
  assert.equal(editorError(done,result.items),'')
  assert.equal(saveIssue(sample[0],result.items,done).error,'')
})
test('dirty checks include guided answers and clearing a zero estimate',()=>{
  const d={...child,storyPoints:0}
  assert.equal(changed(d,{...d},{}),false)
  assert.equal(changed(d,{...d,storyPoints:null},{}),true)
  assert.equal(changed(d,d,{Question:'why'}),true)
  assert.equal(changed(d,{...d,notes:'updated'},{}),true)
})
test('invalid edits and reparenting cannot overwrite the saved issue',()=>{
  for(const storyPoints of [-1,1.5])assert.ok(editorError({...child,storyPoints},rows))
  assert.ok(editorError({...child,title:'  '},rows))
  const result=saveIssue(sample[0],rows,{...child,parentId:'SH-133'})
  assert.match(result.error,/Parent/)
  assert.equal(result.items,rows)
})
