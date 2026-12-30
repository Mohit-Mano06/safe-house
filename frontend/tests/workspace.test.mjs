import test from 'node:test'
import assert from 'node:assert/strict'
import {seed, destination, readLocation, visibleIssues, nextId} from '../src/features/workspace/model.mjs'
const projects=[{key:'SH',role:'Admin',sprint:'Sprint 03',team:['AK','RM']},{key:'RLY',role:'Member',sprint:'',team:['RM','AK']}]
const issues=seed(projects)
test('Project links restore the board or backlog and reject unknown projects or pages',()=>{
  assert.equal(destination(projects[0]),'#/SH/board')
  assert.equal(readLocation(projects,destination(projects[1])).page,'Backlog')
  assert.equal(readLocation(projects,'#/OTHER/board'),null)
  assert.equal(readLocation(projects,'#/SH/other'),null)
  assert.equal(readLocation([{...projects[0],role:null}], '#/SH/board'),null)
})
test('Board excludes backlog and other projects, search and filters intersect',()=>{
  assert.equal(visibleIssues(issues,'SH','Board','','','').length,9)
  assert.equal(visibleIssues(issues,'SH','Board',' sh-134 ','AK','Mission').length,1)
  assert.equal(visibleIssues(issues,'SH','Board','sh-134','RM','Mission').length,0)
  assert.equal(visibleIssues(issues,'RLY','Backlog','','','').length,2)
})
test('My work spans projects and only returns assigned issues',()=>{
  const mine=visibleIssues(issues,'SH','My work','','','')
  assert.equal(new Set(mine.map(i=>i.project)).size,2)
  assert.ok(mine.every(i=>i.owner==='AK'))
})
test('New issue identifiers stay within the selected project',()=>{
  assert.equal(nextId(issues,'SH'),'SH-135')
  assert.equal(nextId(issues,'NEW'),'NEW-1')
})

test('overview calculates completion from only the active project sprint', async () => {
  const {overviewSummary} = await import('../src/features/workspace/model.mjs')
  const result = overviewSummary(projects[0],issues,'AK')
  assert.deepEqual(result.counts,[3,3,3])
  assert.equal(result.total,9)
  assert.equal(result.percent,33)
  assert.equal(result.backlog,1) // Chapter hidden by default
  assert.ok(result.mine.every(i=>i.project==='SH'&&i.owner==='AK'&&i.status!=='Done'))
  assert.ok(overviewSummary(projects[0],issues,'RM').mine.every(i=>i.owner==='RM'))
  assert.equal(overviewSummary(projects[0],issues,'ZZ').mine.length,0)
})
test('overview handles no active sprint, empty sprint and incomplete data without false progress', async () => {
  const {overviewSummary}=await import('../src/features/workspace/model.mjs')
  assert.equal(overviewSummary(projects[1],issues,'AK').counts,null)
  assert.equal(overviewSummary(projects[1],issues,'AK').backlog,2)
  assert.equal(overviewSummary(projects[0],[],'AK').percent,null)
  assert.equal(overviewSummary(projects[0],issues,'AK',false).counts,null)
  assert.equal(overviewSummary(projects[0],issues,'AK',false).backlog,null)
})
