import test from 'node:test'
import assert from 'node:assert/strict'
import { loadProfile } from '../src/services/profile.mjs'
const user = { email: 'sample@example.com', emailVerified: true, getIdToken: async () => 'test-only' }
const api = 'http://localhost:8000/api/v1/'
test('verified sign-in sends a bearer token to the versioned profile endpoint', async () => {
  const profile = await loadProfile(user, api, async (url, options) => {
    assert.equal(url, api + 'auth/me')
    assert.equal(options.headers.Authorization, 'Bearer test-only')
    assert.equal(options.redirect, 'error')
    return Response.json({id:'sample'})
  })
  assert.equal(profile.id, 'sample')
})
test('rejects unverified identities and insecure remote URLs before sending', async () => {
  const unexpected = () => assert.fail('unexpected network request')
  await assert.rejects(loadProfile(null,api,unexpected), /unverified/)
  await assert.rejects(loadProfile(user,'http://example.org/api/v1',unexpected), /invalid-api/)
})
for (const status of [401,403,503]) test('profile check rejects HTTP ' + status, async () => {
  await assert.rejects(loadProfile(user,api,async () => new Response(null,{status})), new RegExp('profile-' + status))
})
test('malformed profile does not complete sign-in', async () => {
  await assert.rejects(loadProfile(user,api,async () => Response.json({})), /invalid-profile/)
})
