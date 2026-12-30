import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {sample} from '../src/services/mockProjects.ts'
import {seed,boardIssues} from '../src/features/workspace/model.mjs'

test('board markup has accessible lanes, role-specific actions, points and empty states',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try {
    const {SprintBoard}=await server.ssrLoadModule('/src/features/workspace/SprintBoard.tsx')
    const issues=seed(sample)
    function render(project,shown=boardIssues(project,issues),total=shown.length){
      return renderToStaticMarkup(createElement(SprintBoard,{project,issues,shown,total}))
    }
    const admin=render(sample[0])
    assert.equal(admin.match(/class="sb-lane"/g).length,3)
    assert.equal(admin.match(/data-movable="true"/g).length,9)
    assert.match(admin,/Move SH-134 to/)
    assert.match(admin,/0 story points/)
    assert.match(admin,/in SH-131/)
    assert.doesNotMatch(render(sample[3]),/data-movable="true"|Create issue in|Move TDE/)
    assert.match(render(sample[2]),/Open backlog/)
    assert.match(render(sample[0],[]),/Your sprint is empty/)
    assert.match(render(sample[0],[],9),/No issues match/)
    const {Backlog}=await server.ssrLoadModule('/src/features/workspace/Backlog.tsx')
    const {demoWorkspace}=await server.ssrLoadModule('/src/services/workspace/demo.ts')
    const data=await demoWorkspace()
    const list=project=>renderToStaticMarkup(createElement(Backlog,{project,issues:data.issues}))
    const backlog=list(sample[0])
    assert.match(backlog,/Sprint 04/)
    assert.match(backlog,/Reorder SH-123/)
    assert.match(backlog,/Move SH-122/)
    assert.doesNotMatch(backlog,/SH-124|SH-116/)
    assert.match(list(sample[2]),/No active sprint/)
    assert.match(list(sample[3]),/View only/)
    assert.doesNotMatch(list(sample[3]),/Move TDE|Reorder TDE|Create issue/)
    const {IssuePanel}=await server.ssrLoadModule('/src/features/workspace/IssuePanel.tsx')
    const panel=(id,overrides={})=>renderToStaticMarkup(createElement(IssuePanel,{
      issues,project:sample[0],draft:issues.find(issue=>issue.id===id),isNew:false,problem:'',...overrides
    }))
    assert.equal(admin.match(/Create issue in /g).length,1)
    assert.match(admin,/Create issue in To Do/)
    assert.match(panel('SH-131'),/Add Quest/)
    assert.doesNotMatch(panel('SH-127'),/Add Quest/)
    assert.match(panel('SH-129',{isNew:true}),/Acceptance criteria/)
    assert.match(panel('SH-132',{isNew:true}),/Expected output/)
    assert.doesNotMatch(panel('SH-124',{isNew:true}),/Story points|aria-label="Sprint"/)
    const child=panel('SH-130',{isNew:true})
    assert.match(child,/Choose Challenge/)
    assert.doesNotMatch(child,/aria-label="Sprint"|SH-127/)
    const quest=panel('SH-130')
    assert.match(quest,/Expand panel/)
    assert.match(panel('SH-130',{isNew:true}),/maxlength="255"/i)
    assert.match(quest,/SH-131/)
    assert.match(quest,/Sprint 03/)
    assert.match(quest,/Edit issue/)
    assert.doesNotMatch(quest,/Save changes/)
    assert.match(panel('SH-131'),/0 of 1 complete/)
    assert.match(panel('SH-131'),/SH-130/)
    assert.match(panel('SH-130',{previous:issues.find(i=>i.id==='SH-131')}),/Back to SH-131/)
    assert.match(panel('SH-129'),/>0<\/button>/)
    assert.doesNotMatch(panel('SH-124'),/Story points|>Sprint</)
    const viewer=panel('TDE-1',{project:sample[3]})
    assert.match(viewer,/View only/)
    assert.doesNotMatch(viewer,/Edit issue|<textarea|Add Quest/)
    assert.doesNotMatch(viewer,/Save changes|Create issue/)
    const create=panel('SH-129',{isNew:true,problem:'Invalid draft'})
    assert.match(create,/Create issue/)
    assert.match(create,/role="alert">Invalid draft/)
  } finally {await server.close()}
})
