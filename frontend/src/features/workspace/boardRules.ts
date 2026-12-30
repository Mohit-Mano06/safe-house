import {canWrite, type Issue, type Project} from '../../services/workspace/types.ts'
import {boardIssues, stages} from './model.mjs'
import {sprintOptions} from './backlogRules.ts'
import {completionBlockers,fieldError,parentType,sameIssue} from './issueValidation.ts'

type Result = {error:string; items:Issue[]}
export type SaveIntent={kind:'create'}|{kind:'edit';original:Issue}

// Shared by the drawer, drag and keyboard/touch actions. Never mutate the cache on rejection.
export function saveIssue(p:Project, items:Issue[], draft:Issue, fromBoard=false,intent?:SaveIntent):Result {
  const reject = (error:string) => ({error,items})
  if(!canWrite(p.role) || draft.project!==p.key) return reject('This project is read only.')
  const local=items.filter(i=>i.project===p.key)
  const old=local.find(i=>i.id===draft.id)
  if(intent?.kind==='create'&&old)return reject('This issue key is already in use. Start a new issue.')
  if(intent?.kind==='edit'&&(!old||!sameIssue(old,intent.original)))return reject('This issue changed since it was opened. Close and reopen it before saving.')
  if(fromBoard && (!old || !boardIssues(p,local).includes(old) || !stages.includes(draft.status)))
    return reject('This issue is outside the active sprint.')
  if(fromBoard&&old&&!sameIssue(old,{...draft,status:old.status}))return reject('This issue changed. Review the latest card and retry.')
  const invalid=fieldError(draft,p)
  if(invalid)return reject(invalid)
  if(!old&&draft.status!=='To Do')return reject('New issues must start in To Do.')
  if(old && old.type!==draft.type) return reject('Issue type cannot change after creation.')
  if(old && (old.parentId??null)!==(draft.parentId??null))return reject('Parent cannot change after creation.')
  const sprintId=draft.sprintId ?? null
  const backlog=sprintId===null
  if(!stages.includes(draft.status))return reject('Select a valid status.')
  if(old && (old.sprintId??null)!==sprintId)return reject('Use the backlog to change sprint assignment.')
  const closed=old&&sprintId!==null&&p.completedSprints?.some(s=>s.id===sprintId&&s.status==='completed')
  if(closed){
    if(old.status!=='Done'||draft.status!=='To Do'||!sameIssue(old,{...draft,status:old.status}))return reject('Completed sprint work is read only. Reopen it to the backlog first.')
    if(old.type==='Quest')return reject('Reopen the parent Challenge first.')
    const family=[old,...(old.type==='Challenge'?local.filter(i=>i.type==='Quest'&&i.parentId===old.id):[])]
    if(family.some(i=>i.status!=='Done'||i.sprintId!==sprintId))return reject('Check the completed Challenge family before reopening.')
    const seen=new Set([old.id])
    let parentId=old.parentId
    while(parentId){
      const parent=local.find(i=>i.id===parentId)
      if(!parent||seen.has(parent.id))return reject('Check the parent issue before reopening.')
      if(parent.status==='Done')return reject('Reopen '+parent.id+' first.')
      seen.add(parent.id);parentId=parent.parentId
    }
    const moved=family.map(i=>({...i,status:i===old?'To Do':i.status,sprintId:null,carriedDone:i!==old&&i.type==='Quest'?true:undefined}))
    return {error:'',items:[...items.filter(i=>!family.includes(i)),...moved]}
  }
  if(!backlog && !sprintOptions(p).some(s=>s.id===sprintId))
    return reject('This sprint is unavailable.')
  if(draft.parentId){
    const parent=local.find(i=>i.id===draft.parentId)
    if(!parent||parent.type!==parentType[draft.type])return reject('Choose a valid parent in this project.')
  }
  if(draft.type==='Quest'){
    const parent=local.find(i=>i.id===draft.parentId && i.type==='Challenge')
    if(!parent || (parent.sprintId??null)!==sprintId) return reject('A Quest must stay with its parent Challenge.')
  }
  if(draft.status==='Done' && completionBlockers(local,draft).length)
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
  const saved={...draft,title:draft.title.trim(),sprintId,...(old?.carriedDone&&draft.status!=="Done"?{carriedDone:undefined}:{})}
  if(!old) return {error:'',items:[saved,...items]}
  return {error:'',items:items.map(i=>i===old?saved:i)}
}
