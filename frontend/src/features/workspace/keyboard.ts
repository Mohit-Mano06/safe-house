export const navigationKeys=['ArrowDown','ArrowUp','Home','End']
// A title Enter and a bubbled Ctrl/Cmd+Enter must never both submit.
export function issueSubmitKey(event:{key:string;ctrlKey:boolean;metaKey:boolean;repeat:boolean;isComposing:boolean;defaultPrevented:boolean},source:'title'|'form'){
  if(event.defaultPrevented||event.isComposing||event.key!=='Enter')return false
  return source==='title'?!event.ctrlKey&&!event.metaKey:event.ctrlKey||event.metaKey
}
export function nextOptionIndex(index:number,length:number,key:string){
  if(!length)return -1
  if(key==='Home')return 0
  if(key==='End')return length-1
  if(key==='ArrowDown')return index<0||index>=length-1?0:index+1
  if(key==='ArrowUp')return index<=0||index>=length?length-1:index-1
  return Math.max(0,Math.min(index,length-1))
}
