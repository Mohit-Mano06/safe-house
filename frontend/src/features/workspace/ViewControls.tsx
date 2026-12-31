import {ChevronDown,Rows3,RotateCcw} from 'lucide-react'
import {useRef} from 'react'
import {Choice} from './Drawer'
import {changedFilters,type FilterView} from './filterRules'
import {defaultView,sortLabel,sortOptions,type ViewPreferences} from './viewPreferences'

export function ViewControls({view,value,change,reset}:{view:FilterView;value:ViewPreferences;change:(value:ViewPreferences)=>void;reset:()=>void}){
  const menu=useRef<HTMLDetailsElement>(null)
  const changed=value.compact||value.sort!==defaultView(view).sort||changedFilters(view,value.filters).length>0
  return <details ref={menu} name="workspace-toolbar" className="if-disclosure if-view" onKeyDown={e=>{
    if(e.key==='Escape'&&!e.defaultPrevented&&menu.current?.open){e.preventDefault();menu.current.open=false;menu.current.querySelector('summary')?.focus()}
  }}>
    <summary><Rows3/>View<ChevronDown/></summary>
    <div className="if-popover">
      <span className="if-menu-label">Sort</span>
      <Choice label="Sort" options={sortOptions[view]} value={value.sort} display={sortLabel} change={sort=>change({...value,sort})}/>
      <span className="if-menu-label">Density</span>
      <button type="button" className="ws-density" aria-label="Compact view" aria-pressed={value.compact} onClick={()=>change({...value,compact:!value.compact})}><Rows3/>{value.compact?'Compact':'Comfortable'}</button>
      {changed&&<button type="button" className="if-reset" title="Restore filters, sorting and density for this view" onClick={()=>{menu.current?.querySelector('summary')?.focus({preventScroll:true});if(menu.current)menu.current.open=false;reset()}}><RotateCcw/>Reset view</button>}
    </div>
  </details>
}
