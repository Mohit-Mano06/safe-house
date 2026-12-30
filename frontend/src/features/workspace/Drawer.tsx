import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, CalendarDays, Check, ChevronDown, ChevronsUpDown, CircleUserRound, Maximize2, Minimize2, Search, X, SquarePen } from 'lucide-react'
import './drawer.css'
import {navigationKeys,nextOptionIndex} from './keyboard'

type DrawerProps = {
  title: string
  close: () => void
  editor?: boolean
  beforeDismiss?: (finish:()=>void)=>void
  children: (dismiss: () => void) => ReactNode
}

function DrawerContent({children, onDismiss}: {children:DrawerProps['children']; onDismiss:()=>void}) {
  return <>{children(onDismiss)}</>
}

export function Drawer({ title, close, editor, children, beforeDismiss }: DrawerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [wide, expand] = useState(false)
  const Icon = editor ? SquarePen : (title === 'Account' || title === 'Member details') ? CircleUserRound : title === 'Switch project' ? ChevronsUpDown : title === 'Sprint details' ? CalendarDays : Search
  useEffect(() => {
    const el = dialog.current!
    const opener=document.activeElement
    el.showModal()
    const focus=el.querySelector<HTMLElement>('[data-return-focus]:not(:disabled)')??el.querySelector<HTMLElement>('input:not(:disabled),textarea[aria-label="Title"]:not([readonly])')
    focus?.focus({preventScroll:true})
    return () => {
      el.close()
      if(opener instanceof HTMLElement&&opener.isConnected)opener.focus({preventScroll:true})
    }
  }, [])
  function dismiss(){if(dialog.current?.hasAttribute('data-leaving'))return;if(beforeDismiss)beforeDismiss(finishClose);else finishClose()}
  function finishClose() {
    const el = dialog.current!
    if (el.hasAttribute('data-leaving')) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return close()
    el.setAttribute('data-leaving','')
    el.inert=true
    el.animate([{transform:'translateX(0)',opacity:1},{transform:'translateX(42px)',opacity:0}],
      {duration:155,easing:'ease-in',fill:'forwards'}).onfinish = close
  }
  return <dialog ref={dialog} aria-label={title} className={'drawer'+(editor?' editor':'')+(wide?' wide':'')}
    onCancel={e=>{e.preventDefault();dismiss()}}
    onClick={e=>{if(e.target===dialog.current)dismiss()}}>
    <div className="drawer-frame">
      <div className="drawer-heading">
        <Icon/><strong>{title}</strong>
        {editor&&<button type="button" className="expand" aria-pressed={wide} onMouseDown={e=>e.preventDefault()} aria-label={wide?'Restore panel':'Expand panel'} onClick={()=>expand(!wide)}>
          {wide?<Minimize2/>:<Maximize2/>}
        </button>}
        <button type="button" aria-label="Close" onClick={dismiss}><X/></button>
      </div>
      <DrawerContent onDismiss={dismiss}>{children}</DrawerContent>
    </div>
  </dialog>
}

type ChoiceProps = {compact?:boolean; label:string; value:string; options:string[]; change:(value:string)=>void; disabled?:boolean;display?:(value:string)=>string}
export function Choice({compact,label,value,options,change,disabled,display}:ChoiceProps) {
  const [open,show] = useState(false)
  const [above,flip] = useState(false)
  const [right,alignRight]=useState(false)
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
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  function finish(){show(false);trigger.current?.focus({preventScroll:true})}
  function openMenu(){
    const rect=trigger.current?.getBoundingClientRect()
    if(!rect||disabled||!options.length)return
    alignRight(innerWidth-rect.left<Math.min(270,innerWidth*.8)&&rect.right>=166)
    flip(innerHeight-rect.bottom<Math.min(options.length*38+22,250)&&rect.top>innerHeight-rect.bottom)
    show(true)
  }
  const valueText=(option:string)=>display?display(option):option||'All types'
  function badge(option:string){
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
      aria-label={label+', '+valueText(value)} onClick={()=>{if(open)finish();else openMenu()}}> {compact?<span title={label}>&bull;&bull;&bull;</span>:<>{badge(value)}{display?<span className="choice-value">{valueText(value)}</span>:valueText(value)}{!disabled&&<ChevronDown/>}</>}</button>
    {open&&<div role="menu" aria-label={label} className={'choice-list'+(above?' above':'')+(right?' align-right':'')}>
      {options.map(option=><button key={option} type="button" role="menuitemradio" aria-checked={option===value} tabIndex={-1}
        onClick={()=>{change(option);finish()}}>{badge(option)}{display?<span className="choice-value">{valueText(option)}</span>:valueText(option)}{option===value&&<Check/>}</button>)}
    </div>}
  </div>
}

export function ResultArrow(){return <ArrowUpRight className="result-arrow"/>}
