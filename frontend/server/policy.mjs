export const normalize = email => typeof email === 'string' ? email.trim().toLowerCase() : ''
export function approved(email, list) {
  const address = normalize(email)
  return !!address && (list || '').split(',').map(normalize).includes(address)
}
export function permitted(claims, list) {
  return claims?.email_verified === true && !!claims.uid &&
    ['password','google.com'].includes(claims.firebase?.sign_in_provider) && approved(claims.email,list)
}
export async function register(email, list, send) {
  if (approved(email, list)) await send(normalize(email))
  return {accepted:true}
}
