import type {Issue,Project} from '../../services/workspace/types.ts'
import {completionBlockers,fieldError,sameIssue} from './issueValidation.ts'

export function relations(items:Issue[],draft:Issue){
  const local=items.filter(i=>i.project===draft.project&&i.id!==draft.id)
  const children=local.filter(i=>i.parentId===draft.id)
  const open=children.filter(i=>i.status!=='Done')
  return {parent:local.find(i=>i.id===draft.parentId),children,open,done:children.length-open.length}
}

export function changed(initial:Issue,draft:Issue,answers:Record<string,string>){
  return Object.values(answers).some(Boolean)||!sameIssue(initial,draft)
}

export function editorError(d:Issue,items:Issue[],project?:Project){
  const error=fieldError(d,project)
  if(error)return error
  const open=d.status==='Done'?completionBlockers(items,d):[]
  if(d.status==='Done'&&open.length)return 'Finish '+open.map(i=>i.id).join(', ')+' before completing '+d.id+'.'
  return ''
}
