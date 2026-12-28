import test from 'node:test'
import assert from 'node:assert/strict'
import {approved,permitted,register} from '../server/policy.mjs'
const list='a@example.org,b@example.org,c@example.org,d@example.org'
const claims={uid:'test',email:'a@example.org',email_verified:true,firebase:{sign_in_provider:'password'}}
test('Only four exact addresses dispatch, same response for everyone',async()=>{
 const sent=[]
 for(const email of [...list.split(','),'a+alias@example.org','a@example.org.invalid',null,'']) {
  assert.deepEqual(await register(email,list,x=>sent.push(x)),{accepted:true})
 }
 assert.deepEqual(sent,list.split(','))
 assert.equal(approved(' A@example.org ',list),true)
 assert.equal(approved(claims.email,''),false)
})
test('Verified identity and membership required together',()=>{
 assert.ok(permitted(claims,list))
 for(const change of [{uid:''},{email_verified:false},{email_verified:'true'},{email:'other@example.org'},{firebase:{sign_in_provider:'anonymous'}}]){
  assert.ok(!permitted({...claims,...change},list))
 }
})
