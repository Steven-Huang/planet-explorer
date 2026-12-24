import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
const out='test-output/phone-framing';mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 await ctx.setOffline(true)
 const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const base=pathToFileURL(process.cwd()+'/index.html').href
 await p.addInitScript(()=>{
  const raf=requestAnimationFrame;let n=0,t=0;window.frames=0;window.toFrame=70
  window.requestAnimationFrame=cb=>raf(()=>{if(n<window.toFrame){n++;t+=33}window.frames=n;cb(t)})
 })
 for(const id of [2,7,13,27,49,24,4,9,22,29]){
   await p.goto(base+'?pose='+id+'#animal-'+id)
   await p.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0'&&frames>=70)
   await p.screenshot({path:out+'/pose-a-'+id+'.jpg',quality:88})
   if([24,4,9,22,29].includes(id)){
     await p.evaluate(()=>window.toFrame=180)
     await p.waitForFunction(()=>frames>=180)
     await p.screenshot({path:out+'/pose-b-'+id+'.jpg',quality:88})
   }
   console.log('pose '+id)
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
