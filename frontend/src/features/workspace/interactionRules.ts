export const isEditableTarget=(target:EventTarget|null)=>{
  const el=target as HTMLElement|null
  return !!el&&(el.isContentEditable===true||['INPUT','TEXTAREA','SELECT'].includes(el.tagName))
}
export function wrappedFocusIndex(index:number,count:number,backward:boolean){
  if(count<1)return -1
  if(index<0||index>=count)return backward?count-1:0
  return backward?(index+count-1)%count:(index+1)%count
}
export const searchNavigationKey=(key:string)=>key==='ArrowDown'||key==='ArrowUp'
type Bounds={left:number;right:number;top:number;bottom:number}
export function menuPlacement(trigger:Bounds,bounds:Bounds,optionCount:number){
  const desired=Math.min(optionCount*38+22,246)
  const below=Math.max(0,bounds.bottom-trigger.bottom-8)
  const above=Math.max(0,trigger.top-bounds.top-8)
  const flip=below<desired&&above>below
  const width=Math.min(270,Math.max(0,bounds.right-bounds.left-8))
  const alignRight=bounds.right-trigger.left<width&&trigger.right-bounds.left>=Math.min(166,width)
  return {above:flip,alignRight,maxHeight:Math.max(36,Math.min(246,flip?above:below)),maxWidth:Math.max(0,Math.min(270,alignRight?trigger.right-bounds.left:bounds.right-trigger.left))}
}

export function restoreWorkspaceFocus(opener:Element|null){
  if(document.querySelector('.ws dialog[open]'))return
  const visible=(el:Element|null):el is HTMLElement=>el instanceof HTMLElement&&el.isConnected&&el.getClientRects().length>0&&!el.closest('[inert]')
  const fallback=document.querySelector('.ws .ws-menu')
  const target=visible(opener)?opener:visible(fallback)?fallback:document.querySelector<HTMLElement>('.ws h1')
  target?.focus({preventScroll:true})
}
