import type {Issue,Project} from '../../services/workspace/types.ts'
import {defaultFilters,filterOptions,sprintKey,type FilterView,type IssueFilters} from './filterRules.ts'
import {activeId,scopeStatus} from './model.mjs'

export const sortOptions:Record<FilterView,string[]>={
  Board:['Board order','Priority','Newest','Title A–Z'],
  Backlog:['Manual','Priority','Newest','Title A–Z'],
  Issues:['Issue order','Priority','Newest','Title A–Z','Status'],
  'My work':['Issue order','Priority','Newest','Title A–Z','Status']
}
export const sortLabel=(value:string)=>value==='Newest'?'Key descending':value
export type ViewPreferences={filters:IssueFilters;sort:string;compact:boolean}
export type PreferenceContext={view:FilterView;project:Project;projects:Project[];issues:Issue[];assignee:string}
type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>
export const defaultView=(view:FilterView):ViewPreferences=>({filters:defaultFilters(view),sort:sortOptions[view][0],compact:false})
export const preferenceKey=(uid:string,projectId:string,view:FilterView)=>'sh-view-v1:'+JSON.stringify([uid,view==='My work'?'all-projects':projectId,view])
const record=(value:unknown):Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{}
const choice=(value:unknown,options:string[],fallback:string)=>typeof value==='string'&&options.includes(value)?value:fallback

// Restore only values that the current view and current membership actually offer.
export function normalizeView(value:unknown,ctx:PreferenceContext):ViewPreferences{
  const {view,project,projects,issues,assignee}=ctx
  const base=defaultView(view),raw=record(value),f=record(raw.filters)
  const initial=filterOptions(view,project,projects,issues,assignee)
  const selectedProject=choice(f.project,initial.project,base.filters.project)
  const options=selectedProject==='All projects'?initial:filterOptions(view,project,projects,issues,assignee,selectedProject)
  const filters={...base.filters,
    search:typeof f.search==='string'?f.search.slice(0,300):'',
    type:choice(f.type,options.type,base.filters.type),
    priority:choice(f.priority,options.priority,base.filters.priority),
    owner:choice(f.owner,options.owner,base.filters.owner),
    status:choice(f.status,options.status,base.filters.status),
    project:selectedProject,
    sprint:choice(f.sprint,options.sprint,base.filters.sprint),
    chapters:view==='Backlog'&&typeof f.chapters==='boolean'?f.chapters:base.filters.chapters
  }
  return {filters,sort:choice(raw.sort,sortOptions[view],base.sort),compact:raw.compact===true}
}
// Overview links are temporary, shareable hash routes. Keep saved sort/density,
 // but use the exact linked filter set and never overwrite the normal view.
export function scopedView(saved:ViewPreferences,ctx:PreferenceContext,scope:string):ViewPreferences{
  const filters=defaultFilters(ctx.view)
  if(ctx.view==='My work'&&scope==='project-open'){
    filters.project=ctx.project.key
    filters.status='Open'
  }else if(ctx.view==='Issues'){
    const status=scopeStatus(scope),id=activeId(ctx.project)
    if(status&&id){filters.status=status;filters.sprint=sprintKey(ctx.project.key,id)}
  }
  return normalizeView({...saved,filters},ctx)
}
function read(storage:StorageLike|undefined,key:string){try{return storage?.getItem(key)??null}catch{return null}}
export function loadView(key:string,ctx:PreferenceContext,device?:StorageLike,tab?:StorageLike){
  let saved:Record<string,unknown>={}
  try{saved=record(JSON.parse(read(device,key)??'null'))}catch{/* corrupt or obsolete value */}
  return normalizeView({...saved,filters:{...record(saved.filters),search:read(tab,key)??''}},ctx)
}
export function saveView(key:string,value:ViewPreferences,device?:StorageLike,tab?:StorageLike){
  const {search,...filters}=value.filters
  try{device?.setItem(key,JSON.stringify({...value,filters}))}catch{/* storage blocked or full */}
  try{if(search)tab?.setItem(key,search);else tab?.removeItem(key)}catch{/* optional session preference */}
}
export function resetView(key:string,device?:StorageLike,tab?:StorageLike){
  for(const storage of [device,tab])try{storage?.removeItem(key)}catch{/* optional persistence */}
}
export function browserStorage(kind:'localStorage'|'sessionStorage'){
  try{return typeof window==='undefined'?undefined:window[kind]}catch{return undefined}
}
const priorities=['High','Medium','Low'],statuses=['To Do','In Progress','Done']
const order=(values:string[],value:string)=>values.includes(value)?values.indexOf(value):values.length
export function sortIssues(rows:Issue[],sort:string){
  const result=[...rows]
  const compareKey=(a:Issue,b:Issue)=>a.id.localeCompare(b.id,'en',{numeric:true})||a.project.localeCompare(b.project)
  if(sort==='Priority')result.sort((a,b)=>order(priorities,a.priority)-order(priorities,b.priority))
  // No created timestamp on the current demo Issue shape. Label this as key order.
  if(sort==='Newest')result.sort((a,b)=>compareKey(b,a))
  if(sort==='Title A–Z')result.sort((a,b)=>a.title.localeCompare(b.title,'en',{sensitivity:'base'})||compareKey(a,b))
  if(sort==='Status')result.sort((a,b)=>order(statuses,a.status)-order(statuses,b.status))
  return result
}
