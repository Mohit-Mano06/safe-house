import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {readFileSync} from 'node:fs'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {isEditableTarget,wrappedFocusIndex,searchNavigationKey,menuPlacement} from '../src/features/workspace/interactionRules.ts'
import {defaultFilters,issueMatcher,matchIssue,issueScope} from '../src/features/workspace/filterRules.ts'
import {pages} from '../src/features/workspace/model.mjs'

test('mobile focus loops both directions, and workspace shortcuts leave editable controls alone',()=>{
  assert.equal(wrappedFocusIndex(4,5,false),0)
  assert.equal(wrappedFocusIndex(0,5,true),4)
  assert.equal(wrappedFocusIndex(-1,5,true),4)
  assert.equal(wrappedFocusIndex(-1,5,false),0)
  assert.equal(wrappedFocusIndex(0,0,true),-1)
  for(const tagName of ['INPUT','TEXTAREA','SELECT'])assert.equal(isEditableTarget({tagName}),true)
  assert.equal(isEditableTarget({tagName:'DIV',isContentEditable:true}),true)
  assert.equal(isEditableTarget({tagName:'BUTTON'}),false)
  assert.equal(isEditableTarget(null),false)
  assert.equal(searchNavigationKey('Home'),false)
  assert.equal(searchNavigationKey('End'),false)
  assert.equal(searchNavigationKey('ArrowDown'),true)
  assert.equal(searchNavigationKey('ArrowUp'),true)
})
test('dropdowns choose the available side using their scroll region, not just the window',()=>{
  const bounds={left:10,right:310,top:70,bottom:460}
  const top=menuPlacement({left:25,right:145,top:85,bottom:119},bounds,9)
  assert.equal(top.above,false)
  assert.equal(top.alignRight,false)
  assert.equal(top.maxHeight,246)
  assert.ok(top.maxWidth<=270)
  const lowerRight=menuPlacement({left:200,right:295,top:392,bottom:428},bounds,9)
  assert.equal(lowerRight.above,true)
  assert.equal(lowerRight.alignRight,true)
  assert.ok(lowerRight.maxWidth<=285&&lowerRight.maxHeight<=246)
  const short=menuPlacement({left:12,right:150,top:100,bottom:140},{left:0,right:200,top:60,bottom:200},9)
  assert.equal(short.above,false)
  assert.equal(short.maxHeight,52)
})
test('compiled issue matcher retains same scoped filtering across all views and long/Unicode search',async()=>{
  const {projects,issues}=await demoWorkspace(),p=projects[0]
  for(const view of ['Board','Backlog','Issues','My work']){
    const scope=issueScope(view,p,projects,issues,'AK')
    for(const search of ['',' ＳＨ ','issue','unknown','x'.repeat(300)]){
      const filters={...defaultFilters(view),search}
      assert.deepEqual(scope.filter(issueMatcher(filters)),scope.filter(i=>matchIssue(i,filters)))
    }
  }
  const filter={...defaultFilters('Issues'),search:'SH-123'}
  assert.deepEqual(issues.filter(issueMatcher(filter)).map(i=>i.id),['SH-123'])
  assert.deepEqual(issues.filter(issueMatcher({...filter,priority:'Low'})),[])
})
test('all workspace routes render with navigation landmarks, mobile toggle semantics and long metadata',async()=>{
  const {projects,issues}=await demoWorkspace()
  const project={...projects[0],name:'LongProjectName'.repeat(10),description:'Long descriptions '.repeat(20)}
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {Workspace}=await server.ssrLoadModule('/src/features/workspace/Workspace.tsx')
    for(const page of pages){
      const html=renderToStaticMarkup(createElement(Workspace,{project,projects:[project,...projects.slice(1)],page,issues,update:()=>{},updateProjects:()=>{},updateWorkspace:()=>{},rememberSearch:()=>{},readSearchHistory:()=>[],navigationGuard:{current:null},uid:'demo',account:'Demo',initials:'AK',signOut:()=>{},signingOut:false,error:''}))
      assert.match(html,/id="workspace-navigation"/)
      assert.match(html,/aria-controls="workspace-navigation"/)
      assert.match(html,/aria-label="Open navigation" aria-expanded="false"/)
      assert.match(html,/aria-label="Workspace"/)
      assert.match(html,/class="ws-crumb"/)
      assert.match(html,/<h1 tabindex="-1">/i)
      if(page==='Board')assert.match(html,/aria-label="Sprint progress"/)
    }
  }finally{await server.close()}
  const css=readFileSync(new URL('../src/features/workspace/workspacePolish.css',import.meta.url),'utf8')
  assert.match(css,/@container \(max-width:640px\)/)
  assert.match(css,/prefers-reduced-transparency:reduce/)
  assert.match(css,/forced-colors:active/)
  assert.match(css,/pointer:coarse/)
  const workspace=readFileSync(new URL('../src/features/workspace/workspace.css',import.meta.url),'utf8')
  assert.doesNotMatch(workspace,/\.ws \*\{[^}]*transform:none!important/)
})
