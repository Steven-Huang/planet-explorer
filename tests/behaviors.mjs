import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const out = 'test-output/habitat-new'
mkdirSync(out, { recursive: true })
const bundle = await build({
  stdin: {
    contents: `
 import * as T from 'three'
 import {dive} from './src/dive'
 import {stops} from './src/data'
 const renderer=new T.WebGLRenderer({antialias:true})
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 let active,prev
 window.start=id=>{
   active?.dispose()
   active=dive(stops.find(s=>s.id===id));prev=0
 }
 window.checkHop=()=>{
   const skull=active.scene.getObjectByName('kangaroo-skull')
   const torso=active.scene.getObjectByName('kangaroo-torso')
   const skin=torso.getObjectByName('kangaroo-skin')
   const feet=torso.parent.children.filter(o=>o.name==='kangaroo-toes')
   const anchors=feet.map(()=>new T.Vector3())
   const origin=new T.Vector3(),point=new T.Vector3(),jaw=new T.Vector3()
   const toHead=new T.Matrix4()
   const pos=skin.geometry.attributes.position, weights=skin.geometry.attributes.skinWeight
   const samples=[]
   for(let j=0;j<pos.count;j++){
     if(weights.getY(j)>.001 && pos.getY(j)>.1 && j%13===0)samples.push(j)
   }
   let restJaw, drift=0, tilt=0, travel=0, contactFrames=0, planted=false, gap=Infinity, maxStep=0
   for(let i=0;i<480;i++){
     active.update(0,1/120)
     torso.parent.updateMatrixWorld(true)
     const face=skull.getWorldPosition(origin)
     tilt=Math.max(tilt,Math.abs(skull.localToWorld(point.set(-1,0,0)).y-face.y))
     if(i)maxStep=Math.max(maxStep,face.distanceTo(jaw))
     jaw.copy(face)
     // Check the deformed throat surface relative to the chin, not just a pivot.
     toHead.copy(skull.matrixWorld).invert().multiply(skin.matrixWorld)
     for(const j of samples){
       skin.getVertexPosition(j,point).applyMatrix4(toHead)
       if(point.y<-.195)gap=Math.min(gap,point.x+.17)
     }
     // The facial features remain on the same part of the skinned mesh.
     if(!i)restJaw=samples.filter(j=>weights.getY(j)===1).map(j=>
       [j,skin.getVertexPosition(j,new T.Vector3()).applyMatrix4(toHead)])
     for(const [j,rest] of restJaw)
       drift=Math.max(drift,skin.getVertexPosition(j,point).applyMatrix4(toHead).distanceTo(rest))
     const support=feet.every(foot=>foot.rotation.z===0)
     if(support)for(let j=0;j<feet.length;j++){
       feet[j].getWorldPosition(point)
       if(!planted)anchors[j].copy(point)
       else travel=Math.max(travel,point.distanceTo(anchors[j]))
     }
     if(support)contactFrames++
     planted=support
   }
   return {drift,tilt,travel,contactFrames,gap,maxStep,feet:feet.length,vertices:restJaw.length}
 }
 window.orbit=angle=>active.drag(-angle/.007,0)
 window.snap=(t,paused=false)=>{
   renderer.setSize(innerWidth,innerHeight)
   active.resize()
   if(paused)active.pause()
   active.update(t,t-prev)
   prev=t
   renderer.render(active.scene,active.cam)
   if(paused)active.pause()
   return renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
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
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.context().setOffline(true)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const ids = process.argv.slice(2).map(Number)
  for (const id of ids.length ? ids : [49, 36, 40, 41, 60, 53, 22, 29, 48]) {
    await page.setViewportSize({ width: 1200, height: 800 })
    await page.evaluate((id) => window.start(id), id)
    await page.waitForTimeout(175)
    if (id === 48) await page.evaluate(() => window.orbit(Math.PI + 0.352))
    const times =
      id === 48
        ? [0, 0.114, 0.228, 0.297, 0.4, 0.482, 0.58, 0.665, 0.735, 0.85, 1.218, 3.426]
        : id === 49
          ? [0.45, 1.23, 2.17, 3.82, 5.8, 10.6, 14.5, 18]
          : [0.56, 3.71, 6.11, 9.49, 12]
    for (const t of times) {
      const b64 = await page.evaluate((t) => window.snap(t), t)
      writeFileSync(out + '/' + id + '-t' + t + '.jpg', Buffer.from(b64, 'base64'))
      if (t === times.at(-1)) {
        assert.equal(
          await page.evaluate((t) => window.snap(t, true) === window.snap(t + 0.05, true), t),
          true,
        )
      }
    }
    if (id === 22 || id === 29 || id === 48) {
      for (const side of ['side', 'rear', 'other', 'front']) {
        const b64 = await page.evaluate((t) => {
          window.orbit(Math.PI / 2)
          return window.snap(t, true)
        }, times.at(-1))
        writeFileSync(out + '/' + id + '-' + side + '.jpg', Buffer.from(b64, 'base64'))
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    const mobile = await page.evaluate((t) => window.snap(t + 0.05), times.at(-1))
    writeFileSync(out + '/' + id + '-mobile.jpg', Buffer.from(mobile, 'base64'))
    if (id === 48) {
      const result = await page.evaluate(() => window.checkHop())
      console.log(result)
      const { drift, tilt, travel, contactFrames, gap, maxStep, feet, vertices } = result
      assert.equal(feet, 2)
      assert.ok(vertices > 50 && Number.isFinite(gap))
      assert.ok(gap > 0.02, 'throat protrudes below the muzzle')
      assert.ok(travel < 1e-5, 'toes slide during ground contact')
      assert.ok(contactFrames > 100 && contactFrames < 195, 'missing takeoff or landing')
      assert.ok(maxStep < 0.075, 'head snaps across frames')
      assert.ok(drift < 1e-6, 'skull no longer seated at neck joint')
      assert.ok(tilt < 0.1, 'kangaroo gaze tilts with the torso')
    }
    assert.deepEqual(errors, [])
    console.log(id, 'ok')
  }
} finally {
  await browser.close()
}
