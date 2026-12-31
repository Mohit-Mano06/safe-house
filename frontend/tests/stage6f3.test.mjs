import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=p=>readFileSync(new URL('../src/features/'+p,import.meta.url),'utf8')
const css=read('workspace/workspaceVisual.css')
const color=name=>{const match=css.match(new RegExp('--sh-'+name+':(#[0-9a-f]{6});'));assert.ok(match,name);return match[1]}
const luminance=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)
const contrast=(a,b)=>{const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (values[0]+.05)/(values[1]+.05)}
test('workspace palette meets sample text and focus contrast on opaque work materials',()=>{
 for(const fg of ['text','secondary','muted','todo','progress','done'])for(const bg of ['base','panel','row','raised','input'])assert.ok(contrast(color(fg),color(bg))>=4.5,fg+' on '+bg)
 for(const bg of ['action','action-hover'])assert.ok(contrast('#ffffff',color(bg))>=4.5,bg)
 for(const bg of ['base','panel','row','raised','input'])assert.ok(contrast(color('focus'),color(bg))>=3,bg)
})
test('workspace visual stylesheet is imported, scoped and provides preference fallbacks',()=>{
 assert.match(read('workspace/Workspace.tsx'),/import ['"]\.\/workspaceVisual\.css['"]/)
 for(const pref of ['prefers-reduced-motion:reduce','prefers-reduced-transparency:reduce','forced-colors:active','pointer:coarse'])assert.ok(css.includes(pref),pref)
 assert.match(css,/body\.still \.ws/)
 assert.match(css,/\.ws\[data-project-arrival=true\]/)
 assert.equal((css.match(/backdrop-filter:blur\(/g)||[]).length,1)
 assert.doesNotMatch(read('workspace/board.css'),/backdrop-filter:\s*blur/)
 assert.doesNotMatch(read('workspace/backlog.css'),/backdrop-filter:\s*blur/)
 assert.match(css,/\.sb-tabs\[data-tab="Done"\]::after\{transform:translateX\(200%\)/)
})
