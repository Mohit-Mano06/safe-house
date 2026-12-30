import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../src/services/mockProjects.ts'
import {boardIssues,overviewSummary,seed,visibleIssues,stages} from '../src/features/workspace/model.mjs'
import {saveIssue} from '../src/features/workspace/boardRules.ts'

const [p,member,relay,viewer]=sample
const items=seed(sample)
const issue=id=>items.find(i=>i.id===id)
const move=(id,status,rows=items)=>saveIssue(p,rows,{...rows.find(i=>i.id===id),status},true)

test('board and overview share active sprint scope even with historical, planned and Chapter rows',()=>{
  const extras=['past','future',null].map(sprintId=>({...items[0],sprintId}))
  extras.push({...items[0],type:'Chapter'})
  const rows=items.concat(extras)
  assert.equal(boardIssues(p,rows).length,9)
  assert.deepEqual(overviewSummary(p,rows,'AK').counts,[3,3,3])
  assert.equal(boardIssues(relay,rows).length,0)
  assert.equal(boardIssues(p,[]).length,0)
})
test('board filters keep full totals and distinguish unestimated from zero points',()=>{
  const rows=visibleIssues(items,p.key,'Board','SH-129','','Mission','AK',p)
  assert.equal(rows[0].storyPoints,0)
  assert.equal(issue('SH-132').storyPoints,null)
  assert.equal(overviewSummary(p,items,'AK').total,9)
})
test('every direct move updates counts immutably',()=>{
  for(const status of stages){
    const r=move('SH-134',status)
    assert.equal(r.error,'')
    assert.equal(r.items[0].status,status)
    assert.equal(overviewSummary(p,r.items,'AK').counts[2],status==='Done'?4:3)
    assert.equal(items[0].status,'To Do')
  }
})
test('members can move, viewer and unknown roles cannot save or drag',()=>{
  assert.equal(saveIssue(member,items,{...issue('ORB-1'),status:'Done'},true).error,'')
  for(const role of ['Viewer',null,undefined,'owner'])for(const board of [true,false]){
    const r=saveIssue({...viewer,role},items,{...issue('TDE-1'),status:'Done'},board)
    assert.ok(r.error)
    assert.equal(r.items,items)
  }
})
test('moves reject backlog, other projects, inactive sprints and invalid statuses',()=>{
  for(const id of ['SH-125','ORB-1'])assert.ok(move(id,'Done').error)
  assert.ok(move('SH-134','Backlog').error)
  assert.ok(move('SH-134','Review').error)
  assert.ok(move('SH-134','Done',[{...items[0],sprintId:'past'}]).error)
})
test('open Quest blocks parent completion in drawer and board, completed ancestor blocks reopening',()=>{
  for(const board of [true,false])assert.match(saveIssue(p,items,{...issue('SH-131'),status:'Done'},board).error,/child/)
  const child=move('SH-130','Done')
  assert.equal(child.items.find(i=>i.id==='SH-131').status,'In Progress')
  const parent=move('SH-131','Done',child.items)
  assert.equal(parent.error,'')
  assert.match(move('SH-130','To Do',parent.items).error,/Reopen/)
})
test('drawer cannot detach a Quest, change type or add a Chapter to sprint',()=>{
  assert.ok(saveIssue(p,items,{...issue('SH-130'),sprintId:null}).error)
  assert.ok(saveIssue(p,items,{...issue('SH-130'),type:'Mission'}).error)
  assert.ok(saveIssue(p,items,{...issue('SH-124'),sprintId:p.activeSprintId}).error)
  const family=saveIssue(p,items,{...issue('SH-131'),sprintId:null})
  assert.ok(family.error)
  assert.equal(boardIssues(p,family.items).length,9)
})
test('new cards are scoped to project and sprint, backlog creates stay separate',()=>{
  for(const sprintId of [null,p.activeSprintId])for(const status of stages){
    const r=saveIssue(p,items,{...items[0],id:'SH-135',status,sprintId})
    if(status==='To Do'){
      assert.equal(r.error,'')
      assert.equal(r.items[0].sprintId,sprintId)
    }else{
      assert.match(r.error,/To Do/)
      assert.equal(r.items,items)
    }
  }
})
