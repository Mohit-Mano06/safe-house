import test from 'node:test'
import assert from 'node:assert/strict'
import { QueryClient } from '@tanstack/react-query'
import { createWorkspaceApi } from '../src/services/workspace/api.ts'
import { demoQuery, apiQueries, retryRead } from '../src/services/workspace/queries.ts'
import { canWrite, WorkspaceError, workspaceMessage } from '../src/services/workspace/types.ts'

const id = n => '00000000-0000-4000-8000-' + String(n).padStart(12, '0')
const base = 'https://workspace.example.test/api/v1'
const project = {id:id(1),name:'Safe House',key:'SH',description:null,created_by:id(2)}
const issue = {id:id(3),project_id:id(1),title:'Review the picker',description:null,assignee_id:id(2),
  parent_id:null,sprint_id:id(4),status:'in_progress',issue_type:'mission',priority:'high',story_points:0}
const sprint = {id:id(4),project_id:id(1),status:'active',name:'Sprint 1',goal:null,start_date:null,end_date:null}
const make = handler => createWorkspaceApi(base,async()=>'fixture',async(url,options)=>{
  assert.equal(options.headers.Authorization,'Bearer fixture')
  assert.equal(options.redirect,'error')
  assert.equal(options.cache,'no-store')
  assert.equal(options.credentials,'omit')
  assert.ok(url.startsWith(base+'/'))
  return handler(new URL(url))
})
const fixture = (issues,sprints) => make(url=>Response.json(
  url.pathname.endsWith('/issues') ? issues : url.pathname.endsWith('/sprints') ? sprints : project))
test('demo cache persists edits within a session and isolates user and live data',async()=>{
  const client = new QueryClient()
  try {
    const first=demoQuery('a')
    const original=await client.fetchQuery(first)
    assert.ok(original.issues.length)
    client.setQueryData(first.queryKey,{...original,issues:[]})
    assert.equal((await client.fetchQuery(first)).issues.length,0)
    assert.ok((await client.fetchQuery(demoQuery('b'))).issues.length)
    assert.equal(client.getQueryData(apiQueries(make(()=>Response.json([])),'a').projects.queryKey),undefined)
  } finally {client.clear()}
})
test('plain arrays request another page at the exact limit and unknown roles never grant write access',async()=>{
  const offsets=[]
  const api=make(url=>{
    assert.equal(url.pathname,'/api/v1/projects/')
    assert.equal(url.searchParams.get('limit'),'100')
    offsets.push(url.searchParams.get('offset'))
    return Response.json(offsets.length===1 ? Array.from({length:100},(_,i)=>({...project,id:id(i),key:'P'+i})) : [])
  })
  const rows=await api.projects()
  assert.deepEqual(offsets,['0','100'])
  assert.equal(rows.length,100)
  assert.equal(rows[0].role,null)
  assert.equal(canWrite(rows[0].role),false)
  assert.equal(canWrite('Viewer'),false)
  assert.ok(canWrite('Admin') && canWrite('Member'))
})
test('future pagination envelope and roles map correctly',async()=>{
  const api=make(url=>{
    const offset=Number(url.searchParams.get('offset'))
    return Response.json({items:[{...project,id:id(offset),key:'P'+offset,role:offset?'viewer':'admin'}],limit:1,offset,total:2})
  })
  assert.deepEqual((await api.projects()).map(p=>p.role),['Admin','Viewer'])
})
test('overview separates sprint membership, backlog and assignee using UUIDs',async()=>{
  const api=fixture([issue,{...issue,id:id(5),sprint_id:null,status:'todo',assignee_id:null},
    {...issue,id:id(6),sprint_id:id(7),status:'done'},{...issue,id:id(8),sprint_id:null,issue_type:'chapter'},
    {...issue,id:id(9),sprint_id:id(10),assignee_id:null}],
    [sprint,{...sprint,id:id(7),status:'completed'},{...sprint,id:id(10),status:'planned'}])
  const data=await api.overview(id(1),id(2))
  assert.deepEqual(data.board.map(i=>i.id),[id(3)])
  assert.deepEqual(data.backlog.map(i=>i.id),[id(5)])
  assert.deepEqual(data.counts,[0,1,0])
  assert.equal(data.percent,0)
  assert.equal(data.board[0].status,'In Progress')
  assert.equal(data.board[0].storyPoints,0)
  assert.equal(data.board[0].priority,'High')
  assert.equal(data.mine.length,2)
  assert.equal((await fixture([],[]).overview(id(1),id(2))).activeSprint,null)
})
test('inconsistent responses do not produce partial totals',async()=>{
  for (const api of [fixture([issue],[]),fixture([{...issue,project_id:id(42)}],[sprint]),
    fixture([{...issue,status:'unknown'}],[sprint]),fixture([],[sprint,{...sprint,id:id(5)}])])
    await assert.rejects(api.overview(id(1),id(2)),WorkspaceError)
  for (const rows of [[project,project],{items:[],total:1,offset:0,limit:100},[{...project,id:'bad'}]])
    await assert.rejects(make(()=>Response.json(rows)).projects(),WorkspaceError)
})
test('rejects unsafe bases, absent tokens and aborted reads before requesting data',async()=>{
  for (const url of ['http://remote.example/api/v1','https://example.org/api/v1?debug=true','https://user@example.org/api/v1'])
    assert.throws(()=>createWorkspaceApi(url,async()=>''),WorkspaceError)
  const api=createWorkspaceApi(base,async()=>'',()=>assert.fail())
  await assert.rejects(api.projects(),{status:401})
  await assert.rejects(api.projects(AbortSignal.abort()),{name:'AbortError'})
  await assert.rejects(api.overview('../',id(1)),WorkspaceError)
})
test('live access failures never fall back to samples or disclose server text',async()=>{
  for(const status of [401,403,404,409,422,500,503]){
    const api=make(()=>Response.json({code:'failed',message:'private detail'},{status}))
    await assert.rejects(api.projects(),error=>{
      assert.equal(error.status,status)
      assert.equal(error.code,'failed')
      assert.equal(retryRead(0,error),[500,503].includes(status))
      assert.equal(retryRead(1,error),false)
      assert.ok(!workspaceMessage(error).includes('private detail'))
      return true
    })
  }
})
test('profile uses the backend identity and scoped query keys',async()=>{
  const api=make(url=>{
    assert.equal(url.pathname,'/api/v1/auth/me')
    return Response.json({id:id(2),email:null,display_name:null})
  })
  assert.equal((await api.profile()).id,id(2))
  const queries=apiQueries(api,'a')
  assert.notDeepEqual(queries.overview(id(1),id(2)).queryKey,queries.overview(id(3),id(2)).queryKey)
})

test('empty and absent sprints have distinct totals and no invented percentage',async()=>{
  const empty=await fixture([],[sprint]).overview(id(1),id(2))
  assert.equal(empty.total,0)
  assert.equal(empty.percent,null)
  assert.deepEqual(empty.counts,[0,0,0])
  const absent=await fixture([],[]).overview(id(1),id(2))
  assert.equal(absent.total,null)
  assert.equal(absent.counts,null)
})
test('a failed second page rejects the entire result',async()=>{
  const api=make(url=>url.searchParams.get('offset')==='0'
    ? Response.json(Array.from({length:100},(_,i)=>({...project,id:id(i),key:'P'+i})))
    : Response.json({code:'service_unavailable'},{status:503}))
  await assert.rejects(api.projects(),{status:503})
})
