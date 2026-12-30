import {canWrite, type Issue, type Project} from '../../services/workspace/types.ts'
import {boardIssues, stages} from './model.mjs'

type Result = {error:string; items:Issue[]}

// Shared by the drawer, drag and keyboard/touch actions. Never mutate the cache on rejection.
export function saveIssue(p:Project, items:Issue[], draft:Issue, fromBoard=false):Result {
  const reject = (error:string) => ({error,items})
  if(!canWrite(p.role) || draft.project!==p.key) return reject('This project is read only.')
  const local=items.filter(i=>i.project===p.key)
  const old=local.find(i=>i.id===draft.id)
  if(fromBoard && (!old || !boardIssues(p,local).includes(old) || !stages.includes(draft.status)))
    return reject('This issue is outside the active sprint.')
  if(old && old.type!==draft.type) return reject('Issue type cannot change after creation.')
  if(old && (old.parentId??null)!==(draft.parentId??null))return reject('Parent cannot change after creation.')
  const sprintId=draft.sprintId ?? null
  const backlog=sprintId===null
  if(!stages.includes(draft.status))return reject('Select a valid status.')
  if(old && old.sprintId!==sprintId)return reject('Use the backlog to change sprint assignment.')
  if(!backlog && sprintId!==p.activeSprintId && !p.plannedSprints?.some(s=>s.id===sprintId))
    return reject('This sprint is unavailable.')
  if(draft.type==='Chapter' && !backlog) return reject('Chapters belong in the backlog.')
  if(draft.type==='Quest'){
    const parent=local.find(i=>i.id===draft.parentId && i.type==='Challenge')
    if(!parent || parent.sprintId!==sprintId) return reject('A Quest must stay with its parent Challenge.')
  }
  if(draft.status==='Done' && local.some(i=>i.parentId===draft.id && i.status!=='Done'))
    return reject('Finish all child issues before completing '+draft.id+'.')
  const seen=new Set([draft.id])
  let next=draft.parentId
  while(next){
    const parent=local.find(i=>i.id===next)
    if(!parent || seen.has(parent.id)) return reject('Check the parent issue before saving.')
    if(draft.status!=='Done' && parent.status==='Done') return reject('Reopen '+parent.id+' first.')
    seen.add(parent.id)
    next=parent.parentId
  }
  const saved={...draft,sprintId}
  if(!old) return {error:'',items:[saved,...items]}
  return {error:'',items:items.map(i=>i===old?saved:i)}
}
