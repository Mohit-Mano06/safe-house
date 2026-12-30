import { loadProfile } from './profile.mjs'
import { getApps, initializeApp } from 'firebase/app'
import {
  sendEmailVerification, inMemoryPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  onIdTokenChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth'
import { authErrorMessage } from './authErrors.mjs'
import { hasVerifiedEmail, matchesApprovedProfile } from './authPolicy.mjs'
import { prepareGooglePopup } from './googlePopup.mjs'
import { workspaceAuthDomain } from './authDomain.mjs'

let client: Auth | undefined

// The web config identifies the Firebase project; Admin credentials never belong here.
export function getWorkspaceAuth(): Auth {
  if (client) return client
  const options = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: workspaceAuthDomain(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, location.origin),
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }
  if (Object.values(options).some(value => !value?.trim())) {
    throw new Error('Missing Firebase web configuration. Check .env.example.')
  }
  const app = getApps().find(app => app.name === 'safehouse') || initializeApp(options, 'safehouse')
  client = getAuth(app)
  return client
}

const checks = new WeakMap<User, Promise<User>>()
function verified(user: User) {
  const existing = checks.get(user)
  if (existing) return existing
  const check = (async () => {
    if (!hasVerifiedEmail(user)) throw new Error('unverified')
    const profile = await loadProfile(user, location.origin + '/api/access')
    if (!matchesApprovedProfile(user, profile)) throw new Error('profile-403')
    return user
  })().finally(() => checks.delete(user))
  checks.set(user, check)
  return check
}

export async function signInWithEmail(email: string, password: string, remember: boolean) {
  const auth = getWorkspaceAuth()
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
  const result = await signInWithEmailAndPassword(auth, email.trim(), password)
  return verified(result.user)
}

export function prepareGoogleSignIn() {
  return prepareGooglePopup(getWorkspaceAuth(), (auth: Auth) => setPersistence(auth, browserSessionPersistence))
}

export async function signInWithGoogle(redirectOnly = false) {
  const auth = getWorkspaceAuth()
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  if (!redirectOnly) {
    try {
      const result = await signInWithPopup(auth, provider)
      return verified(result.user)
    } catch (error) {
      if ((error as { code?: string })?.code !== 'auth/popup-blocked') throw error
    }
  }
  // Use redirect for a blocked popup or timed-out optional warmup, never
  // for denied/cancelled access.
  sessionStorage.setItem(googleRedirectKey, '1')
  try {
    return await signInWithRedirect(auth, provider)
  } catch (redirectError) {
    sessionStorage.removeItem(googleRedirectKey)
    throw redirectError
  }
}

const googleRedirectKey = 'safehouse:google-redirect'
let resumedGoogle: Promise<User | null> | undefined

export function finishGoogleRedirect(): Promise<User | null> {
  if (resumedGoogle) return resumedGoogle
  if (sessionStorage.getItem(googleRedirectKey) !== '1') return Promise.resolve(null)
  resumedGoogle = Promise.resolve().then(async () => {
    try {
      const result = await getRedirectResult(getWorkspaceAuth())
      if (!result) throw new Error('google-redirect-missing')
      return await verified(result.user)
    } finally {
      sessionStorage.removeItem(googleRedirectKey)
      resumedGoogle = undefined
    }
  })
  return resumedGoogle
}

export async function resetWorkspacePassword(email: string) {
  try {
    await sendPasswordResetEmail(getWorkspaceAuth(), email.trim())
  } catch (error) {
    // Do not disclose whether an address has a Firebase account.
    if ((error as { code?: string })?.code !== 'auth/user-not-found') throw error
  }
}

export function watchWorkspaceAuth(onUser: (user: User | null) => void, onError: (message: string) => void) {
  try {
    const auth = getWorkspaceAuth()
    let revision = 0
    const unsubscribe = onIdTokenChanged(auth, async user => {
      const id = ++revision
      if (!user) return onUser(null)
      try {
        await verified(user)
        if (id === revision && auth.currentUser === user) onUser(user)
      } catch {
        if (id !== revision) return
        onUser(null)
        if (auth.currentUser === user) await signOut(auth)
      }
    }, error => onError(authErrorMessage(error)))
    return () => { revision++; unsubscribe() }
  } catch (error) {
    onError(authErrorMessage(error))
    return () => {}
  }
}

export async function signOutWorkspace() {
  await signOut(getWorkspaceAuth())
}

// For the forthcoming backend integration. Never log, persist or put this token in a URL.
export async function getWorkspaceIdToken() {
  const user = getWorkspaceAuth().currentUser
  if (!user) throw new Error('unverified')
  await verified(user)
  return user.getIdToken()
}

export async function signedInMember() {
  const auth = getWorkspaceAuth()
  await auth.authStateReady()
  return auth.currentUser ? verified(auth.currentUser) : null
}

// A separate, memory-only session proves the submitted password before a
// verification message is sent. It never opens a workspace session.
export async function createAccount(email: string, password: string) {
  const address = email.trim().toLowerCase()
  const response = await fetch('/api/access', {
    method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({email:address,password}), redirect:'error', cache:'no-store',
    signal: AbortSignal.timeout(25000)
  })
  if (response.status !== 202) throw new Error('profile-503')
  const app = getApps().find(item => item.name === 'setup') || initializeApp(getWorkspaceAuth().app.options, 'setup')
  const setup = getAuth(app)
  await setPersistence(setup, inMemoryPersistence)
  try {
    const {user} = await signInWithEmailAndPassword(setup,address,password)
    if (user.emailVerified) throw new Error('already-active')
    const returnOrigin = import.meta.env.DEV
      ? 'https://safehouse-team-preview.vercel.app' : location.origin
    await sendEmailVerification(user, {url:returnOrigin+'/login'})
  } catch (err) {
    const code = (err as {code?:string}).code
    if (['auth/invalid-credential','auth/user-not-found','auth/wrong-password','auth/invalid-login-credentials'].includes(code || ''))
      throw new Error('signup-unavailable', { cause: err })
    throw err
  } finally {
    await signOut(setup)
  }
}
