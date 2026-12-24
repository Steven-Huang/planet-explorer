import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const dir='test-output/quiz-reward/preview-frames'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2})
 await page.context().setOffline(true)
 // Keep the real DOM effect alive during deterministic frame capture only.
 await page.addInitScript(()=>{const timeout=window.setTimeout;window.setTimeout=(fn,ms,...args)=>timeout(fn,ms===1250?90000:ms,...args)})
 await page.goto(pathToFileURL(process.cwd()+'/index.html').href)
 await page.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0')
 const tap=s=>page.locator(s).first().click()
 await tap('[data-planet="3"]'); await tap('#compass'); await tap('[data-id="22"]'); await tap('#learn')
 await page.waitForTimeout(500)
 await page.screenshot({path:dir+'/f000.jpg',quality:94})
 await page.locator('.choices button').filter({hasText:'抓住竹子'}).evaluate(b=>{
  b.click();document.querySelector('#modal').getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=0})
 })
 for(let k=1;k<=31;k++){
  await page.evaluate(t=>document.querySelector('#modal').getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=t}), (k-1)*42)
  await page.screenshot({path:dir+'/f'+String(k).padStart(3,'0')+'.jpg',quality:94})
 }
}finally{await browser.close()}
