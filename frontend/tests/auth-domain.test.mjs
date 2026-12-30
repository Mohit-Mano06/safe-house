import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { workspaceAuthDomain } from '../src/services/authDomain.mjs'

test('same-origin auth is limited to explicitly authorized HTTPS production host',()=>{
  const configured='safehouse-136b1.firebaseapp.com'
  assert.equal(workspaceAuthDomain(configured,'https://safehouse-team-preview.vercel.app'),'safehouse-team-preview.vercel.app')
  for(const origin of ['http://localhost:5173','http://safehouse-team-preview.vercel.app','https://safehouse-team-preview.vercel.app.example.org','https://another-preview.vercel.app'])
    assert.equal(workspaceAuthDomain(configured,origin),configured)
})
test('Firebase OAuth helper and init configuration use transparent Vercel rewrites, preserving the SPA routes',()=>{
  const config=JSON.parse(readFileSync(new URL('../vercel.json',import.meta.url),'utf8'))
  assert.equal(config.rewrites.find(r=>r.source==='/__/auth/:path*').destination,'https://safehouse-136b1.firebaseapp.com/__/auth/:path*')
  assert.equal(config.rewrites.find(r=>r.source==='/__/firebase/init.json').destination,'https://safehouse-136b1.firebaseapp.com/__/firebase/init.json')
  for(const source of ['/login','/register','/projects'])
    assert.equal(config.rewrites.find(r=>r.source===source).destination,'/index.html')
  assert.ok(!config.redirects)
  const auth=readFileSync(new URL('../src/services/firebase.ts',import.meta.url),'utf8')
  assert.match(auth,/authDomain: workspaceAuthDomain\(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, location.origin\)/)
  assert.match(auth,/return await verified\(result.user\)/)
})
