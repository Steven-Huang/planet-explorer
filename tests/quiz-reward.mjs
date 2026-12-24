import { chromium } from 'playwright-core'
import { stops } from '../src/data.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
const out='test-output/quiz-reward'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const result=[]
try {
  const context=await browser.newContext({viewport:{width:1152,height:740},deviceScaleFactor:1})
  await context.setOffline(true)
  const page=await context.newPage()
  const errors=[]; page.on('pageerror',e=>errors.push(e.message)); page.on('console',e=>{if(e.type()==='error') errors.push(e.text())})
  const url=pathToFileURL(process.cwd()+'/index.html').href
  await page.goto(url)
  await page.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0')
  const tap=(s)=>page.locator(s).first().click({timeout:10000})
  const score=()=>page.evaluate(()=>Object.values(JSON.parse(localStorage.oceanV1 || '{}')).filter(x=>x===2).length)
  const badge=()=>page.locator('#quiz-star-number').innerText()
  const answer=(txt)=>page.locator('.choices button').filter({hasText:txt})
  const enter=async(id)=>{await tap('#compass');await tap('[data-id="'+id+'"]');await tap('#learn')}
  const noFx=()=>page.locator('.quiz-reward-fx').count()
  const snapshotAt=async(name,time)=>{
    await page.evaluate(t=>{document.querySelector('#modal').getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=t})},time)
    await page.screenshot({path:out+'/'+name+'.jpg',quality:92,timeout:10000})
  }
  await tap('[data-planet="3"]');await enter(1)
  assert.equal(await badge(),'0')
  await answer(stops[0].no).click(); assert.equal(await score(),0);assert.equal(await noFx(),0);assert.equal(await badge(),'0');assert.match(await page.locator('#answer').innerText(),/再读/)
  result.push('wrong: no star and no celebration')
  await answer(stops[0].yes).evaluate(b=>{b.click();b.click();b.onclick()})
  assert.equal(await score(),1); assert.equal(await badge(),'1');assert.equal(await noFx(),1); assert.equal(await page.locator('.quiz-new-star').count(),1)
  assert.equal(await page.locator('.choices button:disabled').count(),2)
  await snapshotAt('desktop-star-burst',240)
  assert.equal(await page.locator('.quiz-score-spark').count(),8)
  await snapshotAt('desktop-collect',730)
  await page.waitForTimeout(1400);assert.equal(await noFx(),0)
  result.push('first correct: exactly one score on triple-click, burst/flight/arrival, animation cleaned up')
  await tap('#next'); await tap('#learn');assert.equal(await badge(),'1'); assert.equal(await noFx(),0)
  await answer(stops[1].yes).click();assert.equal(await score(),2);assert.equal(await badge(),'2');assert.equal(await noFx(),1)
  await tap('.close'); await page.waitForTimeout(60);assert.equal(await noFx(),0)
  await tap('#learn');assert.equal(await badge(),'2');await answer(stops[1].yes).click()
  assert.equal(await score(),2);assert.equal(await badge(),'2');assert.equal(await noFx(),0);assert.equal(await page.locator('.quiz-new-star').count(),0);assert.match(await page.locator('#answer').innerText(),/已收集/)
  result.push('next species increments, closing cancels; repeat correct on a previously earned species adds no star/celebration')
  await tap('.close');await tap('#back');await tap('#book');assert.equal(await page.locator('.collection svg.lucide-star').count(),2);await tap('.close')
  await page.setViewportSize({width:390,height:844});await enter(22)
  const panda=stops.find(a=>a.id===22)
  await answer(panda.no).click();assert.equal(await noFx(),0)
  await answer(panda.yes).click();assert.equal(await score(),3); assert.equal(await badge(),'3');
  await snapshotAt('mobile-burst',240)
  await snapshotAt('mobile-flight',470)
  await snapshotAt('mobile-collect',810)
  const fit=await page.evaluate(()=>{const b=document.querySelector('#modal').getBoundingClientRect();const r=document.querySelector('.quiz-star-count').getBoundingClientRect();const c=document.querySelector('#next').getBoundingClientRect();return r.left>=b.left&&r.right<=b.right&&c.right<=b.right})
  assert.equal(fit,true)
  await page.waitForTimeout(1300);assert.equal(await noFx(),0)
  await tap('.close');await tap('#back')
  await page.emulateMedia({reducedMotion:'reduce'});await page.setViewportSize({width:375,height:520});await enter(49)
  const koala=stops.find(a=>a.id===49)
  await answer(koala.yes).click();assert.equal(await score(),4);assert.equal(await badge(),'4');assert.equal(await noFx(),0);assert.equal(await page.locator('.quiz-new-star').count(),1)
  await page.locator('#answer').scrollIntoViewIfNeeded(); await page.screenshot({path:out+'/reduced-motion.jpg',quality:92})
  result.push('portrait mobile land species and reduced-motion compact viewport: correct total, readable badge, no motion under reduce setting')
  await tap('.close');await tap('#back');await tap('#book');assert.equal(await page.locator('.collection svg.lucide-star').count(),4)
  await page.reload();await page.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0')
  assert.equal(await score(),4);assert.deepEqual(errors,[])
  result.push('offline file:// reload retained exactly 4 stars; no browser errors')
  writeFileSync(out+'/results.json',JSON.stringify(result,null,2)); console.log(result.join('\n'))
}finally{await browser.close()}
