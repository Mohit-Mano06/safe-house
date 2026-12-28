/** Client preview access only. Server authorization is checked separately. */
export function hasVerifiedEmail(user) {
  return Boolean(user && typeof user.email === 'string' && user.email.trim() && user.emailVerified === true)
}

export function shouldRedirectProjectRoute(path, loading, user) {
  return path === '/projects' && !loading && !hasVerifiedEmail(user)
}


// Preview access is limited to members provisioned in Firebase by the team.
// The API independently verifies signed ID tokens and the server-side email list.
const previewMemberIds = new Set([
  'sh_17da751d670a4840a132ddda5be149de',
  'sh_b357cbd690d441cc8add442b40c50938',
  'sh_53e14fbfbf15452680b3c14a120e636a',
  'sh_b10cc146efe14b918504c87c44083b6c',
])
export function isApprovedPreviewMember(user) {
  return hasVerifiedEmail(user) && previewMemberIds.has(user.uid)
}
