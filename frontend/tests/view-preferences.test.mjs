import test from 'node:test'
import assert from 'node:assert/strict'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {defaultView,preferenceKey,normalizeView,loadView,saveView,resetView,sortIssues} from '../src/features/workspace/viewPreferences.ts'
import {issueScope,sprintKey} from '../src/features/workspace/filterRules.ts'
import {orderKey,filterRows} from '../src/features/workspace/backlogRules.ts'

const {projects,issues}=await demoWorkspace()
const p=projects[0],other=projects[1]
const context=(view,project=p,available=projects)=>({view,project,projects:available,issues:issueScope(view,project,available,issues,'AK'),assignee:'AK'})
function memory(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}}

test('preferences are isolated by account, project and screen; My work is shared across project navigation',()=>{
  const device=memory(),tab=memory(),key=preferenceKey('uid1',p.id,'Board')
  const value={...defaultView('Board'),filters:{...defaultView('Board').filters,search:'private draft',priority:'High'},sort:'Priority',compact:true}
  saveView(key,value,device,tab)
  assert.deepEqual(loadView(key,context('Board'),device,tab),value)
  assert.ok(!device.getItem(key).includes('private draft'))
  assert.equal(loadView(key,context('Board'),device,memory()).filters.search,'')
  for(const [uid,project,view] of [['uid2',p,'Board'],['uid1',other,'Board'],['uid1',p,'Issues']]){
    assert.deepEqual(loadView(preferenceKey(uid,project.id,view),context(view,project),device,tab),defaultView(view))
  }
  assert.equal(preferenceKey('uid1',p.id,'My work'),preferenceKey('uid1',other.id,'My work'))
  assert.notEqual(preferenceKey('uid1',p.id,'My work'),preferenceKey('uid2',p.id,'My work'))
})
test('invalid, stale or unauthorized stored values reset to supported controls',()=>{
  const board=normalizeView({sort:'Status',compact:'true',filters:{type:'Chapter',owner:'Missing',sprint:'x',status:'Done',chapters:false,search:12}},context('Board'))
  assert.deepEqual(board,defaultView('Board'))
  const allowed=projects.map(v=>v.key===p.key?{...v,role:null}:v)
  const mine=normalizeView({filters:{owner:'Other',project:p.key,sprint:sprintKey(p.key,p.activeSprintId)}},context('My work',other,allowed))
  assert.deepEqual(mine,defaultView('My work'))
  const device=memory();device.setItem('bad','{broken')
  assert.deepEqual(loadView('bad',context('Backlog'),device),defaultView('Backlog'))
  const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}}
  assert.deepEqual(loadView('bad',context('Backlog'),blocked,blocked),defaultView('Backlog'))
  assert.doesNotThrow(()=>saveView('bad',defaultView('Backlog'),blocked,blocked))
  assert.doesNotThrow(()=>resetView('bad',blocked,blocked))
})
test('reset clears only this view and restores backlog defaults',()=>{
  const device=memory(),tab=memory(),key=preferenceKey('uid',p.id,'Backlog'),board=preferenceKey('uid',p.id,'Board')
  saveView(key,{filters:{...defaultView('Backlog').filters,search:'test',status:'Done',chapters:true},sort:'Newest',compact:true},device,tab)
  saveView(board,{...defaultView('Board'),compact:true},device,tab)
  resetView(key,device,tab)
  assert.deepEqual(loadView(key,context('Backlog'),device,tab),defaultView('Backlog'))
  assert.equal(loadView(board,context('Board'),device,tab).compact,true)
})
test('sorting is stable, nonmutating, and manual backlog rank survives view changes',()=>{
  const rows=issueScope('Backlog',p,projects,issues,'AK'),rank=orderKey(p,issues)
  const before=rows.map(i=>i.id)
  const items=[{...rows[0],id:'SH-9',title:'z',priority:'Low',status:'Done'},{...rows[0],id:'SH-10',title:'a',priority:'High',status:'To Do'},{...rows[0],id:'SH-2',title:'a',priority:'High',status:'In Progress'}]
  assert.deepEqual(sortIssues(items,'Newest').map(i=>i.id),['SH-10','SH-9','SH-2'])
  assert.deepEqual(sortIssues(items,'Title A–Z').map(i=>i.id),['SH-2','SH-10','SH-9'])
  assert.deepEqual(sortIssues(items,'Priority').map(i=>i.id),['SH-10','SH-2','SH-9'])
  assert.deepEqual(sortIssues(items,'Status').map(i=>i.id),['SH-10','SH-2','SH-9'])
  const base={...defaultView('Backlog').filters,sort:'Manual'}
  const manual=filterRows(rows,base).map(i=>i.id)
  for(const sort of ['Priority','Newest','Title A–Z'])filterRows(rows,{...base,sort})
  assert.deepEqual(filterRows(rows,base).map(i=>i.id),manual)
  assert.deepEqual(rows.map(i=>i.id),before)
  assert.equal(orderKey(p,issues),rank)
})
