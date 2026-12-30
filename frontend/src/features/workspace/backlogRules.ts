import {canWrite,type Issue,type Project} from '../../services/workspace/types.ts'

import {defaultFilters,matchIssue} from './filterRules.ts'
import {sortIssues} from './viewPreferences.ts'
import {activeId} from './model.mjs'
import {availablePlannedSprints} from './sprintRecords.ts'

export const defaults={...defaultFilters('Backlog'),sort:'Manual'}
export function sprintOptions(p:Project){
  const active=activeId(p)
  return [
    ...(active&&!p.completedSprints?.some(s=>s.id===active&&s.status==='completed') ? [{id:active,name:p.sprint,state:'Active'}]:[]),
    ...availablePlannedSprints(p).map(s=>({...s,state:'Planned'}))
  ]
}

// Snapshot the scope/status of the whole family shown in a confirmation.
export function scheduleKey(p:Project,items:Issue[],id:string){
  const local=items.filter(i=>i.project===p.key)
  const issue=local.find(i=>i.id===id)
  if(!issue)return ''
  const family=[issue,...(issue.type==='Challenge'?local.filter(i=>i.parentId===id&&i.type==='Quest'):[])]
  return JSON.stringify(family.map(i=>[i.id,i.type,i.parentId??null,i.sprintId??null,i.status]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))))
}

export function filterRows(rows:Issue[],f:typeof defaults){
  return sortIssues(rows.filter(i=>matchIssue(i,f)),f.sort)
}

// Array order models backlog_rank in the isolated demo. Validate the complete
// sequence (including hidden rows) before applying a single-anchor move.
export function orderKey(p:Project,items:Issue[]){
  return JSON.stringify(items.filter(i=>i.project===p.key&&i.sprintId==null).map(i=>i.id))
}
export function reorder(p:Project,items:Issue[],id:string,before:string,version:string){
  if(!canWrite(p.role))throw Error('This project is read only.')
  if(orderKey(p,items)!==version)throw Error('The backlog changed. Review the latest order and retry.')
  const rows=items.filter(i=>i.project===p.key&&i.sprintId==null)
  const source=rows.find(i=>i.id===id)
  if(!source||id===before)throw Error('Choose a different backlog position.')
  const rest=rows.filter(i=>i!==source)
  const index=before?rest.findIndex(i=>i.id===before):rest.length
  if(index<0)throw Error('Destination is no longer in this backlog.')
  rest.splice(index,0,source)
  let n=0
  return items.map(i=>i.project===p.key&&i.sprintId==null?rest[n++]:i)
}

export function scopeChange(p:Project,items:Issue[],id:string,target:string|null,expected?:string){
  if(!canWrite(p.role))throw Error('This project is read only.')
  const local=items.filter(i=>i.project===p.key)
  const issue=local.find(i=>i.id===id)
  if(!issue)throw Error('Issue unavailable.')
  if(expected!==undefined&&scheduleKey(p,items,id)!==expected)throw Error('The issue family changed. Review and retry.')
  const current=issue.sprintId??null
  const valid=(key:string|null)=>key===null||sprintOptions(p).some(s=>s.id===key)
  if(!valid(target)||!valid(current)||target===current)throw Error('Sprint unavailable.')
  if(issue.type==='Chapter')throw Error('Chapters stay in the backlog.')
  if(issue.type==='Quest')throw Error('Move parent '+issue.parentId+' instead.')
  if(issue.status==='Done')throw Error('Only open work can move.')
  const family=[issue,...(issue.type==='Challenge'?local.filter(i=>i.parentId===id&&i.type==='Quest'):[])]
  if(family.some(i=>(i.sprintId??null)!==current))throw Error('Check the sprint assignments for this family.')
  const moved=family.map(i=>({...i,sprintId:target}))
  return {family,items:[...items.filter(i=>!family.includes(i)),...moved]}
}
