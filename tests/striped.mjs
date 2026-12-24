import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = 'test-output/striped'
mkdirSync(dir, { recursive: true })
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import * as T from 'three'
 import {striped} from './src/striped'
 import {group,V} from './src/util'
 const r=new T.WebGLRenderer({antialias:true})
 r.setSize(960,640)
 const cam=new T.OrthographicCamera(-1.5,1.5,1,-1,.01,50)
 window.study=id=>{
 const scene=new T.Scene()
 scene.background=new T.Color(0xc8c9bd)
 scene.add(new T.HemisphereLight(0xe0f5ff,0xffdaa2,1.14))
 const light=new T.DirectionalLight(0xffefd0,2.76);light.position.set(-10,11,5);scene.add(light)
 const parent=group(scene),actor=striped(parent,id,()=>0)
 const frames={}
 function shot(name,angle,size,at){
   cam.position.set(Math.sin(angle)*6,.58,Math.cos(angle)*6).add(at)
   cam.lookAt(at)
   cam.zoom=1/size
   cam.updateProjectionMatrix()
   r.render(scene,cam)
   frames[name]=r.domElement.toDataURL('image/jpeg',.945).split(',')[1]
 }
 for(let i=1;i<=120;i++){
   actor.update(i*.05,.05)
   if(i!==12&&i!==120)continue
   parent.position.setScalar(0);parent.rotation.y=0
   const at=V(id===26?0:.119,id===26?1.16:.911,0)
   if(i===12){
     shot("side",0,1.55,at)
     shot("front",id===26?-1.52:-1.137,id===26?.571:.496,actor.focus)
     shot("angle",-.53,1.378,at)
   }else shot("action",0,1.55,at)
 }
 return frames
 }`,
  },
  bundle: true,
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
  for (const id of [26, 28, 37]) {
    const pics = await page.evaluate((id) => study(id), id)
    for (const [tag, bytes] of Object.entries(pics))
      writeFileSync(dir + '/' + id + '-' + tag + '.jpg', Buffer.from(bytes, 'base64'))
    assert.deepEqual(errors, [])
    console.log(id, 'side, head, angle and action OK')
  }
} finally {
  await browser.close()
}
