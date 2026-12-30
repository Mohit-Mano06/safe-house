import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowUpRight, Check, ChevronDown, ChevronsUpDown, CircleUserRound, Maximize2, Minimize2, Search, X, SquarePen } from 'lucide-react'
import './drawer.css'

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
  const Icon = editor ? SquarePen : title === 'Account' ? CircleUserRound : title === 'Switch project' ? ChevronsUpDown : Search
  useEffect(() => {
    const el = dialog.current!
    const opener=document.activeElement
    el.showModal()
    el.querySelector<HTMLInputElement|HTMLTextAreaElement>('input:not(:disabled),textarea[aria-label="Title"]:not([readonly])')?.focus({preventScroll:true})
    return () => {
      el.close()
      if(opener instanceof HTMLElement&&opener.isConnected)opener.focus({preventScroll:true})
    }
  }, [])
  function dismiss(){if(beforeDismiss)beforeDismiss(finishClose);else finishClose()}
  function finishClose() {
    const el = dialog.current!
    if (el.hasAttribute('data-leaving')) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return close()
    el.setAttribute('data-leaving','')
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

type ChoiceProps = {compact?:boolean; label:string; value:string; options:string[]; change:(value:string)=>void; disabled?:boolean}
export function Choice({compact,label,value,options,change,disabled}:ChoiceProps) {
  const [open,show] = useState(false)
  const [above,flip] = useState(false)
  const root=useRef<HTMLDivElement>(null)
  const trigger=useRef<HTMLButtonElement>(null)
  useEffect(()=>{
    if(!open)return
    const el=root.current!
    el.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({preventScroll:true})
    function outside(e:PointerEvent){if(!el.contains(e.target as Node))show(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  function finish(){show(false);trigger.current?.focus({preventScroll:true})}
  function badge(option:string){
    return label==='Assignee'?<b className="drawer-avatar" aria-hidden="true"><CircleUserRound/></b>:<i data-tone={option}/>
  }
  return <div className="choice" ref={root} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))show(false)}}
    onKeyDown={e=>{
      if(!open)return
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();finish();return}
      const items=Array.from(root.current!.querySelectorAll<HTMLButtonElement>('[role=menuitemradio]'))
      const index=items.indexOf(document.activeElement as HTMLButtonElement)
      const next:Record<string,number>={ArrowDown:(index+1)%items.length,ArrowUp:(index+items.length-1)%items.length,Home:0,End:items.length-1}
      if(Object.hasOwn(next,e.key)){e.preventDefault();items[next[e.key]].focus()}
    }}>
    <button type="button" disabled={disabled} ref={trigger} className="choice-trigger" aria-haspopup="menu" aria-expanded={open}
      aria-label={label+', '+(value||'All types')} onClick={e=>{
        const rect=e.currentTarget.getBoundingClientRect()
        flip(innerHeight-rect.bottom<Math.min(options.length*38+22,250)&&rect.top>innerHeight-rect.bottom)
        show(!open)
      }}> {compact?<span title={label}>&bull;&bull;&bull;</span>:<>{badge(value)}{value||'All types'}{!disabled&&<ChevronDown/>}</>}</button>
    {open&&<div role="menu" aria-label={label} className={'choice-list'+(above?' above':'')}>
      {options.map(option=><button key={option} type="button" role="menuitemradio" aria-checked={option===value} tabIndex={-1}
        onClick={()=>{change(option);finish()}}>{badge(option)}{option||'All types'}{option===value&&<Check/>}</button>)}
    </div>}
  </div>
}

export function ResultArrow(){return <ArrowUpRight className="result-arrow"/>}
