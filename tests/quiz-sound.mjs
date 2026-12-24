import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {stops} from '../src/data.js'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 await ctx.setOffline(true)
 const p=await ctx.newPage();const errors=[],requests=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 await p.addInitScript(()=>{
   // Isolate quiz feedback from the default-on soundtrack; the web release test verifies the new default.
   if(localStorage.oceanMusicPreferenceV2===null)localStorage.oceanMusicPreferenceV2='off'
   window.oscStarts=[];window.mediaStarts=[];window.buffers=0
   const ac=AudioContext.prototype,co=ac.createOscillator,cb=ac.createBufferSource,play=HTMLMediaElement.prototype.play
   ac.createOscillator=function(){
     window.ac=this
     const o=co.call(this),start=o.start.bind(o)
     o.start=(time)=>{window.oscStarts.push({hz:o.frequency.value,state:this.state,time});return start(time)}
     return o
   }
   ac.createBufferSource=function(){window.buffers++;return cb.call(this)}
   HTMLMediaElement.prototype.play=function(){window.mediaStarts.push(this.src.slice(0,22));window.player=this;return play.call(this)}
 })
 const url=pathToFileURL(process.cwd()+'/index.html').href
 const tap=s=>p.locator(s).first().tap({timeout:10000})
 const ready=()=>p.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0')
 const startQuiz=async()=>{await tap('#learn');await tap('#startQuiz')}
 const answer=(id,correct)=>p.locator('.choices button').filter({hasText:stops.find(a=>a.id===id)[correct?'yes':'no']}).first()
 const count=()=>p.evaluate(()=>oscStarts.length)
 const score=()=>p.locator('#quiz-star-number').innerText()
 await p.goto(url+'?sound-test=1#animal-47');await ready()
 assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'true')
 assert.equal(await p.locator('#music').getAttribute('aria-pressed'),'false')
 await startQuiz();await p.waitForFunction(()=>player&&!player.paused&&player.currentTime>.03)
 await answer(47,false).tap();await p.waitForFunction(()=>oscStarts.length===2);assert.equal(await score(),'0')
 assert.equal(await p.evaluate(()=>player.paused),true)
 const wrong=await p.evaluate(()=>oscStarts.map(x=>x.hz));assert(wrong.every(x=>x<500))
 await answer(47,false).evaluate(b=>{b.click();b.click();b.click()})
 assert.equal(await count(),2)
 await answer(47,true).tap();await p.waitForFunction(()=>oscStarts.length===8)
 assert.equal(await score(),'1');assert.equal(await p.evaluate(()=>ac.state),'running')
 const right=await p.evaluate(()=>oscStarts.slice(2).map(x=>x.hz));assert(right.every(x=>x>600))
 assert.equal(await p.evaluate(()=>buffers),0)
 await answer(47,true).evaluate(b=>{b.click();b.onclick();b.click()});assert.equal(await count(),8)
 await tap('.close');await startQuiz();await answer(47,true).tap();await p.waitForFunction(()=>oscStarts.length===14);assert.equal(await score(),'1')
 console.log('distinct two-note retry and three-note bright success with shimmer, real gesture unlock, no overlap/repeat farming, no unwanted music')
 await tap('.close');await tap('#tools');await tap('#sound');assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false');await tap('#closeTools')
 await p.waitForFunction(()=>ac.state==='suspended')
 await startQuiz();const media=await p.evaluate(()=>mediaStarts.length);assert.match(await p.locator('#readQuiz').innerText(),/声音已关闭/)
 await answer(47,false).tap();await answer(47,true).tap();await p.waitForTimeout(550);assert.equal(await count(),14);assert.equal(await p.evaluate(()=>mediaStarts.length),media)
 assert.equal(await score(),'1')
 await tap('.close');await tap('#tools');await tap('#sound');await tap('#closeTools')
 await startQuiz();await answer(47,true).tap();await p.waitForFunction(()=>oscStarts.length===20)
 console.log('master mute suppresses both retry/success and automatic quiz narration, remembered setting, restores cues after reenabling')
 await tap('.close');await tap('#tools');await tap('#music');await p.waitForFunction(()=>buffers===1);await tap('#music');await tap('#closeTools')
 assert.equal(await p.locator('#music').getAttribute('aria-pressed'),'false')
 await p.goto(url+'?sound-final=1#animal-1');await ready()
 await p.evaluate(ids=>{const o=Object.fromEntries(ids.map(i=>[i,2]));delete o[1];localStorage.oceanV1=JSON.stringify(o)},stops.map(a=>a.id))
 await p.reload();await ready();await startQuiz();await answer(1,true).tap();await p.waitForFunction(()=>oscStarts.length===6);assert.equal(await score(),'60');await tap('#next');assert(await p.locator('.collection').isVisible())
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
 console.log('music optional and independent; 59→60 last correct cue and final collection passed, fully offline/no JS errors')
}finally{await browser.close()}
