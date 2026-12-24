import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const out = 'test-output/joins'
mkdirSync(out, { recursive: true })

// Surface nets are indexed: count disjoint patches even when their bounds overlap.
function components(geo) {
  const roots = Int32Array.from({ length: geo.attributes.position.count }, (_, i) => i)
  function root(i) {
    while (i !== roots[i]) i = roots[i] = roots[roots[i]]
    return i
  }
  const idx = geo.index.array
  for (let i = 0; i < idx.length; i += 3) {
    const a = root(idx[i])
    roots[root(idx[i + 1])] = a
    roots[root(idx[i + 2])] = a
  }
  const sizes = new Map()
  for (let i = 0; i < roots.length; i++) sizes.set(root(i), 1 + (sizes.get(root(i)) || 0))
  return [...sizes.values()].sort((a, b) => b - a)
}
// Intersect a line normal to the XY plane with the current skin, and
// measure the inward clearance to the two sides of that section.
function depthSampler(geo, filter) {
  const p = geo.attributes.position.array,
    idx = geo.index.array
  const tris = []
  for (let i = 0; i < idx.length; i += 3)
    if (filter(p[3 * idx[i]])) tris.push(idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3)
  return ({ x, y, z }) => {
    let lo = Infinity,
      hi = -Infinity
    for (let t = 0; t < tris.length; t += 3) {
      const a = tris[t],
        b = tris[t + 1],
        c = tris[t + 2]
      if (
        x < Math.min(p[a], p[b], p[c]) ||
        x > Math.max(p[a], p[b], p[c]) ||
        y < Math.min(p[a + 1], p[b + 1], p[c + 1]) ||
        y > Math.max(p[a + 1], p[b + 1], p[c + 1])
      )
        continue
      const dx = x - p[a],
        dy = y - p[a + 1],
        ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        vx = p[c] - p[a],
        vy = p[c + 1] - p[a + 1]
      const det = ux * vy - uy * vx
      if (!det) continue
      const u = (dx * vy - dy * vx) / det,
        v = (dy * ux - dx * uy) / det
      if (u < 0 || v < 0 || u + v > 1) continue
      const height = p[a + 2] * (1 - u - v) + p[b + 2] * u + p[c + 2] * v
      lo = Math.min(lo, height)
      hi = Math.max(hi, height)
    }
    return Math.min(hi - z, z - lo)
  }
}
function check(id) {
  const { T, walker, V } = window
  const actorRoot = new T.Group(),
    actor = walker(actorRoot, id, () => 0)
  const skin = actorRoot.getObjectByName('walker-skin')
  const head = actorRoot.getObjectByName('walker-head'),
    tail = actorRoot.getObjectByName('walker-tail')
  const face = depthSampler(skin.geometry, (x) => x < -0.08),
    croup = depthSampler(skin.geometry, (x) => x > 0.704)
  const pieces = components(skin.geometry)
  const cat = [29, 30, 32, 58].includes(id)
  const skull = cat ? head.children[0] : null
  const ears = cat
    ? skull.children.filter((e) => e.isGroup && e.children[0]?.geometry?.parameters?.widthSegments === 48)
    : head.children.filter((e) => e.name === 'walker-ear' || e.name === 'pinna')
  if (ears.length !== 2) throw Error('missing ears ' + id)
  const temple = cat ? depthSampler(skull.children[0].geometry, () => true) : face
  const pivot = V(),
    transform = new T.Matrix4()
  const root = tail.children[0]?.geometry
  const base = []
  if (root && id !== 62) {
    const { position, uv } = root.attributes
    // Coated plumes re-map UVs, so use the actual 32-sided first ring.
    const count = [20, 29, 32, 54, 55, 56, 58].includes(id) ? 33 : 19
    for (let i = 0; i < count; i++) base.push(V().fromBufferAttribute(position, i))
  }
  if (!base.length) base.push(V())
  let headDepth = Infinity,
    earDepth = Infinity,
    tailDepth = Infinity
  for (let i = 0; i <= 240; i++) {
    actor.update(i * 0.05, 0.05)
    if (i % 6 !== 0) continue
    actorRoot.updateMatrixWorld(true)
    if (!skin.geometry.attributes.position.array.every(Number.isFinite)) throw Error('invalid vertex: ' + id)
    const inv = transform.copy(skin.matrixWorld).invert()
    headDepth = Math.min(headDepth, face(head.getWorldPosition(pivot).applyMatrix4(inv)))
    for (const e of ears)
      earDepth = Math.min(earDepth, temple(cat ? e.position : e.getWorldPosition(pivot).applyMatrix4(inv)))
    for (const v of base) tailDepth = Math.min(tailDepth, croup(pivot.copy(v).applyMatrix4(tail.matrix)))
  }
  return { id, pieces, headDepth, earDepth, tailDepth, ring: base.length }
}
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      import * as T from 'three'
      import {walker} from './src/wildlife'
      import {V} from './src/util'
      Object.assign(window, {T, walker, V})
    `,
  },
  bundle: true,
  write: false,
  loader: { '.jpg': 'dataurl', '.png': 'dataurl' },
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.context().setOffline(true)
  await page.addScriptTag({
    content: outputFiles[0].text + '\n' + components.toString() + '\n' + depthSampler.toString(),
  })
  const ids = process.argv.slice(2).map(Number)
  const results = []
  for (const id of ids.length
    ? ids
    : [20, 24, 25, 29, 30, 32, 33, 34, 38, 39, 43, 44, 50, 51, 52, 54, 55, 56, 57, 58, 59, 61, 62, 63]) {
    const row = await page.evaluate(check, id)
    results.push(row)
    console.log(JSON.stringify(row))
  }
  writeFileSync(out + '/measurements.json', JSON.stringify(results, null, 2))
  for (const row of results) {
    assert.equal(row.pieces.length, 1, 'disconnected skin ' + row.id)
    assert.ok(row.headDepth > 0 && row.tailDepth > 0 && row.earDepth > 0, 'exposed attachment ' + row.id)
  }
} finally {
  await browser.close()
}
