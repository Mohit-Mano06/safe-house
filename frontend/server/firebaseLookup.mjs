// The Google Identity Toolkit endpoint validates the Firebase ID token.
// JWT payload data is used only after Google accepts the exact token.
export async function lookupIdentity(token, projectId, apiKey, request = fetch) {
  if (typeof token !== 'string' || token.length > 16000) throw new Error('invalid-token')
  const parts = token.split('.')
  if (parts.length !== 3) throw new Error('invalid-token')
  const header = JSON.parse(Buffer.from(parts[0],'base64url').toString())
  const claims = JSON.parse(Buffer.from(parts[1],'base64url').toString())
  const now = Date.now()/1000
  if (header.alg !== 'RS256' || !header.kid || claims.aud !== projectId ||
    claims.iss !== 'https://securetoken.google.com/'+projectId ||
    typeof claims.exp !== 'number' || claims.exp <= now ||
    typeof claims.iat !== 'number' || claims.iat > now+60 ||
    typeof claims.sub !== 'string' || !claims.sub) throw new Error('invalid-token')
  const response = await request('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(apiKey), {
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),
    signal:AbortSignal.timeout(9000),redirect:'error'
  })
  if (!response.ok) throw new Error(response.status === 400 || response.status === 401 ? 'invalid-token' : 'lookup-unavailable')
  const data=await response.json()
  const user=data.users?.length===1 && data.users[0]
  if (!user || user.localId!==claims.sub || user.disabled ||
    (user.validSince && Number(user.validSince)>claims.auth_time)) throw new Error('invalid-token')
  const setupComplete = hasLogin(user)
  return {...claims,setupComplete,uid:user.localId,email:user.email,email_verified:user.emailVerified===true}
}

export function hasLogin(user) {
  // Email links and passwords share the password provider. A provider ID
  // alone cannot tell us whether this member has set a password.
  const updated = user.passwordUpdatedAt ?? 0
  if (typeof updated !== 'number' || !Number.isFinite(updated) || updated < 0) throw new Error('lookup-unavailable')
  return updated > 0 || Boolean(user.passwordHash) ||
    user.providerUserInfo?.some(provider => provider.providerId === 'google.com') === true
}
