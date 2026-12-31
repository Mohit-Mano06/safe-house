import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {readLocation,scopedDestination,boardIssues,destination} from '../src/features/workspace/model.mjs'
import {issueScope,issueMatcher} from '../src/features/workspace/filterRules.ts'
import {defaultView,scopedView} from '../src/features/workspace/viewPreferences.ts'

const {projects,issues}=await demoWorkspace()
const project=projects[0]
const context=(view,p=project)=>({view,project:p,projects,issues:issueScope(view,p,projects,issues,'AK'),assignee:'AK'})

test('status drill-down matches the overview sprint counts, without overwriting normal filters',()=>{
  const saved={...defaultView('Issues'),sort:'Priority',compact:true,filters:{...defaultView('Issues').filters,search:'old search',priority:'Low'}}
  for(const [scope,status] of [['sprint-todo','To Do'],['sprint-in-progress','In Progress'],['sprint-done','Done']]){
    const route=readLocation(projects,scopedDestination(project,scope))
    assert.equal(route.page,'Issues')
    assert.equal(route.scope,scope)
    const ctx=context('Issues')
    const scoped=scopedView(saved,ctx,route.scope)
    assert.equal(scoped.compact,true)
    assert.equal(scoped.sort,'Priority')
    assert.equal(scoped.filters.search,'')
    assert.deepEqual(ctx.issues.filter(issueMatcher(scoped.filters)).map(i=>i.id),boardIssues(project,issues).filter(i=>i.status===status).map(i=>i.id))
  }
  assert.equal(saved.filters.search,'old search')
  assert.equal(saved.filters.priority,'Low')
})
test('project-open personal work link scopes only open assigned work and remains separate from all projects',()=>{
  const ctx=context('My work')
  const saved={...defaultView('My work'),filters:{...defaultView('My work').filters,status:'Done'}}
  const route=readLocation(projects,scopedDestination(project,'project-open'))
  const scoped=scopedView(saved,ctx,route.scope)
  assert.equal(route.page,'My work')
  assert.equal(route.scope,'project-open')
  assert.equal(scoped.filters.project,project.key)
  assert.deepEqual(ctx.issues.filter(issueMatcher(scoped.filters)),issues.filter(i=>i.project===project.key&&i.owner==='AK'&&i.status!=='Done'))
  assert.equal(saved.filters.status,'Done')
  assert.equal(readLocation(projects,destination(project,'My work')).scope,undefined)
})
test('temporary route accepts only supported scope, destination and accessible project',()=>{
  for(const hash of ['#/SH/issues?scope=unknown','#/SH/board?scope=sprint-done','#/SH/my-work?scope=sprint-done','#/SH/issues?scope=sprint-done&anything=1','#/SH/issues?scope=sprint-done?other']){
    assert.equal(readLocation(projects,hash),null,hash)
  }
  assert.equal(readLocation([{...project,role:null}],scopedDestination(project,'sprint-done')),null)
  assert.equal(readLocation([{...project,sprint:''}],scopedDestination(project,'sprint-done')),null)
})

test('overview exposes a shared segmented progress strip and links a truncated personal preview',async()=>{
  const extra=Array.from({length:6},(_,i)=>({...issues[0],id:'SH-extra-'+i,title:'Extra '+i,project:project.key,status:'To Do',owner:'AK'}))
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {Overview}=await server.ssrLoadModule('/src/features/workspace/Overview.tsx')
    const {Workspace}=await server.ssrLoadModule('/src/features/workspace/Workspace.tsx')
    const html=renderToStaticMarkup(createElement(Overview,{project,issues:[...issues,...extra],assignee:'AK',openIssue:()=>{}}))
    assert.match(html,/class="sm-track" role="img"/)
    assert.equal((html.match(/class="ov-issue"/g)??[]).length,5)
    assert.match(html,/scope=project-open[^>]*>See all 10 in this project/)
    assert.match(html,/href="#\/SH\/my-work">My work across projects/)
    const work=renderToStaticMarkup(createElement(Workspace,{project,projects,page:'My work',issues,uid:'test',account:'Test',initials:'AK',rememberSearch:()=>{},readSearchHistory:()=>[],navigationGuard:{current:null},update:()=>{},signOut:()=>{},signingOut:false,error:''}))
    assert.match(work,/class="ws-project-key"/)
    assert.match(work,/Search all projects/)
    assert.doesNotMatch(work,/ws-overview-banner/)
    assert.match(work,/Find in this view/)
    const css=readFileSync(new URL('../src/features/workspace/sprintManagement.css',import.meta.url),'utf8')
    assert.match(css,/\.sm-track \[data-status="Done"\]/)
  }finally{await server.close()}
})
