import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronsUpDown, CircleUserRound, Maximize2, Minimize2, Pin, PinOff, Search, X, SquarePen } from 'lucide-react'
import {IssueGlyph, IssuePriority} from './IssueGlyph'
import {issueTypes, priorities} from './issueValidation'
import './drawer.css'
import {navigationKeys,nextOptionIndex} from './keyboard'
import {menuPlacement,restoreWorkspaceFocus} from './interactionRules'

type DrawerProps = {
  title: string
  close: () => void
  editor?: boolean
  pinned?: boolean
  pinAction?: () => void
  inspectorNavigation?: ReactNode
  beforeDismiss?: (finish:()=>void)=>void
  children: (dismiss: () => void) => ReactNode
}

function DrawerContent({children, onDismiss}: {children:DrawerProps['children']; onDismiss:()=>void}) {
  return <>{children(onDismiss)}</>
}

export function Drawer({ title, close, editor, pinned=false, pinAction, inspectorNavigation, children, beforeDismiss }: DrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const inspector=useRef<HTMLElement>(null)
  const [wide, expand] = useState(false)
  const Icon = editor ? SquarePen : (title === 'Account' || title === 'Member details') ? CircleUserRound : title === 'Switch project' ? ChevronsUpDown : title === 'Sprint details' ? CalendarDays : Search
  useEffect(() => {
    if(pinned){(inspector.current?.querySelector<HTMLElement>('[data-return-focus]')??inspector.current?.querySelector<HTMLElement>('[data-inspector-heading]'))?.focus({preventScroll:true});return}
    const el = dialog.current!
    const opener=document.activeElement
    el.showModal()
    const focus=el.querySelector<HTMLElement>('[data-return-focus]:not(:disabled)')??el.querySelector<HTMLElement>('input:not(:disabled),textarea[aria-label="Title"]:not([readonly])')
    focus?.focus({preventScroll:true})
    return () => {
      el.close()
      restoreWorkspaceFocus(opener)
    }
  }, [pinned])
  function dismiss(){if(dialog.current?.hasAttribute('data-leaving'))return;if(beforeDismiss)beforeDismiss(finishClose);else finishClose()}
  function finishClose() {
    if(pinned)return close()
    const el = dialog.current!
    if (el.hasAttribute('data-leaving')) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.body.classList.contains('still') || typeof el.animate!=='function') return close()
    el.setAttribute('data-leaving','')
    el.inert=true
    el.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX(20px)',opacity:0}],
      {duration:155,easing:'cubic-bezier(.2,.75,.2,1)',fill:'forwards'}).onfinish = close
  }
  const frame=<div className="drawer-frame">
      <div className="drawer-heading">
        <Icon/><strong tabIndex={pinned?-1:undefined} data-inspector-heading={pinned?true:undefined}>{title}</strong>
        {pinAction&&<button type="button" className="inspector-pin" aria-label={pinned?'Unpin inspector':'Pin inspector'} title={pinned?'Return to floating issue panel':'Keep the issue list visible'} aria-pressed={pinned} onClick={pinAction}>{pinned?<PinOff/>:<Pin/>}<span>{pinned?'Unpin':'Pin'}</span></button>}
        {editor&&!pinned&&<button type="button" className="expand" aria-pressed={wide} onMouseDown={e=>e.preventDefault()} aria-label={wide?'Restore panel':'Expand panel'} onClick={()=>expand(!wide)}>
          {wide?<Minimize2/>:<Maximize2/>}
        </button>}
        <button type="button" aria-label="Close" onClick={dismiss}><X/></button>
      </div>
      {pinned&&inspectorNavigation}
      <DrawerContent onDismiss={dismiss}>{children}</DrawerContent>
    </div>
  if(pinned)return <section ref={inspector} id="pinned-issue-inspector" aria-label={'Issue inspector: '+title} className="drawer editor pinned-inspector"
    onKeyDown={e=>{if(e.key==='Escape'&&!e.defaultPrevented){e.preventDefault();e.stopPropagation();dismiss()}}}>{frame}</section>
  return <dialog ref={dialog} aria-label={title} className={'drawer'+(editor?' editor':'')+(wide?' wide':'')}
    onCancel={e=>{e.preventDefault();dismiss()}}
    onClick={e=>{if(e.target===dialog.current)dismiss()}}>{frame}</dialog>
}

type ChoiceProps = {compact?:boolean; compactText?:string; label:string; value:string; options:string[]; change:(value:string)=>void; disabled?:boolean;display?:(value:string)=>string}
export function Choice({compact,compactText,label,value,options,change,disabled,display}:ChoiceProps) {
  const [open,show] = useState(false)
  const [above,flip] = useState(false)
  const [right,alignRight]=useState(false)
  const [limits,setLimits]=useState({maxHeight:246,maxWidth:270})
  const root=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(!open)return
    const el=root.current!
    const item=el.querySelector<HTMLButtonElement>('[aria-checked="true"]')??el.querySelector<HTMLButtonElement>('[role=menuitemradio]')
    item?.focus({preventScroll:true})
    item?.scrollIntoView({block:'nearest'})
    function outside(e:PointerEvent){if(!el.contains(e.target as Node))show(false)}
    document.addEventListener('pointerdown',outside)
    const resize=()=>{show(false);trigger.current?.focus({preventScroll:true})}
    window.addEventListener('resize',resize)
    return ()=>{document.removeEventListener('pointerdown',outside);window.removeEventListener('resize',resize)}
  },[open])
  function finish(){show(false);trigger.current?.focus({preventScroll:true})}
  function openMenu(){
    const rect=trigger.current?.getBoundingClientRect()
    if(!rect||disabled||!options.length)return
    const scroll=trigger.current?.closest('.drawer-body,.ws-body')?.getBoundingClientRect()
    const bounds={left:Math.max(0,scroll?.left??0),right:Math.min(innerWidth,scroll?.right??innerWidth),top:Math.max(0,scroll?.top??0),bottom:Math.min(innerHeight,scroll?.bottom??innerHeight)}
    const plan=menuPlacement(rect,bounds,options.length)
    alignRight(plan.alignRight);flip(plan.above);setLimits({maxHeight:plan.maxHeight,maxWidth:plan.maxWidth})
    show(true)
  }
  const valueText=(option:string)=>display?display(option):option||'All types'
  function badge(option:string, inMenu=false){
    if(label==='Issue type'&&issueTypes.includes(option))
      return <IssueGlyph type={option} describe={inMenu}/>
    if((label==='Priority'||label.endsWith(' priority'))&&priorities.includes(option))
      return <IssuePriority value={option} barsOnly/>
    return label==='Assignee'?<b className="drawer-avatar" aria-hidden="true"><CircleUserRound/></b>:<i data-tone={option}/>
  }
  return <div className="choice" ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}}
    onKeyDown={e=>{
      if(!open){if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();openMenu()}return}
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish();return}
      const items=Array.from(root.current!.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]'))
      const index=items.indexOf(document.activeElement as HTMLButtonElement)
      if(!items.length)return
      if(navigationKeys.includes(e.key)){e.preventDefault();items[nextOptionIndex(index,items.length,e.key)]?.focus()}
    }}>
    <button type="button" disabled={disabled||!options.length} ref={trigger} className="choice-trigger" aria-haspopup="menu" aria-expanded={open}
      aria-label={label+', '+valueText(value)} onClick={()=>{if(open)finish();else openMenu()}}> {compact?<span title={label}>{compactText??'•••'}</span>:<>{badge(value)}<span className="choice-value">{valueText(value)}</span>{!disabled&&<ChevronDown/>}</>}</button>
    {open&&<div role="menu" aria-label={label} style={{maxHeight:limits.maxHeight,maxWidth:limits.maxWidth,minWidth:Math.min(166,limits.maxWidth)}} className={'choice-list'+(above?' above':'')+(right?' align-right':'')}>
      {options.map(option=><button key={option} type="button" role="menuitemradio" aria-checked={option===value} tabIndex={-1}
        onClick={()=>{change(option);finish()}}>{badge(option,true)}{!(label==='Issue type'&&issueTypes.includes(option))&&<span className="choice-value">{valueText(option)}</span>}{option===value&&<Check/>}</button>)}
    </div>}
  </div>
}

export function ResultArrow(){return <ArrowUpRight className="result-arrow"/>}
