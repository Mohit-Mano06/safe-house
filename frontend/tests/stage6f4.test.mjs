import test from 'node:test'
import assert from 'node:assert/strict'
import {inspectorEligible,inspectorPosition,inspectorViewport} from '../src/features/workspace/inspectorRules.ts'
test('pinning is optional only for wide Issues and My work, never for creation',()=>{
 assert.equal(inspectorViewport,'(min-width: 1200px)')
 for(const page of ['Issues','My work','Board','Backlog','Overview','Members','Settings','Sprints']){
  assert.equal(inspectorEligible(page,true,false),['Issues','My work'].includes(page))
  assert.equal(inspectorEligible(page,false,false),false)
  assert.equal(inspectorEligible(page,true,true),false)
 }
})
test('inspector previous and next follow filtered order with project-qualified identity and no wrapping',()=>{
 const a={project:'A',id:'1'}, b={project:'B',id:'1'}, c={project:'A',id:'2'}
 assert.deepEqual(inspectorPosition([a,b,c],b),{index:1,previous:a,next:c})
 assert.deepEqual(inspectorPosition([c,a,b],c),{index:0,previous:null,next:a})
 assert.deepEqual(inspectorPosition([c,a,b],b),{index:2,previous:a,next:null})
 assert.deepEqual(inspectorPosition([a,c],b),{index:-1,previous:null,next:null})
 assert.deepEqual(inspectorPosition([],null),{index:-1,previous:null,next:null})
})
