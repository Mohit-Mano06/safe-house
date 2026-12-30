import type {Issue,Project} from '../../services/workspace/types.ts'
import {completionBlockers,fieldError,parentType} from './issueValidation.ts'

// A project must not enter a sprint state that it cannot later exit.
// Validate the same scope at both transitions, including ancestors and Quest families.
export function sprintScopeError(project:Project,issues:Issue[],id:string){
  const local=issues.filter(i=>i.project===project.key)
  const scope=local.filter(i=>i.sprintId===id)
  const byId=new Map(local.map(i=>[i.id,i]))
  if(byId.size!==local.length||scope.some(i=>fieldError(i)))return 'Review invalid or duplicate issues in the sprint scope.'
  for(const i of scope){
    if(i.type==='Quest'&&(!i.parentId||byId.get(i.parentId)?.type!=='Challenge'||byId.get(i.parentId)?.sprintId!==id))return 'A Quest must share the sprint of its parent Challenge.'
    if(i.type==='Challenge'&&local.some(q=>q.type==='Quest'&&q.parentId===i.id&&q.sprintId!==id))return 'A Challenge and its Quests must share the same sprint.'
    if(i.status==='Done'&&completionBlockers(local,i).length)return 'Complete or reopen parents with unfinished descendants before changing this sprint.'
    const seen=new Set([i.id])
    let child=i
    while(child.parentId){
      const parent=byId.get(child.parentId)
      if(!parent||parent.type!==parentType[child.type]||seen.has(parent.id))return 'Review the parent hierarchy before changing this sprint.'
      if(i.status!=='Done'&&parent.status==='Done')return 'Reopen '+parent.id+' before changing this sprint.'
      seen.add(parent.id)
      child=parent
    }
  }
  return null
}
