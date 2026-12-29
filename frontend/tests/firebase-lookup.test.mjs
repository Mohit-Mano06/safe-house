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
import { requirePendingSetup } from '../src/services/profile.mjs'
const member = {uid:'uid',email:'member@example.com',emailVerified:true,getIdToken:async()=>token()}
const check = fields => requirePendingSetup(member,'https://example.com/api/access', async (url, options) => {
  assert.equal(options.headers.Authorization,'Bearer '+token())
  const claims = await lookupIdentity(token(),project,'test',async()=>Response.json({users:[
    {localId:'uid',email:member.email,emailVerified:true,providerUserInfo:[{providerId:'password'}],...fields}
  ]}))
  return Response.json({id:claims.uid,setupComplete:claims.setupComplete})
})
test('email link alone allows initial setup', async()=>{
  assert.equal(await check({}), member)
})
test('completed password and Google accounts cannot repeat activation', async()=>{
  for(const fields of [{passwordUpdatedAt:now*1000},{passwordHash:'redacted'},{providerUserInfo:[{providerId:'google.com'}]}])
    await assert.rejects(check(fields),/already-active/)
})
test('recheck before saving catches setup completed in another tab',async()=>{
  await check({passwordUpdatedAt:0})
  await assert.rejects(check({passwordUpdatedAt:now*1000}),/already-active/)
})
test('unavailable, mismatched or incomplete status cannot unlock setup',async()=>{
  for(const result of [{id:'uid'},{id:'other',setupComplete:false},{id:'uid',setupComplete:'false'}])
    await assert.rejects(requirePendingSetup(member,'https://example.com/api/access',async()=>Response.json(result)),/invalid-profile/)
  await assert.rejects(requirePendingSetup(member,'https://example.com/api/access',async()=>new Response(null,{status:503})),/profile-503/)
})
test('access API returns only setup status and UID to verified approved owner',async t=>{
  Object.assign(process.env,{VITE_FIREBASE_PROJECT_ID:project,VITE_FIREBASE_API_KEY:'test',SAFEHOUSE_ORIGIN:'https://example.com',SAFEHOUSE_APPROVED_EMAILS:member.email})
  const {default:handler} = await import('../api/access.js')
  const res = {setHeader(){},status(code){this.code=code; return this},end(){},json(data){this.data=data}}
  const request = {method:'GET',headers:{}}
  await handler(request,res)
  assert.equal(res.code,401)
  const record = {localId:'uid',email:member.email,emailVerified:true,passwordUpdatedAt:now*1000}
  t.mock.method(globalThis,'fetch',async()=>Response.json({users:[record]}))
  request.headers.authorization='Bearer '+token({firebase:{sign_in_provider:'password'}})
  await handler(request,res)
  assert.equal(res.code,200)
  assert.deepEqual(res.data,{id:'uid',setupComplete:true})
  record.emailVerified=false
  await handler(request,res)
  assert.equal(res.code,403)
  record.emailVerified=true
  record.email='unapproved@example.org'
  await handler(request,res)
  assert.equal(res.code,403)
})
