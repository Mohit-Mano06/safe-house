import { hasVerifiedEmail } from './authPolicy.mjs'

// A profile identifies a user. Protected APIs must independently enforce access.
export async function loadProfile(user, base, request = fetch) {
  if (!hasVerifiedEmail(user)) throw new Error('unverified')
  const url = new URL(new URL(base).pathname === '/api/access' ? base : base.replace(/\/+$/, '') + '/auth/me')
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.username || url.password || url.search || url.hash ||
      !(url.protocol === 'https:' || (local && url.protocol === 'http:'))) throw new Error('invalid-api')
  const token = await user.getIdToken()
  const result = await request(url.href, {
    headers: { Authorization: 'Bearer ' + token },
    cache: 'no-store', redirect: 'error', credentials: 'omit', signal: AbortSignal.timeout(12000)
  })
  if (!result.ok) throw new Error('profile-' + result.status)
  const profile = await result.json()
  if (typeof profile?.id !== 'string' || !profile.id.trim()) throw new Error('invalid-profile')
  return profile
}

// Only the verified owner may learn that setup has already finished.
export async function requirePendingSetup(user, base, request = fetch) {
  const profile = await loadProfile(user, base, request)
  if (profile.id !== user.uid || typeof profile.setupComplete !== 'boolean') throw new Error('invalid-profile')
  if (profile.setupComplete) throw new Error('already-active')
  return user
}
