import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {demoWorkspace} from '../src/services/workspace/demo.ts'
import {memberDirectory,searchMembers,roleLabel,rolePolicy,readSidebarPreference,saveSidebarPreference} from '../src/features/workspace/memberRules.ts'

test('demo directory uses assignment labels, only within the selected project; no inferred identities or roles',async()=>{
  const {projects,issues}=await demoWorkspace(), p=projects[0]
  const duplicate={...p,team:[...p.team,'AK','Unassigned','']}
  const directory=memberDirectory(duplicate,issues)
  assert.equal(directory.length,p.team.length)
  const ak=directory.find(m=>m.label==='AK')
  assert.deepEqual(ak.open,issues.filter(i=>i.project===p.key&&i.owner==='AK'&&i.status!=='Done'))
  assert.equal(ak.done,issues.filter(i=>i.project===p.key&&i.owner==='AK'&&i.status==='Done').length)
  assert.ok(!('role' in ak)&&!('userId' in ak)&&!('email' in ak))
  assert.deepEqual(searchMembers(directory,'  Ａｋ  '),[ak])
  assert.deepEqual(searchMembers(directory,'not a match'),[])
  assert.equal(memberDirectory({...p,id:'8aa3d942-2d78-4a91-aa87-2333ad027981'},issues),null)
  assert.deepEqual(memberDirectory({...p,team:[]},issues),[])
  assert.equal(roleLabel(null),'Not provided')
  assert.deepEqual(rolePolicy.map(r=>r.role),['Admin','Member','Viewer'])
})
test('sidebar preference is shared with existing desktop navigation, survives reload and fails safely when storage is unavailable',()=>{
  const values=new Map()
  const storage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)}
  assert.equal(readSidebarPreference(storage),false)
  saveSidebarPreference(true,storage)
  assert.equal(values.get('sh-sidebar'),'small')
  assert.equal(readSidebarPreference(storage),true)
  saveSidebarPreference(false,storage)
  assert.equal(readSidebarPreference(storage),false)
  const unavailable={getItem(){throw Error('denied')},setItem(){throw Error('denied')}}
  assert.equal(readSidebarPreference(unavailable),false)
  assert.doesNotThrow(()=>saveSidebarPreference(true,unavailable))
})
test('Members, settings and drawer render scoped demo data, unavailable roster and accessible controls without fake mutations',async()=>{
  const {projects,issues}=await demoWorkspace(),project=projects[0]
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {ProjectMembers,ProjectSettings,MemberDetails}=await server.ssrLoadModule('/src/features/workspace/ProjectAccess.tsx')
    const render=(Component,props)=>renderToStaticMarkup(createElement(Component,props))
    const members=render(ProjectMembers,{project,issues,open:()=>{}})
    assert.match(members,/Demo assignment directory/)
    assert.match(members,/Search members/)
    assert.match(members,/individual member roles are not provided/i)
    assert.doesNotMatch(members,/class="pa-member-row"[^>]*aria-label="[^"]*role not provided/i)
    assert.match(members,/Your demo role/)
    assert.doesNotMatch(members,/Invite member|Remove member|Change role/)
    const unavailable=render(ProjectMembers,{project:{...project,id:'api-id',role:null},issues})
    assert.match(unavailable,/Roster unavailable/)
    assert.doesNotMatch(unavailable,/0 of 0 demo entries|data-member-label/)
    const empty=render(ProjectMembers,{project:{...project,team:[]},issues})
    assert.match(empty,/No demo members/)
    for(const role of ['Admin','Member','Viewer',null]){
      const settings=render(ProjectSettings,{project:{...project,role},compact:true,setCompact:()=>{}})
      assert.match(settings,/Project name/)
      assert.match(settings,/Permanent identifier/)
      assert.match(settings,/Sidebar layout, Compact/)
      assert.match(settings,/View members and roles/)
      assert.match(settings,/Saved in this browser/)
      assert.doesNotMatch(settings,/Save changes|Delete project/)
    }
    const entry=memberDirectory(project,issues).find(m=>m.label==='AK')
    const issue=entry.open[0]
    const detail=render(MemberDetails,{project,entry,returnIssueId:issue.id,close:()=>{},openIssue:()=>{}})
    assert.match(detail,/Member details/)
    assert.match(detail,/Matching demo assignment labels/)
    assert.match(detail,/data-return-focus="true"/)
    assert.ok(detail.includes(issue.title))
    assert.doesNotMatch(detail,/TDE-4/)
  }finally{await server.close()}
})
