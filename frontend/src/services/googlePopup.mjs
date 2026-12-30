// Firebase 13.5.1 lazily initializes the OAuth event iframe on desktop.
// Warm the same resolver while the sign-in screen is idle. This optional
// SDK-internal optimization never opens a window or changes auth policy.
export async function prepareGooglePopup(auth, persistSession) {
  await auth.authStateReady()
  if (auth.currentUser) return false
  await persistSession(auth)
  const resolver = auth._popupRedirectResolver
  try {
    if (typeof resolver?._initialize === 'function') await resolver._initialize(auth)
  } catch {
    // The public popup API can retry failed resolver initialization.
  }
  return !auth.currentUser
}
