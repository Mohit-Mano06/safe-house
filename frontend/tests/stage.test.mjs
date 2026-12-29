import test from 'node:test'
import assert from 'node:assert/strict'
import { passwordStrength } from '../src/features/auth/password.mjs'
import { listProjects, projectError } from '../src/features/projects/filter.mjs'
const projects = [
  { name: 'Tide', key: 'TDE', role: 'Viewer' },
  { name: 'SafeHouse', key: 'SH', role: 'Admin' },
  { name: 'Orbit', key: 'ORB', role: 'Member' },
]
test('password meter advances with each requirement', () =>
  assert.deepEqual(
    ['', 'short', 'abcdefghijkl', 'abcdefghijkl1', 'abcdefghijkl1!'].map(
      (p) => passwordStrength(p).percent,
    ),
    [0, 25, 50, 75, 100],
  ))
test('spaces do not satisfy the symbol rule', () =>
  assert.equal(passwordStrength('long password 1').valid, false))
test('minimum valid password', () => assert.equal(passwordStrength('abcdefghij1!').valid, true))
test('project search handles whitespace, case and keys', () =>
  assert.deepEqual(listProjects(projects, ' tDe ', 'recent'), [projects[0]]))
test('sort by name leaves recent order intact', () => {
  assert.deepEqual(
    listProjects(projects, '', 'alpha').map((p) => p.key),
    ['ORB', 'SH', 'TDE'],
  )
  assert.equal(projects[0].key, 'TDE')
})
test('role ordering', () =>
  assert.deepEqual(
    listProjects(projects, '', 'role').map((p) => p.key),
    ['SH', 'ORB', 'TDE'],
  ))
test('invalid names and keys', () => {
  assert.ok(projectError(projects, '  ', 'NEW'))
  for (const k of ['', '1test', 'abc_', 'ABCDEFGHIJK', 'sh'])
    assert.ok(projectError(projects, 'Project', k))
})
test('new project key', () => assert.equal(projectError(projects, 'New', 'N2'), ''))

test('picker uses the design limits and checks duplicates case-insensitively', () => {
  for (const name of [' a ', 'x'.repeat(121)]) assert.ok(projectError(projects, name, 'AB'))
  for (const key of ['A', 'sh', 'A1234567890']) assert.ok(projectError(projects, 'New', key))
  assert.equal(projectError(projects, 'x'.repeat(120), 'Z123456789'), '')
})
test('project keys are suggested and recency ordering preserves unseen projects', async () => {
  const { suggestKey } = await import('../src/features/projects/filter.mjs')
  assert.equal(suggestKey('SafeHouse'), 'SH')
  assert.equal(suggestKey(' 123 Orbit'), 'ORB')
  assert.equal(suggestKey('Safe House'), 'SH')
  assert.deepEqual(listProjects(projects, '', 'recent', ['SH']).map(p => p.key), ['SH','TDE','ORB'])
  assert.deepEqual(listProjects(projects, '', 'key').map(p => p.key), ['ORB','SH','TDE'])
})
