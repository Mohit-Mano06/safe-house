import {hasProjectAccess,type Issue,type Project} from '../../services/workspace/types.ts'
import {normalizeText as normalize,searchTerms} from './textMatch.ts'
export {nextOptionIndex as nextSearchIndex} from './keyboard.ts'

export type SearchRef={kind:'project';project:string}|{kind:'issue';project:string;id:string}
export type SearchHit={ref:SearchRef;project:Project;issue?:Issue}
export const refKey=(ref:SearchRef)=>JSON.stringify(ref.kind==='project'?['p',ref.project]:['i',ref.project,ref.id])
export function rememberSearch(history:SearchRef[],ref:SearchRef){
  return [ref,...history.filter(item=>refKey(item)!==refKey(ref))].slice(0,20)
}
export function searchWorkspace(projects:Project[],issues:Issue[],raw:string,history:SearchRef[],current:string){
  const accessible=new Map(projects.filter(hasProjectAccess).map(p=>[p.key,p]))
  const hits:SearchHit[]=[...accessible.values()].map(project=>({ref:{kind:'project',project:project.key},project}))
  for(const issue of issues){
    const project=accessible.get(issue.project)
    if(project)hits.push({ref:{kind:'issue',project:project.key,id:issue.id},project,issue})
  }
  const query=normalize(raw)
  if(!query){
    const byKey=new Map(hits.map(hit=>[refKey(hit.ref),hit]))
    const recentKeys=[...new Set(history.map(refKey))]
    const recent=recentKeys.map(key=>byKey.get(key)).filter((hit):hit is SearchHit=>!!hit).slice(0,8)
    const seen=new Set(recent.map(hit=>refKey(hit.ref)))
    const suggested=hits.filter(hit=>!hit.issue&&!seen.has(refKey(hit.ref)))
      .sort((a,b)=>Number(b.project.key===current)-Number(a.project.key===current))
    return {recent,results:suggested,total:suggested.length}
  }
  const tokens=searchTerms(query)
  const ranked=hits.flatMap(hit=>{
    const id=normalize(hit.issue?.id??hit.project.key)
    const title=normalize(hit.issue?.title??hit.project.name)
    const notes=normalize(hit.issue?.notes??hit.project.description??'')
    const context=normalize(hit.project.name+' '+hit.project.key)
    if(!tokens.every(token=>[id,title,notes,context].some(field=>field.includes(token))))return []
    const score=id===query?100:id.startsWith(query)?80:title===query?75:title.startsWith(query)?65:title.includes(query)?50:
      tokens.every(token=>title.includes(token)||id.includes(token))?40:20
    return [{hit,score}]
  }).sort((a,b)=>b.score-a.score||Number(b.hit.project.key===current)-Number(a.hit.project.key===current)||
    (a.hit.issue?.id??a.hit.project.key).localeCompare(b.hit.issue?.id??b.hit.project.key,undefined,{numeric:true}))
  return {recent:[],results:ranked.slice(0,40).map(row=>row.hit),total:ranked.length}
}
