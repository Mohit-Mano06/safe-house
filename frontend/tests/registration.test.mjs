import test from 'node:test'
import assert from 'node:assert/strict'
import {permitted} from '../server/policy.mjs'
const list='a@example.org,b@example.org,c@example.org,d@example.org'
const claims={uid:'test',email:'a@example.org',email_verified:true,firebase:{sign_in_provider:'password'}}
test('Verified identity and membership required together',()=>{
 assert.ok(permitted(claims,list))
 for(const change of [{uid:''},{email_verified:false},{email_verified:'true'},{email:'other@example.org'},{firebase:{sign_in_provider:'anonymous'}}]){
  assert.ok(!permitted({...claims,...change},list))
 }
})
import {createMember,canCreate} from '../server/invitations.mjs'
const address='a@example.org'
const project='safehouse-136b1'
const invite={email:address,localId:'test'}

const input={email:' A@example.org ',password:'example-only-42!'}
const mock=(users,created)=>async(url,init)=>{
  if(url==='https://sts.googleapis.com/v1/token')return Response.json({access_token:'short-test'})
  assert.equal(init.headers.Authorization,'Bearer short-test')
  if(url.endsWith('accounts:lookup')){
    assert.deepEqual(JSON.parse(init.body),{email:[address]})
    return Response.json({users})
  }
  assert.equal(url,'https://identitytoolkit.googleapis.com/v1/accounts:signUp')
  created.push(JSON.parse(init.body))
  return Response.json({localId:'new'})
}
test('create only a missing approved account, always unverified',async()=>{
  const created=[]
  await createMember({...input,emailVerified:true},list,project,'test',mock([],created))
  assert.deepEqual(created,[{email:address,password:input.password,emailVerified:false,returnSecureToken:false,targetProjectId:project}])
})
test('existing records including preprovisioned accounts never get overwritten',async()=>{
  const created=[]
  for(const user of [invite,{...invite,disabled:true},{...invite,emailVerified:true},{...invite,passwordUpdatedAt:1}])
    await createMember(input,list,project,'test',mock([user],created))
  assert.deepEqual(created,[])
})
test('unapproved or invalid requests cannot invoke IAM',async()=>{
  for(const fields of [{email:'other@example.org'},{password:'weak'},{email:null},{password:123}])
    await createMember({...input,...fields},list,project,'test',assert.fail)
})
test('no account creation on lookup failure',async()=>{
  await assert.rejects(createMember(input,list,project,'test',async()=>new Response(null,{status:403})))
})
test('production preflight checks only creation permission',async()=>{
  for(const allowed of [true,false]){
    assert.equal(await canCreate(project,'test',async(url,init)=>{
      if(url.includes('sts.googleapis.com'))return Response.json({access_token:'short-test'})
      assert.ok(url.endsWith(':testIamPermissions'))
      assert.deepEqual(JSON.parse(init.body),{permissions:['firebaseauth.users.create']})
      return Response.json(allowed?{permissions:['firebaseauth.users.create']}:{})
    }),allowed)
  }
})
