import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {AlignLeft,CalendarDays,Check,CircleDot,GitBranch,Layers,Plus,Signal,SquareStack,UserRound} from 'lucide-react'
import {canWrite,type Issue,type Project} from '@/services/workspace/types'
import {Choice,Drawer} from './Drawer'
import {sprintOptions} from './backlogRules'
import {newIssue,creationError,describe,issueTypes,parentType,parentsFor,prompts,switchType} from './creation'
import {changed,relations,editorError} from './issueDetails'
import {completionBlockers} from './issueValidation'
import {issueSubmitKey} from './keyboard'
import {stages} from './model.mjs'
import './issuePanel.css'

type Props={
  navigationGuard?:{current:((run:()=>void)=>void)|null}
  previous?:Issue
  visit:(next:Issue)=>void
  issues:Issue[]
  draft:Issue
  project:Project
  isNew:boolean
  problem:string
  change:(next:Issue)=>void
  close:()=>void
  save:(issue:Issue)=>boolean
}

function Property({icon,label,children}:{icon:ReactNode;label:string;children:ReactNode}){
  return <div className="ip-property"><span>{icon}{label}</span>{children}</div>
}

function IssueTitle({value,readOnly,change}:{value:string;readOnly:boolean;change:(s:string)=>void}){
  const ref=useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(()=>{
    const field=ref.current
    if(!field)return
    const resize=()=>{field.style.height='auto';field.style.height=field.scrollHeight+'px'}
    resize()
    const observer=new ResizeObserver(resize)
    observer.observe(field.parentElement!)
    return ()=>observer.disconnect()
  },[value])
  return <div className="ip-title"><textarea ref={ref} aria-label="Title" required rows={1}
    placeholder="What needs to be done?" maxLength={255} readOnly={readOnly} value={value}
    onKeyDown={e=>{if(issueSubmitKey(e.nativeEvent,'title')){e.preventDefault();e.stopPropagation();if(!e.repeat)e.currentTarget.form?.requestSubmit()}}}
    onChange={e=>change(e.target.value.replace(/[\r\n]+/g,' '))}/></div>
}

export function IssuePanel({navigationGuard,previous,visit:navigate,issues=[],draft,project,isNew,problem,change,close,save}:Props){
  const closedSprint=project.completedSprints?.find(s=>s.id===draft.sprintId&&s.status==="completed")
  const readOnly=!canWrite(project.role)||!!closedSprint
  const [editing,setEditing]=useState(isNew)
  const {parent,children,done}=relations(issues,draft)
  const open=draft.status==='Done'?completionBlockers(issues,draft):[]
  function begin(label='Title'){
    if(readOnly)return
    setEditing(true)
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ip-layout [aria-label^="'+label+'"]')?.focus())
  }
  const sprint=sprintOptions(project).find(s=>s.id===draft.sprintId)
  const [answers,answer]=useState<Record<string,string>>({})
  const [warning,warn]=useState('')
  const [invalid,explain]=useState('')
  const initial=useRef(draft)
  const submitting=useRef(false)
  const [pending,queue]=useState<{run:()=>void}|null>(null)
  const dirty=changed(initial.current,draft,answers)
  const prompt=useRef<HTMLButtonElement>(null)
  const lastFocus=useRef<HTMLElement|null>(null)
  function guard(run:()=>void){
    if(pending){resume();return}
    if(warning){warn('');return}
    if(!dirty){run();return}
    lastFocus.current=document.activeElement as HTMLElement
    queue({run})
  }
  function resume(){
    queue(null)
    requestAnimationFrame(()=>lastFocus.current?.focus())
  }
  function visit(issue:Issue){guard(()=>navigate(issue))}
  useLayoutEffect(()=>{
    if(pending||warning)prompt.current?.focus()
  },[pending,warning])
  useLayoutEffect(()=>{
    if(!dirty)return
    function unload(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
    const route=(run:()=>void)=>{
      lastFocus.current=document.activeElement as HTMLElement
      queue({run})
    }
    if(navigationGuard)navigationGuard.current=route
    window.addEventListener('beforeunload',unload)
    return ()=>{
      window.removeEventListener('beforeunload',unload)
      if(navigationGuard?.current===route)navigationGuard.current=null
    }
  },[dirty,navigationGuard])
  const parents=parentsFor(project,issues,draft.type)
  const quest=draft.type==='Quest'
  const original=issues.find(i=>i.id===draft.id&&i.project===draft.project)
  const canAdd=!readOnly&&!editing&&!isNew&&draft.type==='Challenge'&&draft===original&&parentsFor(project,issues,'Quest').includes(draft)
  function applyType(type:string){
    answer({})
    warn('')
    explain('')
    change(switchType(draft,type))
  }
  function chooseType(type:string){
    if(type===draft.type)return
    if(draft.parentId||Object.values(answers).some(Boolean)||
      (type==='Chapter'&&draft.storyPoints!=null)||((type==='Quest'||type==='Chapter')&&draft.sprintId)){
      warn(type)
    }else applyType(type)
  }
  const field=(key:'type'|'status'|'owner'|'priority',label:string,options:string[],locked=false)=>
    <Property key={key} label={label} icon={{type:<Layers/>,status:<CircleDot/>,owner:<UserRound/>,priority:<Signal/>}[key]}>
      <Choice label={label} value={draft[key]} options={options} disabled={readOnly||locked}
        change={value=>{explain('');setEditing(true);if(key==='type')chooseType(value);else change({...draft,[key]:value})}}/>
    </Property>
  return <Drawer editor beforeDismiss={guard} title={(isNew?'New issue':draft.id)+' / '+project.name} close={close}>{dismiss=>
    <form onKeyDown={e=>{
      if(issueSubmitKey(e.nativeEvent,'form')){
        e.preventDefault()
        if(!e.repeat&&editing&&!pending&&!warning&&!e.currentTarget.querySelector('[aria-haspopup="menu"][aria-expanded="true"]'))e.currentTarget.requestSubmit()
      }
    }} onChange={()=>explain('')} onSubmit={e=>{
      e.preventDefault()
      if(readOnly||!editing||warning||pending||submitting.current)return
      const error=isNew?creationError(project,issues,draft,answers):editorError(draft,issues,project)
      explain(error)
      if(error){
        const label=error.startsWith('Enter a title')?'Title':error.startsWith('Finish')?'Status':error.startsWith('Use whole')?'Story points':error.includes('project member')?'Assignee':error.includes('priority')?'Priority':error.includes('valid parent')?'Parent':error.includes('description')?'Description':''
        const target=label?e.currentTarget.querySelector<HTMLElement>('[aria-label^="'+label+'"]'):
          Array.from(e.currentTarget.querySelectorAll<HTMLTextAreaElement>('textarea[required]')).find(t=>!t.value.trim())
        target?.focus()
        return
      }
      submitting.current=true
      if(save({...draft,title:draft.title.trim(),notes:isNew?describe(draft,answers):draft.notes}))close()
      else submitting.current=false
    }}>
      <div className="drawer-body ip-scroll" inert={!!warning||!!pending}>
        {previous&&<button type="button" className="ip-back" onClick={()=>visit(previous)}>Back to {previous.id}</button>}
        <div className="ip-layout">
          {!editing?<h2 className="ip-title">{readOnly?draft.title:<button type="button" onClick={()=>begin()}>{draft.title}</button>}</h2>:<IssueTitle value={draft.title} readOnly={readOnly} change={title=>change({...draft,title})}/>}
          {closedSprint&&<p className="ip-hint">{draft.type==="Quest"?"Reopen the parent Challenge first.":"Completed sprint work is read only. Reopen to the backlog to edit it again."}</p>}
          <section aria-label="Issue properties" className="ip-properties">
            {field('type','Issue type',issueTypes,!isNew)}
            {field('status','Status',stages,isNew)}
            {field('owner','Assignee',['Unassigned',...project.team])}
            {field('priority','Priority',['High','Medium','Low'])}
            {isNew&&parentType[draft.type]&&<Property label="Parent" icon={<GitBranch/>}>
              <select aria-label="Parent" required={quest} value={draft.parentId??''} onChange={e=>{
                const parent=parents.find(i=>i.id===e.target.value)
                change({...draft,parentId:parent?.id??null,sprintId:quest?parent?.sprintId??null:draft.sprintId})
              }}>
                <option value="">{quest?'Choose Challenge':'No parent'}</option>
                {parents.map(i=><option key={i.id} value={i.id}>{i.id} · {i.title}</option>)}
              </select>
            </Property>}
            {isNew&&quest&&!parents.length&&<p className="ip-hint">Create or reopen a Challenge first.</p>}
            {draft.type!=='Chapter'&&<>
              <Property label="Sprint" icon={<CalendarDays/>}>
                {isNew&&!quest?<select aria-label="Sprint" value={draft.sprintId??''} onChange={e=>change({...draft,sprintId:e.target.value||null})}>
                  <option value="">Backlog</option>
                  {sprintOptions(project).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
                </select>:<strong>{isNew&&quest&&!draft.parentId?'From parent':sprint?.name??(closedSprint?.name??(draft.sprintId?'Unavailable':'Backlog'))}</strong>}
              </Property>
              <Property label="Story points" icon={<SquareStack/>}>
                {editing?<input aria-label="Story points" type="number" min="0" step="1" placeholder="Unestimated"
                  value={draft.storyPoints??''} onChange={e=>change({...draft,storyPoints:e.target.value===''?null:e.target.valueAsNumber})}/>
                  :readOnly?<strong>{draft.storyPoints??'Unestimated'}</strong>:<button type="button" onClick={()=>begin('Story points')}>{draft.storyPoints??'Unestimated'}</button>}
              </Property>
            </>}
            {!isNew&&draft.parentId&&<Property label="Parent" icon={<GitBranch/>}> {parent?<button type="button" onClick={()=>visit(parent)}>{parent.id}</button>:<strong>{draft.parentId}</strong>}</Property>}
            {canAdd&&<button className="ip-add" type="button" onClick={()=>visit(newIssue(project,issues,'Issues',draft))}><Plus/>Add Quest</button>}
          </section>
          <div className="ip-description">{!editing?<div className="ip-copy"><span>Description</span>
            {readOnly?<p>{draft.notes||'No description'}</p>:<button type="button" onClick={()=>begin('Description')}>{draft.notes||'Add a description'}</button>}
          </div>:<label><span><AlignLeft/>Description</span>
            <textarea aria-label="Description" rows={6} placeholder={readOnly?'No description':'Add context, requirements or notes.'}
              readOnly={readOnly} value={draft.notes} onChange={e=>change({...draft,notes:e.target.value})}/>
          </label>}
          {isNew&&prompts[draft.type]?.map(label=><label key={label}><span>{label} *</span>
            <textarea rows={3} required aria-label={label} value={answers[label]??''}
              onChange={e=>answer({...answers,[label]:e.target.value})}/>
          </label>)}
          {!isNew&&children.length>0&&<section className="ip-family" aria-label="Child issues">
            <div>{draft.type==='Challenge'?'Quests':'Child issues'} <span>{done} of {children.length} complete</span></div>
            <progress aria-label="Child completion" value={done} max={children.length}/>
            {children.map(i=><button key={i.id} type="button" onClick={()=>visit(i)}>
              <span>{i.id}</span><strong>{i.title}</strong><small>{i.status}</small>
            </button>)}
          </section>}
          </div>
        </div>
      </div>
      {pending?<div className="ip-warning" role="alert">
        Discard unsaved changes?
        <div><button type="button" ref={prompt} onClick={resume}>Keep editing</button>
          <button type="button" onClick={()=>{queue(null);pending.run()}}>Discard changes</button></div>
      </div>:warning?<div className="ip-warning"  role="alert">
        Switch to {warning}? Incompatible fields and type-specific answers will be cleared.
        <div><button type="button" ref={prompt} onClick={()=>warn('')}>Keep {draft.type}</button>
          <button type="button" onClick={()=>applyType(warning)}>Switch type</button></div>
      </div>:(invalid||problem)&&<p className="ip-error" role="alert">{invalid||problem} {draft.status==='Done'&&open.length>0&&<button type="button" onClick={()=>visit(open[0])}>Open {open[0].id}</button>}</p>}
      <div className="drawer-actions" inert={!!pending||!!warning}>
        {editing&&<span className="ip-shortcut">Ctrl / ⌘ + Enter</span>}
        {readOnly&&<span>View only</span>}
        <button type="button" onClick={dismiss}>{editing?'Cancel':'Close issue'}</button>
        {closedSprint&&canWrite(project.role)&&draft.type!=="Quest"&&draft.status==="Done"&&<button type="button" className="ws-primary" onClick={()=>{if(submitting.current)return;submitting.current=true;if(save({...draft,status:"To Do"}))close();else submitting.current=false}}>Reopen to backlog</button>}
        {!editing&&!readOnly&&<button type="button" className="ws-primary" onClick={()=>begin()}>Edit issue</button>}
        {editing&&!readOnly&&<button type="submit"  disabled={!!warning||!draft.title.trim()||(isNew&&quest&&!parents.length)} className="ws-primary">{isNew?<Plus/>:<Check/>}{isNew?'Create issue':'Save changes'}</button>}
      </div>
    </form>}
  </Drawer>
}
