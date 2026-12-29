import { createMember } from '../server/invitations.mjs'
import { permitted } from '../server/policy.mjs'
import { lookupIdentity } from '../server/firebaseLookup.mjs'
const env = process.env
const projectId = env.VITE_FIREBASE_PROJECT_ID
const list = env.SAFEHOUSE_APPROVED_EMAILS
const origin = env.SAFEHOUSE_ORIGIN
export default async function handler(req,res) {
  res.setHeader('Cache-Control','private, no-store')
  if (!list || !projectId || !origin || !env.VITE_FIREBASE_API_KEY) return res.status(503).end()
  if (req.method === 'POST') {
    if (req.headers.origin !== origin || !req.headers['content-type']?.startsWith('application/json')) return res.status(403).end()
    try {
      await createMember(req.body,list,projectId,req.headers['x-vercel-oidc-token'] || env.VERCEL_OIDC_TOKEN)
    } catch {
      // Never log the submitted credential, email or upstream response.
      console.error('Firebase registration unavailable')
      return res.status(503).end()
    }
    return res.status(202).json({accepted:true})
  }
  if (req.method !== 'GET') return res.status(405).end()
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1]
  if (!token) return res.status(401).end()
  try {
    const claims = await lookupIdentity(token,projectId,env.VITE_FIREBASE_API_KEY)
    if (!permitted(claims,list)) return res.status(403).end()
    return res.status(200).json({id:claims.uid,setupComplete:claims.setupComplete})
  } catch (error) {
    if (error instanceof SyntaxError || error.message === 'invalid-token') return res.status(401).end()
    console.error('Firebase account lookup unavailable')
    return res.status(503).end()
  }
}
