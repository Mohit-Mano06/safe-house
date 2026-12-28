import { permitted, register } from '../server/policy.mjs'
import { lookupIdentity } from '../server/firebaseLookup.mjs'
const env = process.env
const projectId = env.VITE_FIREBASE_PROJECT_ID
const list = env.SAFEHOUSE_APPROVED_EMAILS
const origin = env.SAFEHOUSE_ORIGIN
async function send(email) {
  const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=' + encodeURIComponent(env.VITE_FIREBASE_API_KEY), {
    method:'POST', headers:{'Content-Type':'application/json'},
    body: JSON.stringify({requestType:'EMAIL_SIGNIN',email,continueUrl:origin+'/register',canHandleCodeInApp:true}),
    signal:AbortSignal.timeout(9000)
  })
  if (!response.ok) throw new Error('mail-unavailable')
}
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  if (!list || !projectId || !origin || !env.VITE_FIREBASE_API_KEY) return res.status(503).end()
  if (req.method === 'POST') {
    if (req.headers.origin !== origin || !req.headers['content-type']?.startsWith('application/json')) return res.status(403).end()
    try { return res.status(202).json(await register(req.body?.email,list,send)) }
    catch { console.error('Registration email could not be dispatched'); return res.status(202).json({accepted:true}) }
  }
  if (req.method !== 'GET') return res.status(405).end()
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
  if (!token) return res.status(401).end()
  try {
    const claims = await lookupIdentity(token,projectId,env.VITE_FIREBASE_API_KEY)
    if (!permitted(claims,list)) return res.status(403).end()
    return res.status(200).json({id:claims.uid})
  } catch { return res.status(401).end() }
}
