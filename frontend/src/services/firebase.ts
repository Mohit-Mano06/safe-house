import { getApps, initializeApp } from 'firebase/app'
import {
  signInWithEmailLink, isSignInWithEmailLink, updatePassword, reload,
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  onIdTokenChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth'
import { authErrorMessage } from './authErrors.mjs'
import { hasVerifiedEmail, isApprovedPreviewMember } from './authPolicy.mjs'

let client: Auth | undefined

// The web config identifies the Firebase project; Admin credentials never belong here.
export function getWorkspaceAuth(): Auth {
  if (client) return client
  const options = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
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

// This preview has only sample project data. Firebase verifies the identity
// and the pre-provisioned member ID. Real workspace APIs must authorize tokens.
async function verified(user: User) {
  if (!isApprovedPreviewMember(user)) {
    await signOut(getWorkspaceAuth())
    throw new Error(!hasVerifiedEmail(user) ? 'unverified' : 'profile-403')
  }
  return user
}

export async function signInWithEmail(email: string, password: string, remember: boolean) {
  const auth = getWorkspaceAuth()
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence)
  const result = await signInWithEmailAndPassword(auth, email.trim(), password)
  return verified(result.user)
}

export async function signInWithGoogle() {
  const auth = getWorkspaceAuth()
  await setPersistence(auth, browserSessionPersistence)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  const result = await signInWithPopup(auth, provider)
  return verified(result.user)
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
    return onIdTokenChanged(auth, user => {
      if (!user) return onUser(null)
      if (!isApprovedPreviewMember(user)) {
        onUser(null)
        onError(authErrorMessage(new Error(!hasVerifiedEmail(user) ? 'unverified' : 'profile-403')))
        return
      }
      onUser(user)
    }, error => onError(authErrorMessage(error)))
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
  if (!isApprovedPreviewMember(user) || !user) throw new Error('Sign in with a verified work email first.')
  return user.getIdToken()
}

let link = location.pathname === '/register' && new URLSearchParams(location.search).get('mode') === 'signIn' ? location.href : ''
if (link) history.replaceState(null, '', '/register')
export const awaitingLink = () => Boolean(link)

// Keep the verification session separate from ordinary sign-in. Firebase owns
// session storage, and the app never writes email links or tokens to storage.
function registrationAuth() {
  const app = getApps().find(item => item.name === 'setup') || initializeApp(getWorkspaceAuth().app.options, 'setup')
  return getAuth(app)
}
async function validatedSetup(user: User) {
  if (!hasVerifiedEmail(user)) {
    try { await reload(user) }
    catch { throw new Error('setup-refresh') }
  }
  if (!hasVerifiedEmail(user)) throw new Error('unverified')
  if (!isApprovedPreviewMember(user)) {
    await signOut(registrationAuth())
    throw new Error('profile-403')
  }
  return user
}
// Resume a verified setup session after a refresh or a temporary interruption.
export async function resumeRegistration() {
  if (!link) {
    const setup = registrationAuth()
    await setup.authStateReady()
    if (isApprovedPreviewMember(setup.currentUser)) return setup.currentUser
  }
  return null
}
export async function beginRegistration(email: string) {
  const address = email.trim().toLowerCase()
  const setup = registrationAuth()
  await setup.authStateReady()
  await setPersistence(setup, browserSessionPersistence)
  if (setup.currentUser?.email?.toLowerCase() === address && setup.currentUser.emailVerified) {
    return validatedSetup(setup.currentUser)
  }
  if (setup.currentUser) await signOut(setup)
  if (!link) {
    const response = await fetch('/api/access', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({email:address}), redirect: 'error'
    })
    if (response.status !== 202) throw new Error('profile-503')
    return null
  }
  try {
    if (!isSignInWithEmailLink(setup, link)) throw new Error('bad-link')
    const result = await signInWithEmailLink(setup, address, link)
    link = ''
    return await validatedSetup(result.user)
  } catch (error) {
    if ((error as Error).message === 'bad-link' || ['auth/expired-action-code','auth/invalid-action-code','auth/invalid-email-link'].includes((error as {code?:string}).code || '')) link = ''
    throw error
  }
}
export async function finishRegistration(user: User, password: string) {
  const setup = registrationAuth()
  if (setup.currentUser !== user || !user.emailVerified || !user.email) throw new Error('bad-link')
  await validatedSetup(user)
  await updatePassword(user, password)
  await signOut(setup)
}
