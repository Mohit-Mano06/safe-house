import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'

const source = name => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8')

// The auth service tests do not cover which components the real entry point mounts.
// Verify that a stale preview App cannot silently bypass the tested Firebase flow.
test('application entry point mounts the guarded Firebase workspace, not preview pages', () => {
  const main = source('main.tsx')
  const app = source('App.tsx')
  assert.match(main, /import\s+App\s+from\s+['"]\.\/App['"]/)
  assert.match(main, /<App\s*\/>/)
  assert.doesNotMatch(app, /from\s+['"]\.\/pages\//)
  assert.match(app, /from\s+['"]\.\/features\/auth\/AuthShell['"]/)
  assert.match(app, /from\s+['"]\.\/services\/firebase['"]/)
  assert.match(app, /watchWorkspaceAuth\s*\(/)
  assert.match(app, /shouldRedirectProjectRoute\s*\(path,\s*session\.loading,\s*session\.user\)/)
  assert.match(app, /<AuthShell\b[^>]*user=\{session\.user\}[^>]*initializing=\{session\.loading\}/)
  assert.doesNotMatch(app, /onPreview\s*=/)
  const shell = source('features/auth/AuthShell.tsx')
  assert.match(shell, /dock\s*&&\s*user\s*&&\s*<Projects\b/)
})
