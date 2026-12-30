// Firebase 13.5.1 lazily initializes the OAuth event iframe on desktop.
// Warm the same resolver while the sign-in screen is idle. This optional
// SDK-internal optimization never opens a window or changes auth policy.
function within(promise, ms, timeoutValue) {
  let timer
  return Promise.race([promise, new Promise(resolve => {
    timer = setTimeout(() => resolve(timeoutValue), ms)
  })]).finally(() => clearTimeout(timer))
}

export async function prepareGooglePopup(auth, persistSession, timeout = 3000) {
  const timedOut = Symbol('timeout')
  if (await within(auth.authStateReady(), timeout, timedOut) === timedOut) return 'retry'
  if (auth.currentUser) return 'signed-in'
  if (await within(persistSession(auth), timeout, timedOut) === timedOut) return 'retry'
  if (auth.currentUser) return 'signed-in'
  const resolver = auth._popupRedirectResolver
  try {
    if (typeof resolver?._initialize === 'function') {
      const result = await within(resolver._initialize(auth), timeout, timedOut)
      // The optional iframe cannot block the official redirect method.
      if (result === timedOut) return auth.currentUser ? 'signed-in' : 'redirect'
    }
  } catch {
    // The public popup API can retry failed resolver initialization.
  }
  return auth.currentUser ? 'signed-in' : 'popup'
}
