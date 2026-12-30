import {useMemo,useState} from 'react'
import {ArrowRight,ChevronRight,Eye,Folder,KeyRound,PanelLeft,PanelLeftClose,Search,ShieldCheck,UserRound,Users,UsersRound,X} from 'lucide-react'
import type {Issue,Project,Role} from '../../services/workspace/types'
import {Choice,Drawer} from './Drawer'
import {memberDirectory,roleLabel,rolePolicy,searchMembers,type DirectoryEntry} from './memberRules'
import {people} from '../projects/artworkTheme'
import {destination} from './model.mjs'
import './projectAccess.css'

function RoleBadge({role}:{role:Role|null}) {
  return <span className="pa-role" data-role={role??'unknown'}>{role==='Admin'?<ShieldCheck/>:role==='Viewer'?<Eye/>:<UserRound/>}{roleLabel(role)}</span>
}
function MemberAvatar({label}:{label:string}) {
  return <span className="pa-avatar" aria-hidden="true" style={{color:people[label.charCodeAt(0)%people.length]}}>{label.slice(0,3)}</span>
}
function Roles({role}:{role:Role|null}) {
  return <section className="pa-surface pa-roles" aria-labelledby="pa-roles-title">
    <h2 id="pa-roles-title"><ShieldCheck/> Project roles</h2>
    <p>Planned access policy. Membership changes require the backend.</p>
    {rolePolicy.map(item=><div className="pa-role-item" key={item.role}>
      <div><RoleBadge role={item.role}/>{role===item.role&&<small>Your demo role</small>}</div>
      <p>{item.description}</p>
    </div>)}
  </section>
}
type MembersProps={project:Project;issues:Issue[];open:(label:string)=>void}
export function ProjectMembers({project,issues,open}:MembersProps) {
  const [query,setQuery]=useState('')
  const directory=useMemo(()=>memberDirectory(project,issues),[project,issues])
  const shown=useMemo(()=>searchMembers(directory??[],query),[directory,query])
  return <div className="pa-layout">
    <section className="pa-surface pa-directory" aria-labelledby="pa-directory-title">
      <div className="pa-section-head"><div><h2 id="pa-directory-title"><UsersRound/> Team directory</h2><p>{directory===null?'Member data is unavailable.': 'Demo assignment directory; individual member roles are not provided.'}</p></div><div className="pa-current"><small>Your project role</small><RoleBadge role={project.role}/></div></div>
      {directory!==null&&<><div className="pa-toolbar"><label className="pa-search"><Search/><input aria-label="Search members" placeholder="Search members" value={query} onChange={e=>setQuery(e.target.value)} maxLength={150}/>{query&&<button type="button" aria-label="Clear member search" onClick={()=>setQuery('')}><X/></button>}</label><span role="status">{shown.length} of {directory.length} demo entries</span></div>
        {!!shown.length&&<div className="pa-table-head" aria-hidden="true"><span>Member label</span><span>Role</span><span>Open issues</span><span/></div>}
        <div className="pa-member-list">{shown.map(entry=><button className="pa-member-row" type="button" key={entry.label} data-member-label={entry.label} onClick={()=>open(entry.label)} aria-label={'Inspect demo member '+entry.label+', role not provided, '+entry.open.length+' open issues'}>
          <span className="pa-person"><MemberAvatar label={entry.label}/><strong>{entry.label}</strong></span><RoleBadge role={null}/><span className="pa-open-count">{entry.open.length}<small> open</small></span><ChevronRight/>
        </button>)}</div>
        {!shown.length&&<div className="pa-empty"><Users/><strong>{directory.length?'No matching members':'No demo members'}</strong><p>{directory.length?'Try a different member label.':'This demo project has no member entries.'}</p></div>}
      </>}
      {directory===null&&<div className="pa-empty"><Users/><strong>Roster unavailable</strong><p>The current API does not expose the project roster. No member count or assignments can be verified.</p></div>}
    </section>
    <Roles role={directory===null?null:project.role}/>
  </div>
}
export function MemberDetails({entry,project,close,openIssue,returnIssueId}:{entry:DirectoryEntry;project:Project;close:()=>void;openIssue:(issue:Issue)=>void;returnIssueId?:string|null}) {
  return <Drawer title="Member details" close={close}>{dismiss=><>
    <div className="drawer-body pa-detail">
      <div className="pa-detail-person"><MemberAvatar label={entry.label}/><div><h2>{entry.label}</h2><p>{project.name} · Demo member label</p></div></div>
      <div className="pa-detail-role"><span>Project role</span><RoleBadge role={null}/></div>
      <div className="pa-workload"><div><strong>{entry.open.length}</strong><small>Open issues</small></div><div><strong>{entry.done}</strong><small>Done issues</small></div></div>
      <h3>Assigned open work</h3>
      <p>Matching demo assignment labels in this project only.</p>
      {entry.open.map(issue=><button type="button" className="pa-issue-row" key={issue.id} data-return-focus={returnIssueId===issue.id?true:undefined} onClick={()=>openIssue(issue)}><span><small>{issue.id} · {issue.status}</small><strong>{issue.title}</strong></span><ArrowRight/></button>)}
      {!entry.open.length&&<p className="pa-no-work">No open issues for this label.</p>}
    </div>
    <div className="drawer-actions"><button type="button" data-return-focus={!entry.open.some(issue=>issue.id===returnIssueId)?true:undefined} onClick={dismiss}>Done</button></div>
  </>}</Drawer>
}
export function ProjectSettings({project,compact,setCompact}:{project:Project;compact:boolean;setCompact:(compact:boolean)=>void}) {
  return <div className="pa-layout pa-settings">
    <div className="pa-settings-main">
      <section className="pa-surface pa-card" aria-labelledby="pa-general-title">
        <h2 id="pa-general-title"><Folder/> General</h2><p>Project information is read-only in this version.</p>
        <dl className="pa-fields"><div><dt>Project name</dt><dd>{project.name}</dd></div><div><dt>Project key</dt><dd><span className="pa-key"><KeyRound/>{project.key}</span><small>Permanent identifier</small></dd></div><div><dt>Description</dt><dd>{project.description?.trim()||'No description provided'}</dd></div></dl>
      </section>
      <section className="pa-surface pa-card" aria-labelledby="pa-pref-title">
        <h2 id="pa-pref-title"><PanelLeft/> Workspace preferences</h2><p>Saved in this browser; applies across projects on desktop.</p>
        <div className="pa-preference"><div><strong>Sidebar layout</strong><small>Mobile navigation stays unchanged.</small></div><div className="pa-choice"><PanelLeftClose/><Choice label="Sidebar layout" value={compact?'Compact':'Expanded'} options={['Expanded','Compact']} change={value=>setCompact(value==='Compact')}/></div></div>
      </section>
    </div>
    <section className="pa-surface pa-card pa-access" aria-labelledby="pa-access-title">
      <h2 id="pa-access-title"><ShieldCheck/> Project access</h2><p>Your project role</p>
      <RoleBadge role={project.role}/>
      <p className="pa-access-note">Project membership is separate from SafeHouse account access. Shared settings and membership changes are not available yet.</p>
      <a className="pa-link" href={destination(project,'Members')}>View members and roles<ArrowRight/></a>
    </section>
  </div>
}
