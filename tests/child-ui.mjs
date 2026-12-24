import {chromium} from 'playwright-core'
import {stops} from '../src/data.js'
import {mkdirSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const out='test-output/child-ui';mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const url=pathToFileURL(process.cwd()+'/index.html').href
const logs=[]
try{
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1})
 await context.setOffline(true)
 const p=await context.newPage()
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 const requests=[];p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
 const tap=async s=>p.locator(s).first().tap({timeout:10000})
 const snap=async n=>{await p.waitForTimeout(400);await p.screenshot({path:out+'/'+n+'.jpg',quality:88,timeout:10000})}
 const ready=()=>p.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0')
 const visible=async s=>assert(await p.locator(s).first().isVisible(),s+' not visible')
 const fit=async sels=>{
   const data=await p.evaluate(sels=>sels.map(s=>{
     const e=document.querySelector(s),r=e.getBoundingClientRect(), x=r.x+r.width/2,y=r.y+r.height/2,t=document.elementFromPoint(x,y)
     return {s,w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),y:Math.round(r.y),inside:r.x>=-1&&r.right<=innerWidth+1&&r.y>=-1&&r.bottom<=innerHeight+1,hit:!!t&&(t===e||e.contains(t))}
   }),sels)
   for(const a of data){assert(a.w>=48&&a.h>=48&&a.inside&&a.hit,JSON.stringify(a))}
 }
 await p.goto(url);await ready()
 await fit(['#goEarth','#guide','#orbitQuick','#tools']);await snap('phone-space')
 await tap('#guide');await fit(['.planetGrid button','.close']);await tap('[data-star="5"]');await visible('#lesson');await snap('phone-jupiter');await tap('#nextP');await tap('#up')
 await tap('#goEarth');await fit(['#ocean','#land','#terrain','#compass','#book','#up','#tools']);await snap('phone-earth')
 await tap('#terrain');await visible('#regionTabs');await tap('[data-area="1"]');await tap('#ocean')
 await tap('#compass');await tap('[data-id="46"]');await fit(['#learn','#mode','#tools','#back']);await snap('phone-habitat')
 await tap('#mode');await visible('#pad');await snap('phone-free')
 // Touch joystick via CDP. A real touch start/move/end should not activate buttons.
 const cdp=await context.newCDPSession(p);const pad=await p.locator('#pad').boundingBox();const x=pad.x+pad.width/2,y=pad.y+pad.height/2
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+24,y:y-22}]})
 await p.waitForTimeout(120);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await tap('#mode');assert.equal(await p.locator('#pad').isVisible(),false)
 await tap('#tools');await fit(['#pause','#sound','#help','#reset','#discover']);await snap('phone-tools');await tap('#discover');await visible('.discoverList button');await tap('.discoverList button');await tap('.close')
 await tap('#learn');await fit(['#read','#startQuiz','.close']);await snap('phone-story')
 await tap('#startQuiz');await fit(['#readQuiz','.choices button[data-choice="1"]','.choices button[data-choice="2"]','#reviewStory']);await snap('phone-quiz')
 const a=stops.find(s=>s.id===46)
 // Select text using exact button text regardless of pseudo-element choice number.
 await p.locator('.choices button').filter({hasText:a.no}).tap();assert.match(await p.locator('#answer').innerText(),/再试/);assert.equal(await p.locator('#quiz-star-number').innerText(),'0')
 await p.locator('.choices button').filter({hasText:a.yes}).tap();assert.equal(await p.locator('#quiz-star-number').innerText(),'1');await visible('#next');await snap('phone-reward')
 await tap('.close');await tap('#learn');await tap('#startQuiz');await p.locator('.choices button').filter({hasText:a.yes}).tap();assert.equal(await p.locator('#quiz-star-number').innerText(),'1')
 await tap('#next');await tap('#back');await tap('#book');assert.equal(await p.locator('.collection svg.lucide-star').count(),1);await snap('phone-book');await tap('.close')
 logs.push('touch: space/planet/earth/terrain/book/animal/free/joystick/tools/hotspot/story/quiz/wrong/right/repeat/next passed')
 for(const [w,h] of [[375,667],[430,932],[844,390],[768,1024],[820,1180],[1024,768],[1180,820],[1440,900]]){
   await p.setViewportSize({width:w,height:h});await p.goto(url+'?size='+w+'x'+h+'#animal-46');await ready()
   await fit(['#learn','#mode','#tools','#back']);await snap('habitat-'+w+'x'+h)
   await tap('#learn');await fit(['#read','#startQuiz','.close']);await snap('story-'+w+'x'+h)
   await tap('#startQuiz');await fit(['#readQuiz','.choices button[data-choice="1"]','.choices button[data-choice="2"]']);await snap('quiz-'+w+'x'+h)
   await tap('.close');await tap('#back');await fit(['#book','#compass','#up','#tools','#land','#ocean','#terrain']);await snap('earth-'+w+'x'+h)
   await tap('#up');await fit(['#goEarth','#guide','#orbitQuick','#tools']);await snap('space-'+w+'x'+h)
   logs.push(w+'x'+h+': touch targets (48px+), hit-test, viewport bounds, story/quiz, globe and space passed')
 }
 await p.emulateMedia({reducedMotion:'reduce'});await p.goto(url+'?final=1#animal-1');await ready()
 await p.evaluate(ids=>{const o=Object.fromEntries(ids.map(i=>[i,2]));delete o[1];localStorage.oceanV1=JSON.stringify(o)},stops.map(a=>a.id))
 await p.reload();await ready();await tap('#learn');await tap('#startQuiz');await p.locator('.choices button').filter({hasText:stops[0].yes}).tap()
 assert.equal(await p.locator('#quiz-star-number').innerText(),'60');assert.equal(await p.locator('.quiz-reward-fx').count(),0);await tap('#next');await visible('.collection')
 assert.equal(requests.length,0);assert.deepEqual(errors,[])
 logs.push('offline no HTTP requests or JS errors; reduced-motion 60 stars & collection passed')
 writeFileSync(out+'/results.json',JSON.stringify(logs,null,2));console.log(logs.join('\n'))
}finally{await browser.close()}
