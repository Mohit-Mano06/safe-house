import {useEffect,useId,useLayoutEffect,useMemo,useRef,useState} from 'react'
import {ArrowUpRight,Check,ChevronRight,Diamond,GitBranch,Layers,Library,Search,SquareCheck,X} from 'lucide-react'
import type {Issue,Project} from '@/services/workspace/types'
import {nextSearchIndex,refKey,searchWorkspace,type SearchHit,type SearchRef} from './searchRules'
import {navigationKeys} from './keyboard'
import './searchPalette.css'

const icons={Chapter:Library,Mission:Layers,Challenge:SquareCheck,Quest:GitBranch,Spike:Diamond}
type Props={projects:Project[];issues:Issue[];current:string;history:SearchRef[];close:()=>void;select:(hit:SearchHit)=>void}
export function SearchPalette({projects,issues,current,history,close,select}:Props){
  const [query,setQuery]=useState('')
  const [active,setActive]=useState(0)
  const dialog=useRef<HTMLDialogElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const list=useRef<HTMLDivElement>(null)
  const id=useId()
  const {recent,results,total}=useMemo(()=>searchWorkspace(projects,issues,query,history,current),[projects,issues,query,history,current])
  const hits=[...recent,...results]
  const index=hits.length?Math.max(0,Math.min(active,hits.length-1)):-1
  useLayoutEffect(()=>{
    const el=dialog.current!
    const opener=document.activeElement
    el.showModal()
    input.current?.focus({preventScroll:true})
    return ()=>{
      el.close()
      if(opener instanceof HTMLElement&&opener.isConnected)opener.focus({preventScroll:true})
    }
  },[])
  useEffect(()=>{
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({block:'nearest'})
  },[index,query])
  function update(value:string){setQuery(value);setActive(0)}
  function row(hit:SearchHit,n:number){
    const issue=hit.issue
    const Icon=issue?(icons[issue.type as keyof typeof icons]??SquareCheck):Layers
    return <div key={refKey(hit.ref)} id={id+'-'+n} role="option" aria-selected={n===index}
      className="sp-result" onPointerMove={e=>{if(e.pointerType==='mouse'&&n!==index)setActive(n)}}
      onMouseDown={e=>e.preventDefault()} onClick={()=>select(hit)}>
      <span className="sp-glyph" data-kind={issue?.type??'Project'}>{issue?<Icon/>:hit.project.key}</span>
      <span className="sp-result-name"><strong>{issue?.title??hit.project.name}</strong>
        <small>{issue?issue.id+' · '+hit.project.name+' · '+issue.type:hit.project.key+' · '+hit.project.role}</small>
      </span>
      {issue?<span className="sp-status">{issue.status}</span>:hit.project.key===current?<Check aria-hidden="true"/>:null}
      <ChevronRight className="sp-arrow" aria-hidden="true"/>
    </div>
  }
  return <dialog ref={dialog} className="sp-palette" aria-label="Find anything"
    onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===dialog.current)close()}}>
    <div className="sp-inner">
      <div className="sp-input"><Search aria-hidden="true"/><input ref={input} role="combobox"
        aria-label="Search projects and issues" aria-autocomplete="list" aria-expanded={true} aria-controls={id}
        aria-activedescendant={index>=0?id+'-'+index:undefined}
        placeholder="Find a project or issue..." maxLength={300} value={query} onChange={e=>update(e.target.value)}
        onKeyDown={e=>{
          if(e.nativeEvent.isComposing)return
          if(navigationKeys.includes(e.key)){
            e.preventDefault();setActive(nextSearchIndex(index,hits.length,e.key))
          }else if(e.key==='Enter'){
            e.preventDefault();if(index>=0)select(hits[index])
          }
        }}/>
        {query&&<button type="button" aria-label="Clear search" onClick={()=>{update('');input.current?.focus()}}><X/></button>}
        <button type="button" aria-label="Close search" onClick={close}><kbd>Esc</kbd></button>
      </div>
      <div className="sp-scroll" ref={list} role="listbox" id={id} aria-label="Search results">
        {!!recent.length&&<div role="group" aria-label="Recently opened"><div className="sp-label" aria-hidden="true">Recently opened</div>{recent.map(row)}</div>}
        {!!results.length&&<div role="group" aria-label={query.trim()?'Matches':'Projects'}><div className="sp-label" aria-hidden="true">{query.trim()?'Matches':'Projects'}</div>{results.map((hit,i)=>row(hit,i+recent.length))}</div>}
      </div>
      {!hits.length&&<div className="sp-empty" role="status"><Search/><strong>No matches found</strong><span>Try an issue key, project name or different keywords.</span></div>}
      <div className="sp-footer"><span aria-live="polite">{query.trim()?total+' '+(total===1?'match':'matches')+(total>40?' · Showing first 40':''):'Search across your projects'}</span><span className="sp-keys"><kbd>↑</kbd><kbd>↓</kbd> Navigate <kbd>↵</kbd> Open <ArrowUpRight aria-hidden="true"/></span></div>
    </div>
  </dialog>
}
