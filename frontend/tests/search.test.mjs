import test from 'node:test'
import assert from 'node:assert/strict'
import {sample} from '../src/services/mockProjects.ts'
import {seed} from '../src/features/workspace/model.mjs'
import {searchWorkspace,rememberSearch,nextSearchIndex} from '../src/features/workspace/searchRules.ts'
const items=seed(sample)
const run=(q,history=[],projects=sample,issues=items)=>searchWorkspace(projects,issues,q,history,'SH')
test('exact keys, case-insensitive titles and description tokens return relevant authorized issues',()=>{
  assert.equal(run(' sh-130 ').results[0].issue.id,'SH-130')
  assert.equal(run('SAFEHOUSE').results[0].project.key,'SH')
  const modified=items.map(i=>i.id==='SH-130'?{...i,notes:'OAuth setup checklist'}:i)
  assert.equal(run('connect oauth',[],sample,modified).results[0].issue.id,'SH-130')
  assert.equal(run('not a match at all').total,0)
})
test('authorization scope excludes unknown, absent and revoked projects even in recents',()=>{
  const history=[{kind:'issue',project:'SH',id:'SH-130'},{kind:'project',project:'SH'},{kind:'project',project:'NO'}]
  const revoked=sample.map(p=>p.key==='SH'?{...p,role:null}:p)
  const result=run('',history,revoked)
  assert.equal(result.recent.length,0)
  assert.ok(result.results.every(h=>h.project.key!=='SH'))
  assert.equal(run('SH-130',history,revoked).total,0)
  assert.equal(run('TDE-1').results[0].project.role,'Viewer')
})
test('recent history deduplicates and resolves current records, preserves project and issue identities',()=>{
  const project={kind:'project',project:'SH'},issue={kind:'issue',project:'SH',id:'SH-130'}
  const original=[project,issue]
  const history=rememberSearch(original,issue)
  assert.deepEqual(history,[issue,project])
  assert.deepEqual(original,[project,issue])
  const removed={kind:'issue',project:'SH',id:'deleted'}
  const result=run('',[removed,...history])
  assert.deepEqual(result.recent.map(h=>h.ref),history)
  assert.ok(!result.results.some(h=>h.project.key==='SH'))
  const many=Array.from({length:30},(_,i)=>({kind:'issue',project:'SH',id:String(i)}))
  assert.equal(rememberSearch(many,issue).length,20)
})
test('result cap reports total and keyboard behavior wraps and handles no matches',()=>{
  const many=Array.from({length:60},(_,i)=>({...items[0],id:'SH-'+(200+i),title:'match'}))
  const result=run('match',[],sample,many)
  assert.equal(result.total,60)
  assert.equal(result.results.length,40)
  assert.equal(nextSearchIndex(39,40,'ArrowDown'),0)
  assert.equal(nextSearchIndex(0,40,'ArrowUp'),39)
  assert.equal(nextSearchIndex(5,40,'Home'),0)
  assert.equal(nextSearchIndex(5,40,'End'),39)
  assert.equal(nextSearchIndex(0,0,'ArrowDown'),-1)
  assert.equal(nextSearchIndex(-1,3,'ArrowDown'),0)
  assert.equal(nextSearchIndex(-1,3,'ArrowUp'),2)
  assert.equal(nextSearchIndex(10,3,'ArrowDown'),0)
  assert.equal(nextSearchIndex(10,3,'ArrowUp'),2)
})

test('older project recents remain suggested and duplicate history cannot produce duplicate options',()=>{
  const history=[...items.slice(0,9).map(i=>({kind:'issue',project:i.project,id:i.id})),{kind:'project',project:'SH'}]
  const result=run('',[history[0],...history])
  assert.equal(result.recent.length,8)
  assert.equal(new Set(result.recent.map(h=>h.issue.id)).size,8)
  assert.ok(result.results.some(h=>h.project.key==='SH'))
})
