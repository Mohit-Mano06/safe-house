import {test} from 'node:test'
import assert from 'node:assert/strict'
import {canCreate,pendingInvite} from '../server/invitations.mjs'

// Read-only deployment smoke check. No mail or personal data in build output.
test('deployed workload can query Firebase invitation state', {skip:!['preview','production'].includes(process.env.VERCEL_ENV)}, async t=>{
  const env=process.env
  const token=env.VERCEL_OIDC_TOKEN
  if (!token) throw new Error('No deployment identity')
  const emails=env.SAFEHOUSE_APPROVED_EMAILS.split(',').map(v=>v.trim().toLowerCase()).filter(Boolean)
  assert.ok(emails.length)
  async function checked(url,options) {
    const result=await fetch(url,options)
    const stage=url.startsWith('https://sts.')?'federation':'lookup'
    if(!result.ok) {
      const data=await result.json().catch(()=>({}))
      const reason=data.error?.details?.[0]?.reason || data.error?.status || data.error
      const code=typeof reason==='string' && /^[a-zA-Z_]+$/.test(reason)?reason:'unknown'
      throw new Error(stage+' failed '+result.status+' '+code)
    }
    return result
  }
  const flags=await Promise.all(emails.map(email=>pendingInvite(email,env.VITE_FIREBASE_PROJECT_ID,token,checked)))
  t.diagnostic('Firebase lookup OK, pending count '+flags.filter(Boolean).length+' of '+flags.length)
})

test('production can create invited users before publishing', {skip:process.env.VERCEL_ENV !== 'production'},async()=>{
  assert.equal(await canCreate(process.env.VITE_FIREBASE_PROJECT_ID,process.env.VERCEL_OIDC_TOKEN),true,
    'Missing production firebaseauth.users.create')
})
