import test from 'node:test'
import assert from 'node:assert/strict'
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {createServer} from 'vite'
import {readFileSync,existsSync} from 'node:fs'

test('landing entry, footer and authentication modes share working links and assets',async()=>{
  const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false,watch:null},optimizeDeps:{noDiscovery:true}})
  try{
    const {Landing}=await server.ssrLoadModule('/src/features/landing/Landing.tsx')
    const {AuthForm}=await server.ssrLoadModule('/src/features/auth/AuthForm.tsx')
    const render=(component,props)=>renderToStaticMarkup(createElement(component,props))
    const page=render(Landing,{covered:false})
    assert.doesNotMatch(page,/@@\w+@@/)
    const marks=[...page.matchAll(/class="brand" href="#top"><img src="([^"]+)"/g)]
    assert.equal(marks.length,2)
    assert.equal(marks[0][1],marks[1][1])
    assert.match(page,/id="workflow"/)
    assert.match(page,/id="about"/)
    assert.match(page,/<footer>.*href="\/login"/s)
    assert.match(render(Landing,{covered:true}),/id="marketing" inert=""/)
    for(const signup of [false,true]){
      const form=render(AuthForm,{signup,busy:false,initializing:false,configurationError:'',onSuccess:()=>{}})
      assert.match(form,signup?/Create your account/:/Welcome back/)
      assert.match(form,/id="email-input"/)
      assert.match(form,/id="google"/)
      const blocked=render(AuthForm,{signup,busy:false,initializing:false,configurationError:'Unavailable',onSuccess:()=>{}})
      for(const id of ['google','step-1-submit'])assert.match(blocked,new RegExp('id="'+id+'"[^>]*disabled'))
    }
    const index=readFileSync(new URL('../index.html',import.meta.url),'utf8')
    for(const [,path] of index.matchAll(/src="(\/vendor\/[^"]+)"/g))assert.ok(existsSync(new URL('../public'+path,import.meta.url)),path)
  }finally{await server.close()}
})
