import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../src/features/workspace/'+p,import.meta.url),'utf8')
const css=read('workspaceVisual.css')
const restored=css.slice(css.indexOf('/* 6F.6'))
const luminance=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
const ratio=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05)
test('6F.6 restores layered materials without per-card backdrop blur or moving work rows',()=>{
 assert.match(restored,/\.ws\{\s*background:radial-gradient/)
 assert.match(restored,/\.ws aside\{\s*background:radial-gradient/)
 assert.match(restored,/\.ws \.sb-ticket,\.ws \.ws-list button\.ws-card\{background:linear-gradient/)
 assert.match(restored,/transform:none/)
 assert.equal((css.match(/backdrop-filter:blur\(/g)||[]).length,1)
 assert.doesNotMatch(read('inspector.css'),/backdrop-filter:\s*blur/)
 assert.match(read('inspector.css'),/background:radial-gradient/)
 assert.match(restored,/prefers-reduced-transparency:reduce/)
 assert.match(restored,/forced-colors:active/)
 assert.match(restored,/prefers-reduced-motion:no-preference/)
 assert.match(restored,/body\.still #authShell #picker \.project-card:hover/)
})
test('6F.6 action gradient endpoints and representative material color samples retain text contrast',()=>{
 for(const bg of ['#3b6ae1','#2349b4','#2d61d1'])assert.ok(ratio('#ffffff',bg)>=4.5,bg)
 for(const bg of ['#26384d','#2b4057','#304357','#2b4056'])assert.ok(ratio('#afc0d4',bg)>=4.5,bg)
})
