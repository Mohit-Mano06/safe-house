import { passwordStrength } from '../src/features/auth/password.mjs'
import { hasLogin } from './firebaseLookup.mjs'
import { approved, normalize } from './policy.mjs'

const provider = '//iam.googleapis.com/projects/602119521571/locations/global/workloadIdentityPools/safehouse-preview/providers/vercel'
const scope = 'https://www.googleapis.com/auth/cloud-platform'

async function post(request, url, body, token) {
  const response = await request(url, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
    headers: {'Content-Type':'application/json', ...(token ? {Authorization:'Bearer '+token} : {})},
    body: JSON.stringify(body)
  })
  if (!response.ok) throw new Error('lookup-unavailable')
  return response.json()
}

// Google validates the deployment token against the restricted workload identity pool policy.
// Never log these credentials or forward them to the client.
async function credential(project, oidc, request) {
  if (!oidc || project !== 'safehouse-136b1') throw new Error('lookup-unavailable')
  const grant = await post(request, 'https://sts.googleapis.com/v1/token', {
    audience: provider, scope, grantType:'urn:ietf:params:oauth:grant-type:token-exchange',
    requestedTokenType:'urn:ietf:params:oauth:token-type:access_token',
    subjectTokenType:'urn:ietf:params:oauth:token-type:jwt', subjectToken:oidc
  })
  if (!grant.access_token) throw new Error('lookup-unavailable')
  return grant.access_token
}

export async function canCreate(project,oidc,request=fetch) {
  const token=await credential(project,oidc,request)
  const permission='firebaseauth.users.create'
  const result=await post(request,'https://cloudresourcemanager.googleapis.com/v1/projects/'+project+':testIamPermissions',
    {permissions:[permission]},token)
  return result.permissions?.includes(permission) === true
}

async function inspect(email, project, oidc, request) {
  const token=await credential(project,oidc,request)
  const data = await post(request,
    'https://identitytoolkit.googleapis.com/v1/projects/'+project+'/accounts:lookup',
    {email:[email]}, token)
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('lookup-unavailable')
  if (data.users !== undefined && !Array.isArray(data.users)) throw new Error('lookup-unavailable')
  return {users:data.users ?? [], token}
}

export async function pendingInvite(email, project, oidc, request = fetch) {
  const {users}=await inspect(email,project,oidc,request)
  const user=users.length === 1 && users[0]
  return Boolean(user?.localId && !user.disabled && normalize(user.email) === email && !hasLogin(user))
}

// Create only. Never set a password on an existing record, even if it appears unused.
export async function createMember(input, list, project, oidc, request = fetch) {
  const email = normalize(input?.email)
  const password = input?.password
  if (!approved(email,list) || typeof password !== 'string' ||
      password.length > 4096 || !passwordStrength(password).valid) return
  const {users,token} = await inspect(email,project,oidc,request)
  if (users.length) return
  await post(request,'https://identitytoolkit.googleapis.com/v1/accounts:signUp',
    {targetProjectId:project,email,password,emailVerified:false,returnSecureToken:false},token)
}
