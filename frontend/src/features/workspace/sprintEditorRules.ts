import {canWrite,type Project} from '../../services/workspace/types.ts'
import {activeId} from './model.mjs'

export type SprintFields={name:string;goal:string;startDate:string;endDate:string}
export type PlannedSprint=NonNullable<Project['plannedSprints']>[number]
export type SprintEditIntent={kind:'create';id:string}|{kind:'edit';original:PlannedSprint}
export const canManageSprints=(project:Project)=>project.id.startsWith('demo-')&&canWrite(project.role)

function dateOnly(date:Date){
  return [date.getFullYear().toString().padStart(4,'0'),(date.getMonth()+1).toString().padStart(2,'0'),date.getDate().toString().padStart(2,'0')].join('-')
}
function inputDate(value?:string|null){
  if(!value)return ''
  const parsed=new Date(value)
  return Number.isFinite(parsed.getTime())?parsed.toISOString().slice(0,10):''
}
export function sprintFields(original?:PlannedSprint,now=new Date()):SprintFields{
  if(original)return {name:original.name,goal:original.goal??'',startDate:inputDate(original.startDate),endDate:inputDate(original.endDate)}
  const end=new Date(now)
  end.setDate(end.getDate()+14)
  return {name:'',goal:'',startDate:dateOnly(now),endDate:dateOnly(end)}
}
export function sprintDraftChanged(a:SprintFields,b:SprintFields){
  return (Object.keys(a) as (keyof SprintFields)[]).some(key=>a[key]!==b[key])
}
function validDate(value:string){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value.startsWith('0000'))return false
  const date=new Date(value+'T00:00:00.000Z')
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value
}
export function sprintFieldError(fields:SprintFields){
  const length=[...fields.name.trim()].length
  if(length<2||length>150)return {field:'name',message:'Enter a sprint name between 2 and 150 characters.'}
  if(fields.startDate&&!validDate(fields.startDate))return {field:'startDate',message:'Enter a valid start date.'}
  if(fields.endDate&&!validDate(fields.endDate))return {field:'endDate',message:'Enter a valid end date.'}
  if(fields.startDate&&fields.endDate&&fields.endDate<fields.startDate)return {field:'endDate',message:'End date cannot be before the start date.'}
  return null
}
function dateValue(value:string,previous?:string|null){
  if(!value)return null
  return value===inputDate(previous)?previous!:value+'T00:00:00.000Z'
}
function signature(s:PlannedSprint){
  return JSON.stringify([s.id,s.name,s.goal??null,s.startDate??null,s.endDate??null])
}
// Demo-only mutation. Recheck project/role/state and metadata at submit.
// No issue rows, sprint status, active ID, or completed history are changed.
export function saveSprintMetadata(projects:Project[],projectId:string,fields:SprintFields,intent:SprintEditIntent):
  {projects:Project[];id:string;error:null}|{projects:Project[];id:null;error:string}{
  const fail=(error:string)=>({projects,id:null,error})
  const project=projects.find(p=>p.id===projectId)
  if(!project||!canManageSprints(project))return fail('This project does not allow sprint changes.')
  const invalid=sprintFieldError(fields)
  if(invalid)return fail(invalid.message)
  const planned=project.plannedSprints??[]
  const id=intent.kind==='create'?intent.id:intent.original.id
  if(!id)return fail('Sprint identifier unavailable. Try again.')
  const existing=planned.find(s=>s.id===id)
  if(id===activeId(project)||project.completedSprints?.some(s=>s.id===id))return fail('Only planned sprints can be edited.')
  if(intent.kind==='create'){
    if(projects.some(p=>activeId(p)===id||p.plannedSprints?.some(s=>s.id===id)||p.completedSprints?.some(s=>s.id===id)))return fail('Sprint identifier already exists. Try again.')
  }else if(!existing||planned.filter(s=>s.id===id).length!==1||signature(existing)!==signature(intent.original)){
    return fail('This sprint changed or is no longer planned. Close and reopen it to review.')
  }
  const next:PlannedSprint={id,name:fields.name.trim(),goal:fields.goal.trim()||null,startDate:dateValue(fields.startDate,existing?.startDate),endDate:dateValue(fields.endDate,existing?.endDate)}
  if(next.startDate&&next.endDate&&Date.parse(next.endDate)<Date.parse(next.startDate))return fail('End date cannot be before the start date.')
  return {projects:projects.map(p=>p===project?{...p,plannedSprints:intent.kind==='create'?[...planned,next]:planned.map(s=>s===existing?next:s)}:p),id,error:null}
}
