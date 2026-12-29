import test from 'node:test'
import assert from 'node:assert/strict'
import {seed, destination, readLocation, visibleIssues, nextId} from '../src/features/workspace/model.mjs'
const projects=[{key:'SH',sprint:'Sprint 03',team:['AK','RM']},{key:'RLY',sprint:'',team:['RM','AK']}]
const issues=seed(projects)
test('Project links restore the board or backlog and reject unknown projects or pages',()=>{
  assert.equal(destination(projects[0]),'#/SH/board')
  assert.equal(readLocation(projects,destination(projects[1])).page,'Backlog')
  assert.equal(readLocation(projects,'#/OTHER/board'),null)
  assert.equal(readLocation(projects,'#/SH/other'),null)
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
