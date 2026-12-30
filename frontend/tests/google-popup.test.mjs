import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { prepareGooglePopup } from '../src/services/googlePopup.mjs'
test('Google preparation awaits session persistence and OAuth iframe before enabling', async () => {
  const calls = []
  let release
  const auth = { currentUser: null, authStateReady: async () => { calls.push('ready') },
    _popupRedirectResolver: { _initialize: async a => { assert.equal(a,auth); calls.push('iframe'); await new Promise(r => {release=r}) } } }
  let finished = false
  const ready = prepareGooglePopup(auth, async a => {assert.equal(a,auth); calls.push('session')}).then(v=>{finished=true;return v})
  await new Promise(r=>setImmediate(r))
  assert.deepEqual(calls,['ready','session','iframe'])
  assert.equal(finished,false)
  release()
  assert.equal(await ready,true)
})
test('preparation preserves existing session, fails if persistence fails and tolerates unavailable SDK warmup', async () => {
  const auth = {currentUser:{uid:'existing'},authStateReady:async()=>{}}
  assert.equal(await prepareGooglePopup(auth,assert.fail),false)
  auth.currentUser=null
  await assert.rejects(prepareGooglePopup(auth,async()=>{throw Error('storage')}),/storage/)
  assert.equal(await prepareGooglePopup(auth,async()=>{}),true)
  auth._popupRedirectResolver={_initialize:async()=>{throw Error('iframe')}}
  assert.equal(await prepareGooglePopup(auth,async()=>{}),true)
})
test('Google click does not await persistence or iframe and still checks approved identity',()=>{
  const src=readFileSync(new URL('../src/services/firebase.ts',import.meta.url),'utf8')
  const fn=src.match(/export async function signInWithGoogle\(\) \{[\s\S]*?\n\}/)[0]
  assert.match(fn,/const result = await signInWithPopup\(auth, provider\)/)
  assert.doesNotMatch(fn,/await (?:setPersistence|prepareGoogle)/)
  assert.match(fn,/return verified\(result.user\)/)
  const form=readFileSync(new URL('../src/features/auth/AuthForm.tsx',import.meta.url),'utf8')
  assert.match(form,/id="google"[^>]+!googleReady/)
  assert.match(form,/aria-describedby="google-error"/)
})
