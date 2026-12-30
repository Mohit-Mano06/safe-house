import type {Issue,Project} from '../../services/workspace/types.ts'
import {stages} from './model.mjs'

export const issueTypes=['Challenge','Mission','Chapter','Quest','Spike']
export const parentType:Record<string,string>={Mission:'Chapter',Challenge:'Mission',Quest:'Challenge'}
export const priorities=['High','Medium','Low']

export function fieldError(d:Issue,project?:Project){
  if(typeof d.title!=='string'||!d.title.trim()||d.title.trim().length>255)return 'Enter a title of up to 255 characters.'
  if(!issueTypes.includes(d.type))return 'Select a valid issue type.'
  if(!stages.includes(d.status))return 'Select a valid status.'
  if(!priorities.includes(d.priority))return 'Select a valid priority.'
  if(typeof d.notes!=='string')return 'Enter a valid description.'
  if(project&&d.owner!=='Unassigned'&&!project.team.includes(d.owner))return 'Choose a project member.'
  if(d.storyPoints!=null&&(!Number.isSafeInteger(d.storyPoints)||d.storyPoints<0))return 'Use whole, non-negative story points.'
  if(d.type==='Chapter'&&(d.sprintId!=null||d.storyPoints!=null))return 'Chapters cannot have a sprint or points.'
  return ''
}

// Traverse descendants rather than assuming imported intermediate statuses are
// consistent. A corrupt completed intermediate must not hide open descendants.
export function completionBlockers(items:Issue[],draft:Issue){
  const byParent=new Map<string,Issue[]>()
  for(const row of items)if(row.project===draft.project&&row.parentId){
    const group=byParent.get(row.parentId)??[]
    group.push(row);byParent.set(row.parentId,group)
  }
  const seen=new Set([draft.id]),pending=[...(byParent.get(draft.id)??[])],open:Issue[]=[]
  for(let i=0;i<pending.length;i++){
    const child=pending[i]
    if(seen.has(child.id))continue
    seen.add(child.id)
    if(child.status!=='Done')open.push(child)
    pending.push(...(byParent.get(child.id)??[]))
  }
  return open
}

export function sameIssue(a:Issue,b:Issue){
  return (Object.keys({...a,...b}) as (keyof Issue)[]).every(key=>Object.is(a[key],b[key]))
}
