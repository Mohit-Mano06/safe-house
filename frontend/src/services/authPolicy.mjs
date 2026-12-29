/** Client preview access only. Server authorization is checked separately. */
export function hasVerifiedEmail(user) {
  return Boolean(user && typeof user.email === 'string' && user.email.trim() && user.emailVerified === true)
}

export function shouldRedirectProjectRoute(path, loading, user) {
  return path === '/projects' && !loading && !hasVerifiedEmail(user)
}


// The server validates the Firebase token and current approved email list.
// A newly created account can have a different UID from an earlier test account.
export function matchesApprovedProfile(user, profile) {
  return hasVerifiedEmail(user) && Boolean(user.uid) && profile?.id === user.uid
}
