import test from 'node:test'
import assert from 'node:assert/strict'
import {matchesApprovedProfile} from '../src/services/authPolicy.mjs'
test('only verified accounts matching the server profile enter the workspace',()=>{
 const user={uid:'new-uid',email:'member@example.com',emailVerified:true}
 const profile={id:user.uid}
 assert.ok(matchesApprovedProfile(user,profile))
 assert.ok(!matchesApprovedProfile(user,null))
 assert.ok(!matchesApprovedProfile({...user,emailVerified:false},profile))
 assert.ok(!matchesApprovedProfile({...user,uid:'unapproved'},profile))
 assert.ok(!matchesApprovedProfile(null))
})
