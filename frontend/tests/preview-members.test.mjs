import test from 'node:test'
import assert from 'node:assert/strict'
import {isApprovedPreviewMember} from '../src/services/authPolicy.mjs'
test('preview admits only verified provisioned Firebase identities',()=>{
 const user={uid:'sh_b10cc146efe14b918504c87c44083b6c',email:'member@example.com',emailVerified:true}
 assert.ok(isApprovedPreviewMember(user))
 assert.ok(!isApprovedPreviewMember({...user,emailVerified:false}))
 assert.ok(!isApprovedPreviewMember({...user,uid:'unapproved'}))
 assert.ok(!isApprovedPreviewMember(null))
})
