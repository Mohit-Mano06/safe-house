import type {Issue,Project,Role} from '../../services/workspace/types.ts'
import {matchesTerms,searchTerms} from './textMatch.ts'

export const rolePolicy:ReadonlyArray<{role:Role;description:string}>= [
  {role:'Admin',description:'Manage work, sprints, project details, member access and eligible issue deletion.'},
  {role:'Member',description:'Create and edit issues, assign work and manage sprints.'},
  {role:'Viewer',description:'View project work, backlog and sprints.'},
]
export const roleLabel=(role:Role|null|undefined)=>role??'Not provided'
export const isDemoProject=(project:Project)=>project.id==='demo-'+project.key
export type DirectoryEntry={label:string;open:Issue[];done:number}
export function memberDirectory(project:Project,issues:Issue[]):DirectoryEntry[]|null {
  if(!isDemoProject(project))return null
  const labels=[...new Set(project.team.filter(label=>label.trim()&&label!=='Unassigned'))]
  const assignments=new Map(labels.map(label=>[label,[] as Issue[]]))
  for(const issue of issues)if(issue.project===project.key)assignments.get(issue.owner)?.push(issue)
  return labels.sort((a,b)=>a.localeCompare(b)).map(label=>{
    const assigned=assignments.get(label)??[]
    return {label,open:assigned.filter(i=>i.status!=='Done'),done:assigned.filter(i=>i.status==='Done').length}
  })
}
export const searchMembers=(entries:DirectoryEntry[],query:string)=>entries.filter(entry=>matchesTerms(searchTerms(query),entry.label))
type SidebarStorage=Pick<Storage,'getItem'|'setItem'>
export function readSidebarPreference(storage?:SidebarStorage){try{return storage?.getItem('sh-sidebar')==='small'}catch{return false}}
export function saveSidebarPreference(compact:boolean,storage?:SidebarStorage){try{storage?.setItem('sh-sidebar',compact?'small':'wide')}catch{/* optional device preference */}}
