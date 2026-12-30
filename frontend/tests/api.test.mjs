import { test } from 'node:test'
import assert from 'node:assert/strict'
import { send } from '../src/services/apiRequest.mjs'

const base = 'http://localhost:8000/api/v1'
const reply = (status, body) => async () => new Response(body && JSON.stringify(body), { status })

test('sends the token and body to the endpoint', async () => {
  let seen
  await send(base, 'tok', 'POST', '/projects/', { name: 'A' }, async (url, options) => {
    seen = { url, options }
    return new Response('{}', { status: 201 })
  })
  assert.equal(seen.url, base + '/projects/')
  assert.equal(seen.options.headers.Authorization, 'Bearer tok')
  assert.equal(seen.options.body, '{"name":"A"}')
})

test('handles empty replies and reports the API message', async () => {
  assert.equal(await send(base, 't', 'DELETE', '/issues/1', undefined, reply(204)), undefined)
  await assert.rejects(send(base, 't', 'GET', '/x', undefined, reply(403, { message: 'Not a member' })), /403: Not a member/)
})

test('never sends a token over plain HTTP to another host', async () => {
  const never = () => assert.fail('request must not be made')
  await assert.rejects(send('http://api.example.com', 't', 'GET', '/x', undefined, never), /HTTPS/)
  await assert.rejects(send('', 't', 'GET', '/x', undefined, never), /VITE_API_BASE_URL/)
})
