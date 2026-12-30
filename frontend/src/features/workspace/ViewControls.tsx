import {Rows3,RotateCcw} from 'lucide-react'
import {useRef} from 'react'
import {Choice} from './Drawer'
import {changedFilters,type FilterView} from './filterRules'
import {defaultView,sortLabel,sortOptions,type ViewPreferences} from './viewPreferences'

export function ViewControls({view,value,change,reset}:{view:FilterView;value:ViewPreferences;change:(value:ViewPreferences)=>void;reset:()=>void}){
  const density=useRef<HTMLButtonElement>(null)
  const changed=value.compact||value.sort!==defaultView(view).sort||changedFilters(view,value.filters).length>0
  return <>
    <Choice label="Sort" options={sortOptions[view]} value={value.sort} display={sortLabel} change={sort=>change({...value,sort})}/>
    <button ref={density} type="button" className="ws-density" aria-label="Compact view" aria-pressed={value.compact} onClick={()=>change({...value,compact:!value.compact})}><Rows3/>{value.compact?'Compact':'Comfortable'}</button>
    {changed&&<button type="button" className="if-reset" title="Restore filters, sorting and density for this view" onClick={()=>{density.current?.focus({preventScroll:true});reset()}}><RotateCcw/>Reset view</button>}
  </>
}
