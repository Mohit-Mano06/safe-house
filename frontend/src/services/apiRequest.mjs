// One request to the Safe House backend. Errors arrive as {code, message}.
export async function send(base, token, method, path, body, request = fetch) {
  if (!base) throw new Error('Set VITE_API_BASE_URL to the backend address.')
  const url = new URL(base.replace(/\/+$/, '') + path)
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  // Never send a token over plain HTTP to another machine.
  if (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) throw new Error('VITE_API_BASE_URL must use HTTPS.')
  const headers = {}
  if (token) headers.Authorization = 'Bearer ' + token
  if (body) headers['Content-Type'] = 'application/json'
  let response
  try {
    response = await request(url.href, {
      method, headers, body: body && JSON.stringify(body),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(12000),
    })
  } catch {
    throw new Error('Cannot reach the API at ' + url.origin + '. Is the backend running?')
  }
  if (response.status === 204) return undefined
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(response.status + ': ' + (data?.message || response.statusText))
  return data
}
