import test from 'node:test'
import assert from 'node:assert/strict'
import {lookupIdentity} from '../server/firebaseLookup.mjs'
const project='safehouse-example', now=Math.floor(Date.now()/1000)
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
const token=(claims={})=>[encode({alg:'RS256',kid:'key'}),encode({aud:project,iss:'https://securetoken.google.com/'+project,sub:'uid',iat:now,exp:now+60,auth_time:now,...claims}),'signature'].join('.')
test('Google lookup determines verified identity',async()=>{
 const t=token()
 const result=await lookupIdentity(t,project,'test',async(url,options)=>{
  assert.ok(url.startsWith('https://identitytoolkit.googleapis.com/v1/accounts:lookup?'))
  assert.equal(JSON.parse(options.body).idToken,t)
  return Response.json({users:[{localId:'uid',email:'member@example.com',emailVerified:true}]})
 })
 assert.equal(result.uid,'uid'); assert.equal(result.email_verified,true)
})
test('expired, wrong-project, rejected and disabled users are denied',async()=>{
 const never=()=>assert.fail('unexpected request')
 await assert.rejects(lookupIdentity(token({exp:now-10}),project,'test',never))
 await assert.rejects(lookupIdentity(token({aud:'another'}),project,'test',never))
 await assert.rejects(lookupIdentity(token(),project,'test',async()=>new Response(null,{status:400})))
 await assert.rejects(lookupIdentity(token(),project,'test',async()=>Response.json({users:[{localId:'uid',disabled:true}]})))
})
