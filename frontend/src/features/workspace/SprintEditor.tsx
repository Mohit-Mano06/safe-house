import {useLayoutEffect,useRef,useState} from 'react'
import {CalendarDays,Check,Plus,Target} from 'lucide-react'
import {Drawer} from './Drawer'
import {issueSubmitKey} from './keyboard'
import {canManageSprints,sprintDraftChanged,sprintFieldError,sprintFields,type SprintEditIntent,type SprintFields} from './sprintEditorRules'
import type {Project} from '@/services/workspace/types'
import './sprintEditor.css'

type Props={project:Project;intent:SprintEditIntent;close:()=>void;save:(fields:SprintFields)=>string|null;navigationGuardRef?:{current:((run:()=>void)=>void)|null}}
export function SprintEditor({project,intent,close,save,navigationGuardRef}:Props){
  const isNew=intent.kind==='create'
  const [initial]=useState(()=>sprintFields(intent.kind==='edit'?intent.original:undefined))
  const [fields,setFields]=useState(initial)
  const [problem,setProblem]=useState<{field:string;message:string}|null>(null)
  const [pending,setPending]=useState<{run:()=>void}|null>(null)
  const prompt=useRef<HTMLButtonElement>(null)
  const lastFocus=useRef<HTMLElement|null>(null)
  const saving=useRef(false)
  const dirty=sprintDraftChanged(initial,fields)
  const writable=canManageSprints(project)
  function change(key:keyof SprintFields,value:string){setFields(f=>({...f,[key]:value}));setProblem(null)}
  function resume(){setPending(null);requestAnimationFrame(()=>lastFocus.current?.focus())}
  function guard(run:()=>void){
    if(pending){resume();return}
    if(!dirty){run();return}
    lastFocus.current=document.activeElement as HTMLElement
    setPending({run})
  }
  useLayoutEffect(()=>{if(pending)prompt.current?.focus()},[pending])
  useLayoutEffect(()=>{
    if(!dirty)return
    function unload(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
    const route=(run:()=>void)=>{lastFocus.current=document.activeElement as HTMLElement;setPending({run})}
    if(navigationGuardRef)navigationGuardRef.current=route
    window.addEventListener('beforeunload',unload)
    return ()=>{window.removeEventListener('beforeunload',unload);if(navigationGuardRef?.current===route)navigationGuardRef.current=null}
  },[dirty,navigationGuardRef])
  const dateField=(key:'startDate'|'endDate',label:string)=><label className="se-field">
    <span>{label}</span><input name={key} aria-label={label} type="date" value={fields[key]} aria-invalid={problem?.field===key||undefined}
      aria-describedby={problem?.field===key?'se-error':undefined} onChange={e=>change(key,e.target.value)}/>
  </label>
  return <Drawer editor title={(isNew?'Create sprint':'Edit sprint')+' / '+project.name} close={close} beforeDismiss={guard}>{dismiss=>
    <form className="se-form" noValidate onKeyDown={e=>{
      if(issueSubmitKey(e.nativeEvent,'form')){e.preventDefault();if(!e.repeat&&!pending)e.currentTarget.requestSubmit()}
    }} onSubmit={e=>{
      e.preventDefault()
      if(!writable||pending||saving.current||(!isNew&&!dirty))return
      const invalidDate=Array.from(e.currentTarget.querySelectorAll<HTMLInputElement>('input[type=date]')).find(i=>i.validity.badInput)
      const invalid=invalidDate?{field:invalidDate.name,message:'Enter a valid date.'}:sprintFieldError(fields)
      if(invalid){setProblem(invalid);e.currentTarget.querySelector<HTMLElement>('[name="'+invalid.field+'"]')?.focus();return}
      saving.current=true
      const error=save(fields)
      if(error){saving.current=false;setProblem({field:'',message:error})}
    }}>
      <div className="drawer-body se-body" inert={!!pending||!writable}>
        <span className="sm-phase" data-phase="planned">Planned</span>
        <h2>{isNew?'Plan your next sprint':'Update sprint details'}</h2>
        <label className="se-field"><span>Sprint name <small>Required · 2–150 characters</small></span>
          <input name="name" aria-label="Sprint name" required maxLength={150} placeholder="e.g. Sprint 05" value={fields.name}
            aria-invalid={problem?.field==='name'||undefined} aria-describedby={problem?.field==='name'?'se-error':undefined} onChange={e=>change('name',e.target.value)}/>
        </label>
        <label className="se-field"><span><Target/>Sprint goal <small>Optional</small></span>
          <textarea name="goal" aria-label="Sprint goal" rows={4} placeholder="What should the team achieve?" value={fields.goal} onChange={e=>change('goal',e.target.value)}/>
        </label>
        <section className="se-dates" aria-label="Sprint dates">
          <div className="se-schedule-heading"><CalendarDays aria-hidden="true"/><strong>Schedule</strong><small>Optional</small></div>
          <div className="se-date-grid">{dateField('startDate','Start date')}{dateField('endDate','End date')}</div>
          <div className="se-date-footer"><span>Dates are planning targets, not automatic transitions.</span><button type="button" disabled={!fields.startDate&&!fields.endDate} onClick={()=>{setFields(f=>({...f,startDate:'',endDate:''}));setProblem(null)}}>Clear dates</button></div>
        </section>
        {isNew&&<p className="se-note">New sprints stay planned until explicitly started.</p>}
        {problem&&<p id="se-error" className="se-error" role="alert">{problem.message}</p>}
      </div>
      {!writable&&<p className="se-error" role="alert">This project does not allow sprint changes.</p>}
      {pending&&<div className="se-confirm" role="group" aria-label="Discard sprint changes">
        <strong>Discard unsaved changes?</strong><p>Your sprint changes have not been saved.</p>
        <div><button type="button" ref={prompt} onClick={resume}>Keep editing</button><button type="button" onClick={()=>{setPending(null);pending.run()}}>Discard changes</button></div>
      </div>}
      <div className="drawer-actions se-actions" inert={!!pending}>
        {!isNew&&!dirty?<span id="sprint-edit-hint">Make a change to save.</span>:<span className="se-shortcut">Ctrl / ⌘ + Enter</span>}<button type="button" onClick={dismiss}>Cancel</button>
        <button type="submit" aria-describedby={!isNew&&!dirty?"sprint-edit-hint":undefined} className="ws-primary" disabled={!writable||(!isNew&&!dirty)||!!pending}>{isNew?<Plus/>:<Check/>}{isNew?'Create sprint':'Save changes'}</button>
      </div>
    </form>}
  </Drawer>
}
