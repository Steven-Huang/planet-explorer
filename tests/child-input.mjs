import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const p=await ctx.newPage();await ctx.setOffline(true)
 const url=pathToFileURL(process.cwd()+'/index.html').href
 await p.addInitScript(()=>{
   const play=HTMLMediaElement.prototype.play;window.played=[]
   HTMLMediaElement.prototype.play=function(){
     window.player=this
     const d=this.src.split(',')[1];const id=Array.from(document.querySelectorAll('[id^="voice-"]')).find(s=>s.textContent===d)?.id
     window.played.push(id);return play.call(this)
   }
 })
 await p.goto(url);await p.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0')
 await p.locator('#goEarth').tap()
 const cdp=await ctx.newCDPSession(p)
 const touch=async(points,type)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
 const pins=()=>p.locator('.pin:not([hidden])').evaluateAll(es=>es.map(e=>[e.dataset.species,e.style.transform]))
 const before=await pins();await touch([[180,405]],'touchStart')
 for(let i=0;i<8;i++){await touch([[180+i*10,405-i*3]],'touchMove');await p.waitForTimeout(18)}
 await touch([],'touchEnd');await p.waitForTimeout(300);assert.notDeepEqual(await pins(),before)
 assert.equal(await p.locator('body').evaluate(b=>b.classList.contains('diving')),false)
 const scaleBefore=await p.locator('#scale').textContent()
 await touch([[160,400],[230,400]],'touchStart')
 await touch([[120,400],[270,400]],'touchMove');await p.waitForTimeout(100);await touch([],'touchEnd');await p.waitForTimeout(800)
 assert.notEqual(await p.locator('#scale').textContent(),scaleBefore)
 await p.locator('#compass').tap();await p.locator('[data-id="46"]').tap();await p.locator('#learn').tap()
 await p.locator('#read').tap();await p.waitForFunction(()=>player&&!player.paused&&player.currentTime>.05)
 assert.equal(await p.evaluate(()=>played.at(-1)),'voice-story-46')
 await p.locator('#read').tap();await p.waitForFunction(()=>player.paused)
 await p.locator('#startQuiz').tap();await p.waitForFunction(()=>player&&!player.paused&&player.currentTime>.05)
 assert.match(await p.evaluate(()=>played.at(-1)),/voice-(quiz|flip)-46/)
 await p.locator('#reviewStory').tap();await p.locator('.kid-detail summary').tap()
 await p.setViewportSize({width:375,height:440})
 const body=await p.locator('#modal .body').boundingBox(), x=body.x+body.width/2,y=body.y+body.height*.8
 await touch([[x,y]],'touchStart')
 for(let i=0;i<8;i++){ await touch([[x,y-i*22]],'touchMove');await p.waitForTimeout(20)}
 await touch([],'touchEnd');await p.waitForTimeout(400)
 assert((await p.locator('#modal .body').evaluate(e=>e.scrollTop))>0,'story detail did not scroll')
 assert.equal(await p.locator('#modal').evaluate(e=>e.open),true)
 console.log('actual touch drag + pinch, existing offline story/quiz audio, expanded story touch scroll in short viewport passed')
}finally{await browser.close()}
