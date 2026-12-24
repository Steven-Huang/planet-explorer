import { chromium } from 'playwright-core'
import { writeFileSync, mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import {stops} from '../src/data.js'
import assert from 'node:assert/strict'
const ids=process.argv.slice(3).map(Number), dir='test-output/'+(process.argv[2]||'land-review');mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try {
 const p=await browser.newPage({viewport:{width:1024,height:720}})
 const errors=[];p.on('pageerror',err=>errors.push(err.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,400))})
 await p.context().setOffline(true);await p.addInitScript(()=>{let t=0,q=[];window.requestAnimationFrame=fn=>q.push(fn);window.tick=n=>{for(let j=0;j<n;j++){t+=45;q.splice(0).forEach(f=>f(t))}}})
 await p.goto(pathToFileURL(process.cwd()+'/test-output/felid-preview.html').href);await p.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0',null,{polling:100})
 const tap=sel=>p.evaluate(sel=>document.querySelector(sel).click(),sel)
 await tap('[data-planet="3"]')
 for(const {id,name} of stops.filter(s=>s.land&&(!ids.length||ids.includes(s.id)))){
  await tap('#compass');await tap('[data-id="'+id+'"]');await p.waitForFunction(n=>document.querySelector('#learn')?.textContent.includes(n),name,{polling:100})
  async function frame(tag,n){const bytes=await p.evaluate(n=>{window.tick(n);return document.querySelector('#view').toDataURL('image/jpeg',.90).split(',')[1]},n);writeFileSync(dir+'/'+id+'-'+tag+'.jpg',Buffer.from(bytes,'base64'));assert.deepEqual(errors,[])}
  async function orbit(dx){await p.evaluate(dx=>{const e=document.querySelector('#view');e.setPointerCapture=()=>{};for(const [t,x]of [['pointerdown',482],['pointermove',482+dx],['pointerup',482+dx]])e.dispatchEvent(new PointerEvent(t,{clientX:x,clientY:310,pointerId:1,bubbles:true,cancelable:true}))},dx)}
  await frame('natural',15);await tap('#pause');await orbit(-66);await frame('side',20);await orbit(198);for(let i=0;i<4;i++)await tap('#plus');await frame('face',22)
  await tap('#back');console.log(id,name)
 }
} finally{await browser.close()}
