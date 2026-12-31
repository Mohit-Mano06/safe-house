import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'
import {AlignLeft,CalendarDays,Check,CircleDot,GitBranch,Layers,Plus,Signal,SquareStack,UserRound} from 'lucide-react'
import {canWrite,type Issue,type Project} from '@/services/workspace/types'
import {Choice,Drawer} from './Drawer'
import {sprintOptions} from './backlogRules'
import {newIssue,creationError,describe,issueTypes,parentType,parentsFor,prompts,questWithParent,switchType} from './creation'
import {changed,relations,editorError} from './issueDetails'
import {completionBlockers} from './issueValidation'
import {issueSubmitKey} from './keyboard'
import {stages} from './model.mjs'
import './issuePanel.css'

type Props={
  pinned?:boolean
  pinAction?:()=>void
  inspectorNavigation?:ReactNode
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
  save:(issue:Issue,newParent?:Issue)=>boolean
}

function Property({icon,label,children}:{icon:ReactNode;label:string;children:ReactNode}){
  return <div className="ip-property"><span>{icon}{label}</span>{children}</div>
}

function IssueTitle({value,readOnly,invalid,change}:{value:string;readOnly:boolean;invalid:boolean;change:(s:string)=>void}){
  const ref=useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(()=>{
    const field=ref.current
    if(!field)return
    const resize=()=>{field.style.height='auto';field.style.height=(field.scrollHeight+2)+'px'}
    resize()
    const observer=new ResizeObserver(resize)
    observer.observe(field.parentElement!)
    return ()=>observer.disconnect()
  },[value])
  return <label className="ip-title">
    <span>Title <small>Required</small></span>
    <textarea ref={ref} aria-label="Title" required rows={1}
    aria-invalid={invalid||undefined} aria-describedby={invalid?'issue-error':undefined}
    placeholder="What needs to be done?" maxLength={255} readOnly={readOnly} value={value}
    onKeyDown={e=>{if(issueSubmitKey(e.nativeEvent,'title')){e.preventDefault();e.stopPropagation();if(!e.repeat)e.currentTarget.form?.requestSubmit()}}}
    onChange={e=>change(e.target.value.replace(/[\r\n]+/g,' '))}/></label>
}

export function IssuePanel({pinned=false,pinAction,inspectorNavigation,navigationGuard:navigationGuardRef,previous,visit:navigate,issues=[],draft,project,isNew,problem,change,close,save}:Props){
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
  const [invalidField,markInvalid]=useState('')
  function clearValidation(){explain('');markInvalid('')}
  const [initial]=useState(draft)
  const submitting=useRef(false)
  const [pending,queue]=useState<{run:()=>void}|null>(null)
  const dirty=changed(initial,draft,answers)
  const prompt=useRef<HTMLButtonElement>(null)
  const lastFocus=useRef<HTMLElement|null>(null)
  function guard(run:()=>void){
    if(pending){resume();return}
    if(warning){resumeType();return}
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
    if(!dirty&&!pending&&!warning)return
    function unload(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
    const route=(run:()=>void)=>{
      if(pending||warning)return
      if(!dirty){run();return}
      lastFocus.current=document.activeElement as HTMLElement
      queue({run})
    }
    if(navigationGuardRef)navigationGuardRef.current=route
    window.addEventListener('beforeunload',unload)
    return ()=>{
      window.removeEventListener('beforeunload',unload)
      if(navigationGuardRef?.current===route)navigationGuardRef.current=null
    }
  },[dirty,pending,warning,navigationGuardRef])
  const parents=parentsFor(project,issues,draft.type)
  const quest=draft.type==='Quest'
  const needsParent=isNew&&quest&&!parents.length
  const createPair=needsParent&&project.id.startsWith('demo-')&&!readOnly
  const parentTitle=answers['Parent Challenge title']??''
  const missingPrompt=isNew&&prompts[draft.type]?.find(label=>!answers[label]?.trim())
  const hint=needsParent&&!createPair?'An open Challenge is required in this project.'
    :!draft.title.trim()?(isNew?'Enter a title to create this issue.':'Enter a title to save changes.')
    :createPair&&!parentTitle.trim()?'Name the new parent Challenge.'
    :isNew&&quest&&!createPair&&!draft.parentId?'Choose a parent Challenge.'
    :missingPrompt?'Add '+missingPrompt.toLowerCase()+'.':''
  function validation(label:string){
    return {'aria-invalid':invalidField===label||undefined,'aria-describedby':invalidField===label?'issue-error':undefined}
  }
  const original=issues.find(i=>i.id===draft.id&&i.project===draft.project)
  const canAdd=!readOnly&&!editing&&!isNew&&draft.type==='Challenge'&&draft===original&&parentsFor(project,issues,'Quest').includes(draft)
  function resumeType(){
    warn('')
    requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ip-properties [aria-label^="Issue type,"]')?.focus())
  }
  function applyType(type:string){
    answer({})
    if(warning)resumeType()
    clearValidation()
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
        change={value=>{clearValidation();setEditing(true);if(key==='type')chooseType(value);else change({...draft,[key]:value})}}/>
    </Property>
  return <Drawer editor pinned={pinned} pinAction={pinAction} inspectorNavigation={inspectorNavigation} beforeDismiss={guard} title={(isNew?'New issue':draft.id)+' / '+project.name} close={close}>{dismiss=>
    <form noValidate onKeyDown={e=>{
      if(issueSubmitKey(e.nativeEvent,'form')){
        e.preventDefault()
        if(!e.repeat&&editing&&!pending&&!warning&&!e.currentTarget.querySelector('[aria-haspopup="menu"][aria-expanded="true"]'))e.currentTarget.requestSubmit()
      }
    }} onChange={clearValidation} onSubmit={e=>{
      e.preventDefault()
      if(readOnly||!editing||warning||pending||submitting.current)return
      if(needsParent&&!createPair)return
      const pair=createPair?questWithParent(project,issues,draft,parentTitle):undefined
      const issue=pair?.quest??draft
      const badPoints=e.currentTarget.querySelector<HTMLInputElement>('input[type="number"]')?.validity.badInput
      const error=!draft.title.trim()?'Enter a title.'
        :createPair&&!parentTitle.trim()?'Enter a title for the parent Challenge.'
        :isNew&&quest&&!issue.parentId?'Choose a parent Challenge.'
        :badPoints?'Use whole, non-negative story points.'
        :isNew?creationError(project,pair?[...issues,pair.parent]:issues,issue,answers):editorError(issue,issues,project)
      if(error){
        const label=!draft.title.trim()?'Title':createPair&&!parentTitle.trim()?'Parent Challenge title'
          :error.startsWith('Finish')?'Status':error.startsWith('Use whole')?'Story points'
          :error.startsWith('Choose an open')||error.startsWith('Choose a parent')?'Parent'
          :missingPrompt||''
        explain(error)
        markInvalid(label)
        if(label)e.currentTarget.querySelector<HTMLElement>('[aria-label^="'+label+'"]')?.focus()
        return
      }
      submitting.current=true
      if(save({...issue,title:issue.title.trim(),notes:isNew?describe(issue,answers):issue.notes},pair?.parent)){if(!pinned)close()}
      else submitting.current=false
    }}>
      <div className="drawer-body ip-scroll" inert={!!warning||!!pending}>
        {previous&&<button type="button" className="ip-back" onClick={()=>visit(previous)}>Back to {previous.id}</button>}
        <div className="ip-layout">
          {!editing?<h2 className="ip-title">{readOnly?draft.title:<button type="button" onClick={()=>begin()}>{draft.title}</button>}</h2>:<IssueTitle invalid={invalidField==='Title'} value={draft.title} readOnly={readOnly} change={title=>change({...draft,title})}/>}
          {closedSprint&&<p className="ip-hint">{draft.type==="Quest"?"Reopen the parent Challenge first.":"Completed sprint work is read only. Reopen to the backlog to edit it again."}</p>}
          <section aria-label="Issue properties" className="ip-properties">
            {field('type','Issue type',issueTypes,!isNew)}
            {isNew&&draft.type==='Chapter'&&<p className="ip-guidance">Chapters group work in the backlog and have no sprint or points.</p>}
            {field('status','Status',stages,isNew)}
            {field('owner','Assignee',['Unassigned',...project.team])}
            {field('priority','Priority',['High','Medium','Low'])}
            {isNew&&!needsParent&&parentType[draft.type]&&<Property label={quest?'Parent Challenge (required)':'Parent'} icon={<GitBranch/>}>
              <select aria-label={quest?'Parent Challenge':'Parent'} {...validation('Parent')} required={quest} value={draft.parentId??''} onChange={e=>{
                const parent=parents.find(i=>i.id===e.target.value)
                change({...draft,parentId:parent?.id??null,sprintId:quest?parent?.sprintId??null:draft.sprintId})
              }}>
                <option value="">{quest?'Choose Challenge':'No parent'}</option>
                {parents.map(i=><option key={i.id} value={i.id}>{i.id} · {i.title}</option>)}
              </select>
            </Property>}
            {createPair&&<label className="ip-new-parent">
              <span>Parent Challenge title (required)</span>
              <small id="parent-guide">No open Challenge is available. Create both in the backlog together.</small>
              <input aria-label="Parent Challenge title" maxLength={255} required value={parentTitle}
                aria-invalid={invalidField==='Parent Challenge title'||undefined}
                aria-describedby={invalidField==='Parent Challenge title'?'parent-guide issue-error':'parent-guide'}
                onChange={e=>answer({...answers,'Parent Challenge title':e.target.value})}/>
            </label>}
            {isNew&&quest&&!createPair&&<p className="ip-guidance">The Quest follows its parent Challenge’s sprint.</p>}
            {draft.type!=='Chapter'&&<>
              <Property label="Sprint" icon={<CalendarDays/>}>
                {isNew&&!quest?<select aria-label="Sprint" value={draft.sprintId??''} onChange={e=>change({...draft,sprintId:e.target.value||null})}>
                  <option value="">Backlog</option>
                  {sprintOptions(project).map(s=><option key={s.id} value={s.id}>{s.name}</option>)}
                </select>:<strong>{createPair?'Backlog':isNew&&quest&&!draft.parentId?'From parent':sprint?.name??(closedSprint?.name??(draft.sprintId?'Unavailable':'Backlog'))}</strong>}
              </Property>
              <Property label="Story points" icon={<SquareStack/>}>
                {editing?<input aria-label="Story points" {...validation("Story points")} type="number" min="0" step="1" placeholder="Unestimated"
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
          {isNew&&prompts[draft.type]?.map(label=><label key={label}><span>{label} <small>Required</small></span>
            <textarea rows={3} required aria-label={label} {...validation(label)} value={answers[label]??''}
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
        Discard unsaved changes? Your edits to this {isNew?'draft':draft.id} will be lost.
        <div><button type="button" ref={prompt} data-return-focus onClick={resume}>Keep editing</button>
          <button type="button" onClick={()=>{queue(null);pending.run()}}>Discard changes</button></div>
      </div>:warning?<div className="ip-warning"  role="alert">
        Switch to {warning}? Incompatible fields and type-specific answers will be cleared.
        <div><button type="button" ref={prompt} data-return-focus onClick={resumeType}>Keep {draft.type}</button>
          <button type="button" onClick={()=>applyType(warning)}>Switch type</button></div>
      </div>:(invalid||problem)&&<p id="issue-error" className="ip-error" role="alert">{invalid||problem} {draft.status==='Done'&&open.length>0&&<button type="button" onClick={()=>visit(open[0])}>Open {open[0].id}</button>}</p>}
      <div className="drawer-actions" inert={!!pending||!!warning}>
        {editing&&!invalid&&!problem&&hint&&<span className="ip-submit-hint" id="issue-hint" role="status">{hint}</span>}
        {editing&&!hint&&<span className="ip-shortcut">Ctrl / ⌘ + Enter</span>}
        {readOnly&&<span>{closedSprint?'View only · Closed sprint':'View only · Editing requires Member or Admin access'}</span>}
        <button type="button" onClick={dismiss}>{editing?'Cancel':'Close issue'}</button>
        {closedSprint&&canWrite(project.role)&&draft.type!=="Quest"&&draft.status==="Done"&&<button type="button" className="ws-primary" onClick={()=>{if(submitting.current)return;submitting.current=true;if(save({...draft,status:"To Do"})){if(!pinned)close()}else submitting.current=false}}>Reopen to backlog</button>}
        {!editing&&!readOnly&&<button type="button" className="ws-primary" onClick={()=>begin()}>Edit issue</button>}
        {editing&&!readOnly&&<button type="submit" disabled={!!warning||!!pending||(needsParent&&!createPair)}
          aria-describedby={invalid||problem?'issue-error':hint?'issue-hint':undefined} className="ws-primary">{isNew?<Plus/>:<Check/>}{createPair?'Create both':isNew?'Create issue':'Save changes'}</button>}
      </div>
    </form>}
  </Drawer>
}
