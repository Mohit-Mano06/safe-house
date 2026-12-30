import type {Issue} from '../../services/workspace/types.ts'

export function relations(items:Issue[],draft:Issue){
  const local=items.filter(i=>i.project===draft.project&&i.id!==draft.id)
  const children=local.filter(i=>i.parentId===draft.id)
  const open=children.filter(i=>i.status!=='Done')
  return {parent:local.find(i=>i.id===draft.parentId),children,open,done:children.length-open.length}
}

export function changed(initial:Issue,draft:Issue,answers:Record<string,string>){
  return Object.values(answers).some(Boolean)||
    (Object.keys({...initial,...draft}) as (keyof Issue)[]).some(k=>initial[k]!==draft[k])
}

export function editorError(d:Issue,items:Issue[]){
  if(!d.title.trim()||d.title.length>255)return 'Enter a title of up to 255 characters.'
  if(d.storyPoints!=null&&(!Number.isSafeInteger(d.storyPoints)||d.storyPoints<0))return 'Use whole, non-negative story points.'
  const {open}=relations(items,d)
  if(d.status==='Done'&&open.length)return 'Finish '+open.map(i=>i.id).join(', ')+' before completing '+d.id+'.'
  return ''
}
