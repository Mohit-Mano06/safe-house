import test from 'node:test'
import assert from 'node:assert/strict'
import {laneAt,startBoardDrag} from '../src/features/workspace/boardDrag.ts'

test('nested card content resolves to its lane, excluding other boards and same-lane drops',()=>{
  const lane={dataset:{lane:'In Progress'}}
  const board={contains:el=>el===lane}
  const title={closest:()=>lane}
  assert.equal(laneAt(board,title,'To Do'),'In Progress')
  assert.equal(laneAt(board,title,'In Progress'),'')
  assert.equal(laneAt(board,null,'To Do'),'')
  assert.equal(laneAt(board,{closest:()=>({dataset:{lane:'Done'}})},'To Do'),'')
})

test('captured gestures distinguish clicks, cancel cleanly and use the release position',t=>{
  const drops=[]
  const node=()=>({dataset:{},style:{},setAttribute(){},removeAttribute(){}})
  const lane={...node(),dataset:{lane:'Done'}}
  const board={...node(),contains:el=>el===lane,querySelector:()=>lane}
  let captured=false,ghost=false
  const button=Object.assign(new EventTarget(),{
    children:[],closest:node,getBoundingClientRect:()=>({left:0,top:0,width:100}),
    setPointerCapture:()=>{captured=true},hasPointerCapture:()=>captured,
    releasePointerCapture:()=>{captured=false}
  })
  globalThis.window=new EventTarget()
  globalThis.document={
    createElement:()=>({...node(),remove:()=>{ghost=false}}),body:{append:()=>{ghost=true}},
    elementFromPoint:x=>x>100?{closest:()=>lane}:null
  }
  globalThis.CSS={escape:s=>s}
  t.after(()=>{delete globalThis.window;delete globalThis.document;delete globalThis.CSS})
  const begin=()=>startBoardDrag(button,board,{pointerId:1,clientX:0,clientY:0},'To Do',s=>drops.push(s))
  const send=(type,x)=>button.dispatchEvent(Object.assign(new Event(type),{pointerId:1,clientX:x,clientY:0}))
  const click=begin()
  send('pointermove',3)
  send('pointerup',3)
  assert.equal(click.dragged(),false)
  for(const stop of ['pointercancel','lostpointercapture','blur','Escape']){
    begin()
    send('pointermove',120)
    assert.ok(ghost)
    if(stop==='Escape')window.dispatchEvent(Object.assign(new Event('keydown'),{key:stop}))
    else if(stop==='blur')window.dispatchEvent(new Event('blur'))
    else send(stop,120)
    send('pointerup',120)
    assert.ok(!captured&&!ghost)
  }
  begin()
  send('pointermove',140)
  send('pointerup',50)
  assert.deepEqual(drops,[])
  begin()
  send('pointermove',40)
  send('pointerup',120)
  assert.deepEqual(drops,['Done'])
  assert.ok(!captured&&!ghost)
})
