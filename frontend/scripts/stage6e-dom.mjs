// Run from frontend with jsdom 26 available via NODE_PATH. No external identity or browser required.
// Geometry, platform dialogs and media preferences are simulated. This cannot verify CSS or native focus.
import {createRequire} from 'node:module'
const {JSDOM}=createRequire(import.meta.url)('jsdom')
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost/projects#/SH/board',pretendToBeVisual:true})
const w=dom.window
for(const k of ['window','document','location','history','HTMLElement','HTMLInputElement','HTMLTextAreaElement','HTMLButtonElement','Element','Node','FormData','CustomEvent','Event','KeyboardEvent','localStorage','sessionStorage','getComputedStyle','requestAnimationFrame','cancelAnimationFrame','innerWidth','innerHeight'])globalThis[k]=w[k]
w.matchMedia=globalThis.matchMedia=q=>({matches:q.includes('reduce')||q.includes('max-width'),addEventListener(){},removeEventListener(){}})
globalThis.ResizeObserver=class{observe(){}disconnect(){}}
globalThis.CSS={escape:s=>s}
w.HTMLElement.prototype.scrollIntoView=()=>{}
w.HTMLElement.prototype.getClientRects=()=>[{}]
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){this.open=false}
const {createRoot}=await import('react-dom/client')
const {createElement,act}=await import('react')
globalThis.IS_REACT_ACT_ENVIRONMENT=true
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
const root=createRoot(document.querySelector('#root'))
const wait=()=>new Promise(resolve=>setTimeout(resolve,35))
const go=async fn=>{await act(async()=>{fn();await wait()});await act(wait)}
const el=s=>{const v=document.querySelector(s);assert.ok(v,s);return v}
const click=s=>go(()=>el(s).click())
const input=(s,v)=>go(()=>{const i=el(s);Object.getOwnPropertyDescriptor(Object.getPrototypeOf(i),'value').set.call(i,v);i.dispatchEvent(new Event('input',{bubbles:true}))})
const key=(s,k)=>go(()=>el(s).dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true,cancelable:true})))
try{
const {Workflow}=await server.ssrLoadModule('/src/features/landing/Workflow.tsx')
await go(()=>root.render(createElement(Workflow)))
const actions=document.querySelectorAll('#workflow article button')
assert.equal(actions.length,3)
for(const action of actions)await go(()=>action.click())
assert.match(el('#announcement').textContent,/All three steps complete/)
await go(()=>actions[0].click())
assert.match(el('#announcement').textContent,/Example reset/)
console.log('PASS landing workflow and reset')
const {Projects}=await server.ssrLoadModule('/src/features/projects/Projects.tsx')
await go(()=>root.render(createElement(Projects,{ready:true,user:{uid:'test',displayName:'Abhinav Krishna'},signOut:()=>{},signingOut:false,signOutError:''})))
await click('.ws-menu');assert.equal(document.activeElement,el('[data-nav-close]'));await key('[data-nav-close]','Escape');assert.equal(document.activeElement,el('.ws-menu'))
console.log('PASS mobile navigation focus + Escape')
await click('.sb-ticket .choice-trigger')
await key('[role=menuitemradio]','Escape')
assert.equal(document.querySelector('[role=menu]'),null)
await click('.sb-ticket .choice-trigger')
await click('[role=menuitemradio]:nth-child(2)')
assert.match(el('.sb-live').textContent,/moved to In Progress/)
console.log('PASS board keyboard dismissal and status change')
await click('.ws-find');await input('.sp-input input','SH-123');await key('.sp-input input','Enter');assert.match(el('dialog').textContent,/SH-123/);await click('dialog [aria-label="Close"]')
console.log('PASS palette to issue details')
await click('nav a[href$="/members"]');await input('.pa-search input','ak');assert.equal(document.querySelectorAll('.pa-member-row').length,1)
await click('.pa-member-row');await click('.pa-issue-row');await click('dialog [aria-label="Close"]');el('.pa-detail');await click('dialog [aria-label="Close"]');assert.equal(el('.pa-search input').value,'ak')
console.log('PASS member -> issue -> member -> filtered directory')
await click('nav a[href$="/settings"]');await click('.pa-choice button');await click('[role=menuitemradio]:last-child');assert.equal(localStorage.getItem('sh-sidebar'),'small')
console.log('PASS sidebar preference')
await click('nav a[href$="/issues"]');await click('.ws-banner .ws-primary');await input('textarea[aria-label=Title]','Final demo issue');await click('dialog [aria-label=Close]');assert.match(el('dialog').textContent,/Keep editing/);await click('.ip-warning button');await click('dialog button[type=submit]');assert.match(el('.ws-list').textContent,/Final demo issue/)
console.log('PASS dirty guard and save')
await click('.ws-switch');await click('dialog a[href*="TDE"]');assert.ok(!document.querySelector('.ws-banner .ws-primary'));assert.doesNotMatch(el('.ws-body').textContent,/Final demo issue/)
console.log('PASS viewer isolation')
await click('.ws-switch');await click('dialog a[href*="RLY"]');await click('nav a[href$="/sprints"]')
await click('[data-sprint-create]');await input('input[name=name]','QA rehearsal');await click('.se-date-footer button');await click('dialog button[type=submit]');assert.match(el('dialog').textContent,/QA rehearsal/)
await click('.sl-action button');await click('.drawer-actions .ws-primary');assert.match(el('dialog').textContent,/Complete sprint/)
await click('.sl-action button');await click('.drawer-actions .ws-primary');assert.match(el('dialog').textContent,/Sprint results/)
await click('dialog [aria-label=Close]');await click('nav a[href$="/board"]');assert.match(el('.ws-body').textContent,/No active sprint/)
console.log('PASS create, clear dates, start, complete, history and empty board')
await click('aside a[href="#/"]');await click('#newProject');await input('[name=projectName]','QA Project');await input('[name=projectKey]','SH');await click('.project-actions .new-project');assert.equal(document.activeElement,el('[name=projectKey]'))
await input('[name=projectKey]','QAF');await click('.project-actions .new-project');assert.match(el('.ws-body').textContent,/QA Project/)
console.log('PASS duplicate project key focus, new project to Overview')
const {AuthForm}=await server.ssrLoadModule('/src/features/auth/AuthForm.tsx')
await go(()=>root.render(createElement(AuthForm,{signup:false,busy:false,initializing:false,configurationError:'',onSuccess:()=>{throw Error('unexpected success')}})))
await input('#email-input','bad');await click('#step-1-submit');assert.match(el('#email-error').textContent,/valid work email/)
await input('#email-input','qa@example.invalid');await click('#step-1-submit');assert.equal(document.activeElement,el('#password-input'))
await click('#step-1-submit');assert.match(el('#password-error').textContent,/Enter your password/)
await click('#step-1-sub button');assert.equal(document.activeElement,el('#email-input'))
console.log('PASS login invalid email, password step, empty password, edit email')
}finally{await act(()=>root.unmount());await server.close();w.close()}
