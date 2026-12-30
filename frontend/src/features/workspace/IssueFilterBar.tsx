import {Search,SlidersHorizontal,X} from 'lucide-react'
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
      <label className="if-search"><Search/><input ref={search} type="search" aria-label={backlog?'Find backlog issues':'Search issues'} placeholder="Find issues" maxLength={300} value={f.search} onChange={e=>change({...f,search:e.target.value})}/></label>
      {control('type')}
      {control('priority')}
      {!mine&&control('owner')}
      {!board&&control('status')}
      {mine&&control('project',projectName)}
      {!board&&!backlog&&control('sprint',sprintName)}
      {board&&<button type="button" className="if-quick" aria-pressed={f.owner===assignee} onClick={()=>change({...f,owner:f.owner===assignee?'Anyone':assignee})}>Assigned to me</button>}
      {extras&&<div className="if-extras">{extras}</div>}
    </div>
    <div className="if-summary">
      <span className="if-count" role="status" aria-live="polite"><SlidersHorizontal/>{matched} of {total} {backlog?'backlog issues':'issues'}</span>
      {active.length>0&&<div className="if-chips" aria-label="Active filters">
        {active.map(key=><button type="button" key={key} className="if-chip" title={describe(key)}
          aria-label={'Remove '+filterLabel[key]+' filter'} onClick={()=>clear(clearFilter(view,f,key))}><span>{describe(key)}</span><X/></button>)}
        <button type="button" className="if-clear" onClick={()=>clear(defaultFilters(view))}>Clear all</button>
      </div>}
    </div>
  </div>
}
