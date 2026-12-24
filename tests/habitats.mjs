import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
mkdirSync('test-output',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1366,height:830},hasTouch:true})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,500));errors.push(e.text())}})
 await page.context().setOffline(true)
 await page.goto('file://'+process.cwd()+'/index.html')
 const tap=s=>page.locator(s).first().click({timeout:4000})
 const snap=async n=>{
  await page.waitForTimeout(550)
  await page.screenshot({path:'test-output/'+n+'.jpg',quality:93})
  console.log(n,await page.locator('.planetLabel:visible').allTextContents())
 }
 await page.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0')
 await tap('[data-planet="3"]')
 await snap('cloudAtlas')
 for (const i of [27,45,28,22,26,55,40,1,7,3]){
   await tap('#compass')
   await tap('[data-id="'+i+'"]')
   await snap('field'+i)
   if(i===27){
     await tap('#pause')
     await page.mouse.move(400,590);await page.mouse.down();await page.mouse.move(490,590,{steps:6});await page.mouse.up()
     await tap('#plus');await tap('#plus')
     await snap('camelNear')
   }
   await tap('#back')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
