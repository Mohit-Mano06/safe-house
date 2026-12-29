// A single captured pointer owns the gesture. Resolve the lane under the
// actual release position, even if the final move event was coalesced.
export function laneAt(board:HTMLElement, hit:Element|null, source:string) {
  const lane=hit?.closest<HTMLElement>('[data-lane]')
  if(!lane || !board.contains(lane) || lane.dataset.lane===source)return ''
  return lane.dataset.lane ?? ''
}

export function startBoardDrag(
  button:HTMLButtonElement, board:HTMLElement, start:PointerEvent,
  source:string, drop:(status:string)=>void, preview?:string
){
  const {pointerId,clientX:x,clientY:y}=start
  const rect=button.getBoundingClientRect()
  const controller=new AbortController()
  const options={signal:controller.signal}
  let ghost:HTMLElement|undefined
  let over:HTMLElement|null=null
  const ticket=button.closest('article')!
  const destination=(e:PointerEvent)=>laneAt(board,document.elementFromPoint(e.clientX,e.clientY),source)
  function move(e:PointerEvent){
    if(e.pointerId!==pointerId)return
    if(!ghost){
      if(Math.hypot(e.clientX-x,e.clientY-y)<6)return
      ghost=document.createElement('div')
      ghost.className='sb-ghost'
      ghost.setAttribute('aria-hidden','true')
      ghost.style.width=rect.width+'px'
      if(preview){
        ghost.style.width='min(300px,80vw)'
        ghost.textContent=preview
      }else for(const child of button.children)ghost.append(child.cloneNode(true))
      document.body.append(ghost)
      ticket.dataset.drag='true'
      board.dataset.dragging='true'
    }
    ghost.style.transform='translate3d('+(rect.left+e.clientX-x)+'px,'+(rect.top+e.clientY-y)+'px,0)'
    const status=destination(e)
    if(over?.dataset.lane!==status){
      over?.removeAttribute('data-over')
      over=status?board.querySelector<HTMLElement>('[data-lane="'+CSS.escape(status)+'"]'):null
      over?.setAttribute('data-over','true')
    }
  }
  function finish(){
    controller.abort()
    ghost?.remove()
    over?.removeAttribute('data-over')
    ticket.removeAttribute('data-drag')
    board.removeAttribute('data-dragging')
    if(button.hasPointerCapture(pointerId))button.releasePointerCapture(pointerId)
  }
  function cancel(e:PointerEvent){
    if(e.pointerId===pointerId)finish()
  }
  button.setPointerCapture(pointerId)
  button.addEventListener('pointermove',move,options)
  button.addEventListener('pointerup',e=>{
    if(e.pointerId!==pointerId)return
    const status=ghost?destination(e):''
    finish()
    if(status)drop(status)
  },options)
  button.addEventListener('pointercancel',cancel,options)
  button.addEventListener('lostpointercapture',cancel,options)
  window.addEventListener('blur',finish,options)
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();finish()}
  },options)
  return {finish,dragged:()=>!!ghost}
}
