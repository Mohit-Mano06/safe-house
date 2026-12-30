export function authErrorMessage(error) {
  if (error?.message === 'signup-unavailable') return 'Couldn’t create this account. Check your invitation, try Google, or sign in and use Forgot password.'
  if (error?.message === 'already-active') return 'Your account is active. Sign in with Google or your password. Use Forgot password to reset it.'
  if (error?.message === 'unverified') return 'Verify your email first. To resend the link, choose Create account and enter the same password.'
  if (error?.message === 'setup-refresh') return 'Your email link was accepted, but Firebase could not refresh the session. Try again in this tab.'
  if (error?.message === 'invalid-profile') return 'The workspace server returned an invalid response. Try again in this tab.'
  if (/^profile-5[0-9]{2}$/.test(error?.message || '')) return 'Workspace service unavailable. Try again in this tab.'
  if (error?.name === 'TypeError') return 'Could not reach the workspace service. Try again in this tab.'

  if (error?.message === 'google-redirect-missing') return 'Google sign-in did not finish. Try again, or use email sign-in.'
  if (error?.message === 'google-prepare-retry') return 'Google sign-in setup took too long. Try again, or use email sign-in.'
  if (error?.message === 'profile-403') return 'Workspace access denied. Contact your administrator.'
  if (error?.message === 'profile-401') return 'Your session expired. Please sign in again.'
  if (error?.message === 'profile-503' || error?.name === 'TimeoutError') return 'Workspace service unavailable. Please try again.'
  if (error?.message === 'bad-link' || ['auth/expired-action-code','auth/invalid-action-code','auth/invalid-email-link'].includes(error?.code)) return 'This link is invalid or has expired. Request a new verification link.'
  if (error?.code === 'auth/password-does-not-meet-requirements') return 'Choose a stronger password with upper and lowercase letters, a number and a symbol.'
  const code = error?.code
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/invalid-login-credentials':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Check your email and password. First visit? Choose Create account or sign in with Google.'
    case 'auth/invalid-email':
      return 'Enter a valid work email address.'
    case 'auth/user-disabled':
    case 'auth/admin-restricted-operation':
    case 'auth/operation-not-allowed':
      return 'This account or sign-in method is not available. Contact your SafeHouse administrator.'
    case 'auth/account-exists-with-different-credential':
      return 'Try the sign-in method you originally used for this email, or contact your administrator.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was cancelled. Try again when you are ready.'
    case 'auth/popup-blocked':
      return 'Google sign-in could not open a window. Try again, or use email sign-in.'
    case 'auth/unauthorized-domain':
    case 'auth/invalid-api-key':
    case 'auth/invalid-app-credential':
      return 'Authentication is not configured for this environment. Contact your administrator.'
    case 'auth/web-storage-unsupported':
      return 'Google sign-in requires browser storage. Try another browser or sign in with email.'
    case 'auth/network-request-failed':
      return 'Could not connect to authentication. Check your connection and try again.'
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a little and try again.'
    default:
      // Only application-controlled errors, never raw provider responses.
      if (error?.message === 'Your work email must be verified. Please contact your SafeHouse administrator to complete setup.') return error.message
      if (error?.message === 'Missing Firebase web configuration. Check .env.example.') return 'Authentication is not configured for this environment. Contact your administrator.'
      return 'Authentication could not be completed. Please try again or contact your administrator.'
  }
}
