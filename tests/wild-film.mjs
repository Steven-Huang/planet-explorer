import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const folder = 'test-output/' + (process.argv[2] || 'wild-film')
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 400))
  })
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    const frames = []
    window.requestAnimationFrame = (fn) => frames.push(fn)
    let time = 0
    window.frame = () => {
      time += 1000 / 24
      frames.splice(0).forEach((fn) => fn(time))
    }
  })
  const tap = (selector) => page.evaluate((s) => document.querySelector(s).click(), selector)
  await page.goto(pathToFileURL(process.cwd() + '/index.html').href)
  await page.waitForFunction(() => document.querySelector('#splash').style.opacity === '0', null, {
    polling: 100,
  })
  await tap('[data-planet="3"]')
  let index=0
  for (const id of [22,21,23,3,8,16,9]){
    await tap('#compass')
    await tap('[data-id="'+id+'"]')
    await page.waitForTimeout(360)
    const name=(await page.locator('#learn').innerText()).split('\n')[0]
    for(let i=0;i<96;i++){
      const pic=await page.evaluate(({id,i,name})=>{
        const view=document.querySelector('#view')
        const smooth=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
        if(!window.film){
          window.film=document.createElement('canvas')
          window.film.width=1280;window.film.height=800
        }
        view.setPointerCapture=()=>{}
        const drag=(type,x)=>view.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:360,pointerId:1,bubbles:true,cancelable:true}))
        if(i===0)drag('pointerdown',500)
        const k=smooth((i-26)/64)
        drag('pointermove',500+(id===22?92:id>20?112:75)*k)
        if(i===95)drag('pointerup',600)
        const zoom=n=>smooth((n-46)/43)
        if(i>=46&&i<=89)view.dispatchEvent(new WheelEvent('wheel',{deltaY:-468*(zoom(i)-zoom(i-1)),bubbles:true,cancelable:true}))
        window.frame()
        const ctx=window.film.getContext('2d')
        ctx.drawImage(view,0,0)
        const gradient=ctx.createLinearGradient(0,643,0,800)
        gradient.addColorStop(0,'rgba(8,24,31,0)')
        gradient.addColorStop(1,'rgba(8,24,31,.59)')
        ctx.fillStyle=gradient
        ctx.fillRect(0,643,1280,157)
        ctx.fillStyle='#fff'
        ctx.font='600 32px "PingFang SC", sans-serif'
        ctx.fillText(name,43,752)
        ctx.font='500 18px "PingFang SC", sans-serif'
        ctx.fillText('地球乐园   /   3D 动物观察',1023,750)
        return window.film.toDataURL('image/jpeg',.955).split(',')[1]
      },{i,id,name})
      writeFileSync(folder+'/'+String(index++).padStart(4,'0')+'.jpg',Buffer.from(pic,'base64'))
    }
    console.log(name,index)
    await tap('#back')
    assert.deepEqual(errors,[])
  }
}finally{await browser.close()}
