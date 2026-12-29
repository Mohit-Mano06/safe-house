import {canWrite,type Issue,type Project} from '../../services/workspace/types.ts'

export const defaults={search:'',type:'All types',priority:'All priorities',status:'Open',owner:'Anyone',sort:'Manual',chapters:false}
export function sprintOptions(p:Project){
  return [
    ...(p.activeSprintId && p.sprint ? [{id:p.activeSprintId,name:p.sprint,state:'Active'}]:[]),
    ...(p.plannedSprints??[]).map(s=>({...s,state:'Planned'}))
  ]
}

export function filterRows(rows:Issue[],f:typeof defaults){
  const q=f.search.trim().toLowerCase()
  const result=rows.filter(i=>
    (i.id+' '+i.title).toLowerCase().includes(q) &&
    (f.type==='All types'?i.type!=='Chapter'||f.chapters:i.type===f.type) &&
    (f.status==='All statuses'||(f.status==='Open'?i.status!=='Done':i.status===f.status)) &&
    (f.priority==='All priorities'||i.priority===f.priority) &&
    (f.owner==='Anyone'||i.owner===f.owner))
  const weight=['High','Medium','Low']
  if(f.sort==='Priority')result.sort((a,b)=>weight.indexOf(a.priority)-weight.indexOf(b.priority))
  if(f.sort==='Newest')result.sort((a,b)=>b.id.localeCompare(a.id,'en',{numeric:true}))
  return result
}

// Array order models backlog_rank in the isolated demo. Validate the complete
// sequence (including hidden rows) before applying a single-anchor move.
export function orderKey(p:Project,items:Issue[]){
  return JSON.stringify(items.filter(i=>i.project===p.key&&i.sprintId===null).map(i=>i.id))
}
export function reorder(p:Project,items:Issue[],id:string,before:string,version:string){
  if(!canWrite(p.role))throw Error('This project is read only.')
  if(orderKey(p,items)!==version)throw Error('The backlog changed. Review the latest order and retry.')
  const rows=items.filter(i=>i.project===p.key&&i.sprintId===null)
  const source=rows.find(i=>i.id===id)
  if(!source||id===before)throw Error('Choose a different backlog position.')
  const rest=rows.filter(i=>i!==source)
  const index=before?rest.findIndex(i=>i.id===before):rest.length
  if(index<0)throw Error('Destination is no longer in this backlog.')
  rest.splice(index,0,source)
  let n=0
  return items.map(i=>i.project===p.key&&i.sprintId===null?rest[n++]:i)
}

export function scopeChange(p:Project,items:Issue[],id:string,target:string|null){
  if(!canWrite(p.role))throw Error('This project is read only.')
  const local=items.filter(i=>i.project===p.key)
  const issue=local.find(i=>i.id===id)
  if(!issue)throw Error('Issue unavailable.')
  const valid=(key:string|null|undefined)=>key===null||sprintOptions(p).some(s=>s.id===key)
  if(!valid(target)||!valid(issue.sprintId)||target===issue.sprintId)throw Error('Sprint unavailable.')
  if(issue.type==='Chapter')throw Error('Chapters stay in the backlog.')
  if(issue.type==='Quest')throw Error('Move parent '+issue.parentId+' instead.')
  if(issue.status==='Done')throw Error('Only open work can move.')
  const family=[issue,...(issue.type==='Challenge'?local.filter(i=>i.parentId===id&&i.type==='Quest'):[])]
  if(family.some(i=>i.sprintId!==issue.sprintId))throw Error('Check the sprint assignments for this family.')
  const moved=family.map(i=>({...i,sprintId:target}))
  return {family,items:[...items.filter(i=>!family.includes(i)),...moved]}
}
