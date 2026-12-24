import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const url=pathToFileURL(process.cwd()+'/index.html').href
try {
 for(const [w,h,id,name] of [[390,844,0,'太阳'],[1024,768,5,'木星'],[1024,768,9,'月球'],[844,390,3,'地球']]){
  const ctx=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true})
  await ctx.setOffline(true);const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   const raf=requestAnimationFrame;let last=0,frozen=false
   window.freezeFrames=()=>{frozen=true}
   window.unfreezeFrames=()=>{frozen=false}
   window.requestAnimationFrame=cb=>raf(t=>{if(!frozen||!last)last=t;cb(last)})
  })
  await p.goto(url);await p.waitForFunction(()=>document.querySelector('#splash').style.opacity==='0')
  assert((await p.locator('.planetLabel:visible').count())>0)
  await p.evaluate(()=>freezeFrames())
  await p.locator('#orbitQuick').tap();await p.waitForTimeout(150)
  assert(await p.locator('body').evaluate(b=>b.classList.contains('orbiting')))
  assert.equal(await p.locator('.planetLabel:visible').count(),0)
  const ratio=h*.79/w, hp=Math.acos(Math.min(.79,ratio)),vertical=ratio/Math.cos(hp)
  const center=i=>i===0?[0,0]: [(i+1)*.052*w*Math.cos(-.46-i*2.4),(i+1)*.052*w*Math.sin(-.46-i*2.4)]
  let [x,y]=center(id===9?3:id)
  if(id===9){const m=Math.max(Math.min(w,h)*.021*2.18,17);x+=m*Math.cos(.3);y+=m*Math.sin(.3)/vertical}
  const px=w/2+x,py=h/2-y*ratio
  await p.screenshot({path:'test-output/child-ui/orbit-'+w+'x'+h+'-'+id+'.jpg'})
  await p.touchscreen.tap(px,py)
  if(id===3)await p.locator('#land').waitFor({state:'visible',timeout:5000})
  else{await p.locator('#lesson').waitFor({state:'visible',timeout:5000});assert.equal(await p.locator('#lesson h1').innerText(),name)}
  await p.evaluate(()=>unfreezeFrames());await p.locator('#up').tap();await p.waitForTimeout(100);assert((await p.locator('.planetLabel:visible').count())>0)
  await p.locator('#orbitQuick').tap();await p.waitForTimeout(700);assert.equal(await p.locator('.planetLabel:visible').count(),0)
  assert.deepEqual(errors,[]);console.log(w+'×'+h+'：'+name+' 直接点击入口、运动中隐藏及返回图谱标签正常')
  await ctx.close()
 }
}finally{await browser.close()}
