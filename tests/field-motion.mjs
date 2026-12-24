import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { stops } from '../src/data.js'
const out = 'test-output/field'
mkdirSync(out, { recursive: true })
const bundle = await build({
  stdin: {
    contents: `
 import * as T from 'three'
 import {dive} from './src/dive'
 import {stops} from './src/data'
 const r=new T.WebGLRenderer({antialias:true})
 r.shadowMap.type=T.PCFSoftShadowMap
 let active
 window.start=id=>{
  active?.dispose()
  const stop=stops.find(s=>s.id===id)
  r.shadowMap.enabled=!!stop.land
  active=dive(stop)
 }
 window.snap=frames=>{
  r.setSize(innerWidth,innerHeight)
  active.resize()
  for(let k=0;k<frames;k++)active.update(0,.05)
  active.update(0,0)
  r.render(active.scene,active.cam)
  return r.domElement.toDataURL('image/jpeg',.884).split(',')[1]
 }`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  loader: { '.jpg': 'dataurl', '.png': 'dataurl' },
  write: false,
})
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage(),
    errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 350))
  })
  await page.context().setOffline(true)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const ids = process.argv.slice(2).map(Number)
  for (const { id } of stops) {
    if (ids.length && !ids.includes(id)) continue
    await page.setViewportSize({ width: 1000, height: 670 })
    await page.evaluate((id) => start(id), id)
    await page.waitForTimeout(125)
    const frames = { 42: 82, 35: 33, 48: 87, 49: 32, 58: 39 }[id] || 112
    const pic = await page.evaluate((n) => snap(n), frames)
    writeFileSync(out + '/' + id + '.jpg', Buffer.from(pic, 'base64'))
    await page.setViewportSize({ width: 390, height: 844 })
    const mobile = await page.evaluate(() => snap(4))
    writeFileSync(out + '/' + id + '-mobile.jpg', Buffer.from(mobile, 'base64'))
    assert.deepEqual(errors, [])
    console.log(id)
  }
} finally {
  await browser.close()
}
