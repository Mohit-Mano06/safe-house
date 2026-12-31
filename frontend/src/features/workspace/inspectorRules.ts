import type {Issue} from '../../services/workspace/types.ts'

export const inspectorViewport='(min-width: 1200px)'
export function inspectorEligible(page:string,wide:boolean,isNew:boolean){
  return wide&&!isNew&&(page==='Issues'||page==='My work')
}
// Use a project-qualified identity. Never infer neighbors from an unfiltered array.
export function inspectorPosition(shown:Issue[],selected:Issue|null){
  const index=selected?shown.findIndex(i=>i.project===selected.project&&i.id===selected.id):-1
  return {index,previous:index>0?shown[index-1]:null,next:index>=0&&index<shown.length-1?shown[index+1]:null}
}
