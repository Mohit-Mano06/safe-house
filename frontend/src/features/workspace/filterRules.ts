import {hasProjectAccess,type Issue,type Project} from '../../services/workspace/types.ts'
import {activeId,boardIssues} from './model.mjs'
import {matchesTerms,searchTerms} from './textMatch.ts'
export {hasProjectAccess}

export type FilterView='Board'|'Backlog'|'Issues'|'My work'
export type IssueFilters={search:string;type:string;priority:string;status:string;owner:string;project:string;sprint:string;chapters:boolean}
export type FilterKey=keyof IssueFilters
export const defaultFilters=(view:FilterView):IssueFilters=>({
  search:'',type:'All types',priority:'All priorities',status:view==='Backlog'?'Open':'All statuses',
  owner:'Anyone',project:'All projects',sprint:'Any sprint',chapters:view!=='Backlog'
})
export const filterLabel:Record<FilterKey,string>={search:'Search',type:'Type',priority:'Priority',status:'Status',owner:'Assignee',project:'Project',sprint:'Sprint',chapters:'Chapters'}
export const filterKeys:FilterKey[]=['search','type','priority','status','owner','project','sprint','chapters']
export function changedFilters(view:FilterView,f:IssueFilters){
  const baseline=defaultFilters(view)
  return filterKeys.filter(key=>(key==='search'?f.search.trim():f[key])!==baseline[key])
}
export function clearFilter(view:FilterView,f:IssueFilters,key:FilterKey):IssueFilters{
  return {...f,[key]:defaultFilters(view)[key]}
}
export const sprintKey=(project:string,id:string)=>JSON.stringify([project,id])
export function issueMatcher(f:IssueFilters){
  const terms=searchTerms(f.search)
  return (i:Issue)=>matchesTerms(terms,i.id,i.title,i.notes)
    && (f.type==='All types'?i.type!=='Chapter'||f.chapters:i.type===f.type)
    && (f.status==='All statuses'||(f.status==='Open'?i.status!=='Done':i.status===f.status))
    && (f.priority==='All priorities'||i.priority===f.priority)
    && (f.owner==='Anyone'||i.owner===f.owner)
    && (f.project==='All projects'||i.project===f.project)
    && (f.sprint==='Any sprint'||(f.sprint==='Backlog'?i.sprintId==null:i.sprintId!=null&&sprintKey(i.project,i.sprintId)===f.sprint))
}
export const matchIssue=(i:Issue,f:IssueFilters)=>issueMatcher(f)(i)
export function issueScope(view:FilterView,project:Project,projects:Project[],items:Issue[],assignee:string):Issue[]{
  const allowed=new Set(projects.filter(hasProjectAccess).map(p=>p.key))
  const scoped=items.filter(i=>allowed.has(i.project)&&(view==='My work'?i.owner===assignee:i.project===project.key))
  if(view==='Board')return boardIssues(project,scoped)
  if(view==='Backlog')return scoped.filter(i=>i.sprintId==null)
  return scoped
}
export function sprintFilters(projects:Project[],issues:Issue[],includeProject:boolean){
  const names=new Map<string,string>()
  for(const p of projects.filter(hasProjectAccess)){
    const add=(id:string,name:string)=>names.set(sprintKey(p.key,id),(includeProject?p.key+' · ':'')+name)
    const active=activeId(p)
    if(active)add(active,p.sprint)
    for(const sprint of p.plannedSprints??[])if(sprint.id!==active)add(sprint.id,sprint.name)
    for(const issue of issues)if(issue.project===p.key&&issue.sprintId&&!names.has(sprintKey(p.key,issue.sprintId)))add(issue.sprintId,issue.sprintId)
  }
  return names
}

// A single source for the choices rendered by the toolbar and accepted when
// restoring preferences. A project selection restricts its sprint choices.
export function filterOptions(view:FilterView,project:Project,projects:Project[],issues:Issue[],assignee:string,selectedProject='All projects'){
  const board=view==='Board',backlog=view==='Backlog',mine=view==='My work'
  const allowed=projects.filter(hasProjectAccess)
  const scoped=allowed.filter(p=>mine?(selectedProject==='All projects'||p.key===selectedProject):p.key===project.key)
  const sprints=sprintFilters(scoped,issues,mine)
  return {
    type:['All types',...(!board?['Chapter']:[]),'Mission','Challenge','Quest','Spike'],
    priority:['All priorities','High','Medium','Low'],
    owner:mine?['Anyone']:['Anyone',...new Set([...project.team,...(board?[assignee]:[])].filter(x=>x&&x!=='Unassigned'&&x!=='Anyone')),'Unassigned'],
    status:board?['All statuses']:['All statuses','Open','To Do','In Progress','Done'],
    project:mine?['All projects',...allowed.map(p=>p.key)]:['All projects'],
    sprint:board||backlog?['Any sprint']:['Any sprint','Backlog',...sprints.keys()],
    sprints
  }
}
