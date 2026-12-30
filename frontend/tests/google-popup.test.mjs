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
  assert.equal(await ready,'popup')
})
test('preparation preserves existing session, fails if persistence fails and tolerates unavailable SDK warmup', async () => {
  const auth = {currentUser:{uid:'existing'},authStateReady:async()=>{}}
  assert.equal(await prepareGooglePopup(auth,assert.fail),'signed-in')
  auth.currentUser=null
  await assert.rejects(prepareGooglePopup(auth,async()=>{throw Error('storage')}),/storage/)
  assert.equal(await prepareGooglePopup(auth,async()=>{}),'popup')
  auth._popupRedirectResolver={_initialize:async()=>{throw Error('iframe')}}
  assert.equal(await prepareGooglePopup(auth,async()=>{}),'popup')
})
test('stalled optional iframe enables redirect instead of disabling Google indefinitely', async () => {
  const auth = {currentUser:null,authStateReady:async()=>{},_popupRedirectResolver:{_initialize:()=>new Promise(()=>{})}}
  assert.equal(await prepareGooglePopup(auth,async()=>{},10),'redirect')
})
test('stalled session or persistence offers retry without weakening session policy', async () => {
  const never = () => new Promise(()=>{})
  assert.equal(await prepareGooglePopup({currentUser:null,authStateReady:never},assert.fail,10),'retry')
  assert.equal(await prepareGooglePopup({currentUser:null,authStateReady:async()=>{}},never,10),'retry')
})
test('Google click does not await persistence or iframe and still checks approved identity',()=>{
  const src=readFileSync(new URL('../src/services/firebase.ts',import.meta.url),'utf8')
  const fn=src.match(/export async function signInWithGoogle\(redirectOnly = false\) \{[\s\S]*?\n\}/)[0]
  assert.match(fn,/const result = await signInWithPopup\(auth, provider\)/)
  assert.doesNotMatch(fn,/await (?:setPersistence|prepareGoogle)/)
  assert.match(fn,/return verified\(result.user\)/)
  const form=readFileSync(new URL('../src/features/auth/AuthForm.tsx',import.meta.url),'utf8')
  assert.match(form,/id="google"[^>]+googleReady === 'preparing'/)
  assert.doesNotMatch(form,/id="google"[^>]+googleReady === 'signed-in'/)
  assert.match(form,/if \(await signedInMember\(\)\) return complete\(method\)/)
  assert.match(form,/googleReady === 'retry' \? 'Retry Google sign-in'/)
  assert.match(form,/signInWithGoogle\(mode === 'redirect'\)/)
  assert.match(fn,/if \(!redirectOnly\)/)
  assert.match(form,/aria-describedby="google-error"/)
})

test('only popup-blocked redirects in the same tab and return rechecks approved identity', () => {
  const src=readFileSync(new URL('../src/services/firebase.ts',import.meta.url),'utf8')
  assert.match(src,/code !== 'auth\/popup-blocked'\) throw error/)
  assert.match(src,/sessionStorage.setItem\(googleRedirectKey, '1'\)/)
  assert.match(src,/return await signInWithRedirect\(auth, provider\)/)
  assert.match(src,/const result = await getRedirectResult\(getWorkspaceAuth\(\)\)/)
  assert.match(src,/if \(!result\) throw new Error\('google-redirect-missing'\)/)
  assert.match(src,/return await verified\(result.user\)/)
  const form=readFileSync(new URL('../src/features/auth/AuthForm.tsx',import.meta.url),'utf8')
  assert.match(form,/then\(finishGoogleRedirect\).then\(user => \{/)
  assert.match(form,/if \(active && user\) navigate\('\/projects', true\)/)
})
