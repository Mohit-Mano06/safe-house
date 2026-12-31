import {ChevronDown,Search,SlidersHorizontal,X} from 'lucide-react'
import {useRef,type ReactNode} from 'react'
import type {Issue,Project} from '@/services/workspace/types'
import {Choice} from './Drawer'
import {changedFilters,clearFilter,defaultFilters,filterLabel,filterOptions,hasProjectAccess,type FilterKey,type FilterView,type IssueFilters} from './filterRules'
import './issueFilters.css'

type Props={view:FilterView;project:Project;projects:Project[];issues:Issue[];assignee:string;value:IssueFilters;change:(value:IssueFilters)=>void;matched:number;total:number;extras?:ReactNode}
export function IssueFilterBar({view,project,projects,issues,assignee,value:f,change,matched,total,extras}:Props){
  const board=view==='Board',backlog=view==='Backlog',mine=view==='My work'
  const allowed=projects.filter(hasProjectAccess)
  const options=filterOptions(view,project,projects,issues,assignee,f.project)
  const search=useRef<HTMLInputElement>(null)
  const active=changedFilters(view,f)
  const more=useRef<HTMLDetailsElement>(null)
  const secondary:FilterKey[]=board?['type','priority','owner']:backlog?['type','priority','owner']:mine?['type','priority','sprint','status']:['type','priority','owner','sprint']
  const moreCount=active.filter(key=>secondary.includes(key)).length
  const projectName=(key:string)=>allowed.find(p=>p.key===key)?.name??key
  const sprintName=(key:string)=>options.sprints.get(key)??key
  function describe(key:FilterKey){
    const v=f[key]
    if(key==='chapters')return 'Show chapters'
    if(key==='project')return projectName(String(v))
    if(key==='sprint')return sprintName(String(v))
    return filterLabel[key]+': '+String(v)
  }
  function control(key:'type'|'priority'|'status'|'owner'|'project'|'sprint',display?:(v:string)=>string){
    return <Choice label={key==='type'?'Issue type':filterLabel[key]} options={options[key]} value={f[key]}
      display={display} change={v=>change({...f,[key]:v})}/>
  }
  function clear(next:IssueFilters){search.current?.focus({preventScroll:true});change(next)}
  return <div className="if-bar" aria-label={backlog?'Backlog filters':'Issue filters'}>
    <div className="ws-tools if-controls">
      <label className="if-search"><Search/><input ref={search} type="search" aria-label={backlog?'Find backlog issues':'Search issues'} placeholder="Find in this view" maxLength={300} value={f.search} onChange={e=>change({...f,search:e.target.value})}/></label>
      {!board&&!mine&&control('status')}
      {mine&&control('project',projectName)}
      {board&&<button type="button" className="if-quick" aria-pressed={f.owner===assignee} onClick={()=>change({...f,owner:f.owner===assignee?'Anyone':assignee})}>Assigned to me</button>}
      <details name="workspace-toolbar" className="if-disclosure" ref={more} onKeyDown={e=>{
        if(e.key==='Escape'&&!e.defaultPrevented&&more.current?.open){e.preventDefault();more.current.open=false;more.current.querySelector('summary')?.focus()}
      }}>
        <summary><SlidersHorizontal/>Filter{moreCount>0&&<span className="if-badge">{moreCount}</span>}<ChevronDown/></summary>
        <div className="if-popover">
          <span className="if-menu-label">Filter by</span>
          {control('type')}
          {control('priority')}
          {!mine&&control('owner')}
          {mine&&control('status')}
          {!board&&!backlog&&control('sprint',sprintName)}
        </div>
      </details>
      {extras&&<div className="if-extras">{extras}</div>}
    </div>
    <div className="if-summary">
      <span className="if-count" role="status" aria-live="polite"><SlidersHorizontal/>{matched} of {total} {backlog?'backlog issues':'issues'}</span>
      {active.length>0&&<div className="if-chips" aria-label="Active filters">
        {active.map(key=><button type="button" key={key} className="if-chip" title={describe(key)}
          aria-label={'Remove '+filterLabel[key]+' filter'} onClick={()=>clear(clearFilter(view,f,key))}><span>{describe(key)}</span><X/></button>)}
        <button type="button" className="if-clear" onClick={()=>clear(defaultFilters(view))}>Clear filters</button>
      </div>}
    </div>
  </div>
}
