import test from 'node:test'
import assert from 'node:assert/strict'
import { authErrorMessage } from '../src/services/authErrors.mjs'
import { hasVerifiedEmail, shouldRedirectProjectRoute } from '../src/services/authPolicy.mjs'

test('incorrect credentials do not disclose whether an account exists', () => {
  assert.equal(authErrorMessage({ code: 'auth/user-not-found' }), authErrorMessage({ code: 'auth/wrong-password' }))
})
test('popup cancellation gives a recoverable error', () => {
  assert.match(authErrorMessage({ code: 'auth/popup-closed-by-user' }), /cancelled/i)
})
test('provider error details are never shown raw', () => {
  assert.doesNotMatch(authErrorMessage({ message: 'internal token value' }), /internal token value/)
})
test('sample workspace requires a verified email identity', () => {
  assert.equal(hasVerifiedEmail(null), false)
  assert.equal(hasVerifiedEmail({ email: 'test@example.com', emailVerified: false }), false)
  assert.equal(hasVerifiedEmail({ email: '', emailVerified: true }), false)
  assert.equal(hasVerifiedEmail({ email: 'test@example.com', emailVerified: true }), true)
})
test('direct project links wait for Firebase and then fail closed', () => {
  assert.equal(shouldRedirectProjectRoute('/projects', true, null), false)
  assert.equal(shouldRedirectProjectRoute('/projects', false, null), true)
  assert.equal(shouldRedirectProjectRoute('/projects', false, { email: 'test@example.com', emailVerified: false }), true)
  assert.equal(shouldRedirectProjectRoute('/projects', false, { email: 'test@example.com', emailVerified: true }), false)
  assert.equal(shouldRedirectProjectRoute('/', false, null), false)
})
