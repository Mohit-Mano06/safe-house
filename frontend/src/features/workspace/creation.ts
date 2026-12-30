import type {Issue,Project} from '../../services/workspace/types.ts'
import {nextId} from './model.mjs'
import {sprintOptions} from './backlogRules.ts'

export const parentType:Record<string,string>={Mission:'Chapter',Challenge:'Mission',Quest:'Challenge'}
export const issueTypes=['Challenge','Mission','Chapter','Quest','Spike']
export const prompts:Record<string,string[]>={Mission:['Acceptance criteria'],Spike:['Question','Expected output']}

export function newIssue(p:Project,items:Issue[],page:string,parent?:Issue):Issue{
  return {id:nextId(items,p.key),project:p.key,title:'',notes:'',priority:'Medium',owner:'Unassigned',
    type:parent?'Quest':'Challenge',status:'To Do',parentId:parent?.id??null,storyPoints:null,
    sprintId:parent?parent.sprintId??null:page==='Board'?p.activeSprintId??null:null}
}

export function parentsFor(p:Project,items:Issue[],type:string){
  return items.filter(i=>i.project===p.key && i.type===parentType[type] && i.status!=='Done' &&
    (type!=='Quest'||!i.sprintId||sprintOptions(p).some(s=>s.id===i.sprintId)))
}

export function switchType(d:Issue,type:string):Issue{
  if(type===d.type)return d
  return {...d,type,parentId:null,storyPoints:type==='Chapter'?null:d.storyPoints,
    sprintId:type==='Chapter'||type==='Quest'||d.type==='Quest'?null:d.sprintId}
}

export function describe(d:Issue,answers:Record<string,string>){
  const extra=(prompts[d.type]??[]).map(label=>label+'\n'+(answers[label]??'').trim())
  return [d.notes,...extra].filter(Boolean).join('\n\n')
}

export function creationError(p:Project,items:Issue[],d:Issue,answers:Record<string,string>){
  if(items.some(i=>i.id===d.id))return 'This issue key is already in use. Start a new issue.'
  if(!issueTypes.includes(d.type)||d.status!=='To Do')return 'New issues must start in To Do with a valid type.'
  if(!d.title.trim()||d.title.length>255)return 'Enter a title of up to 255 characters.'
  if(d.owner!=='Unassigned'&&!p.team.includes(d.owner))return 'Choose a project member.'
  if(d.storyPoints!=null&&(!Number.isSafeInteger(d.storyPoints)||d.storyPoints<0))return 'Use whole, non-negative story points.'
  if(d.type==='Chapter'&&(d.sprintId||d.storyPoints!=null))return 'Chapters cannot have a sprint or points.'
  if(d.parentId||d.type==='Quest'){
    const parent=parentsFor(p,items,d.type).find(i=>i.id===d.parentId)
    if(!parent)return 'Choose an open '+(parentType[d.type]??'parent')+' in this project.'
    if(d.type==='Quest'&&parent.sprintId!==d.sprintId)return 'Use the parent sprint.'
  }
  for(const label of prompts[d.type]??[])if(!answers[label]?.trim())return 'Add '+label.toLowerCase()+'.'
  return ''
}
