import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const before = process.argv.includes('--before')
const out = 'test-output/halo/' + (before ? 'before' : 'after')
mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 830 } })
  const errors = [],
    results = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 500))
  })
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    const frames = []
    let ms = 0,
      seed = 8201
    Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    window.requestAnimationFrame = (f) => frames.push(f)
    window.advance = (n) => {
      while (n-- > 0) {
        ms += 100
        frames.splice(0).forEach((f) => f(ms))
      }
    }
  })
  await page.goto(pathToFileURL(process.cwd() + '/' + (before ? out + '/' : '') + 'index.html').href)
  await page.waitForFunction(() => document.querySelector('#splash').style.opacity === '0', null, {
    polling: 100,
  })
  const tap = (selector) => page.evaluate((s) => document.querySelector(s).click(), selector)
  const step = (n) => page.evaluate((n) => advance(n), n)
  const resize = async (width, height) => {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(
      ([w, h]) => {
        const view = document.querySelector('#view')
        return view.width === w && view.height === h
      },
      [width, height],
      { polling: 50 },
    )
  }
  const focus = async (i) => {
    await tap('#guide')
    await tap('[data-star="' + i + '"]')
    await step(2)
    assert.ok(await page.locator('#lesson h1').isVisible())
  }
  const drag = async (dx, dy = 0) => {
    const { width, height } = page.viewportSize()
    const x = width / height < 0.93 ? width * 0.5 : width * 0.284
    const y = width / height < 0.93 ? height * 0.276 : height * 0.51
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 6 })
    await page.mouse.up()
    // Stop inertial rotation at a repeatable angle.
    await page.mouse.click(x, y)
  }
  const snap = async (label, scale = 1, measure = true) => {
    const stats = await page.evaluate(
      ({ scale, measure }) => {
        const view = document.querySelector('#view')
        view.getAnimations().forEach((a) => a.finish())
        advance(1)
        if (!measure) return
        const w = view.width,
          h = view.height,
          portrait = w / h < 0.93
        const cx = w * (portrait ? 0.5 : 0.284),
          cy = h * (portrait ? 0.276 : 0.51)
        const r = (portrait ? Math.min(h * 0.132, w * 0.268) : Math.min(w * 0.177, h * 0.29)) * scale
        // Inspect the canvas before CSS compositing over the galaxy. Sample
        // brightness using premultiplied RGB so near-zero alpha cannot hide a gap.
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const ctx = c.getContext('2d', { willReadFrequently: true })
        ctx.drawImage(view, 0, 0)
        const rgba = ctx.getImageData(0, 0, w, h).data
        const rays = []
        for (let n = 0; n < 64; n++) {
          const a = (n * Math.PI) / 32
          const sample = (d) => {
            const x = Math.floor(cx + Math.cos(a) * d),
              y = Math.floor(cy + Math.sin(a) * d)
            if (x < 0 || y < 0 || x >= w || y >= h) return null
            const k = 4 * (y * w + x)
            return (Math.max(rgba[k], rgba[k + 1], rgba[k + 2]) * rgba[k + 3]) / 255
          }
          const edge = sample(r + 2)
          if (edge === null) continue
          const row = Array.from({ length: Math.ceil(r * 0.7) }, (_, i) => sample(r + 2 + i)).filter(
            (x) => x !== null,
          )
          const peak = Math.max(...row)
          rays.push({ n, edge, peak, delay: row.indexOf(peak) })
        }
        return {
          rays: rays.length,
          radius: r,
          minimum: Math.min(...rays.map((x) => x.edge)),
          maxDelay: Math.max(...rays.map((x) => x.delay)),
          left: rays.find((x) => x.n === 32)?.edge,
          right: rays.find((x) => x.n === 0)?.edge,
        }
      },
      { scale, measure },
    )
    await page.screenshot({ path: out + '/' + label + '.png', animations: 'disabled' })
    if (stats) results.push({ label, ...stats })
    console.log(label, stats ? JSON.stringify(stats) : 'captured')
    assert.deepEqual(errors, [])
  }
  await step(2)
  await snap('atlas', 1, false)
  await focus(5)
  await snap('initial')
  await drag(157)
  await snap('jupiter')
  await tap('#plus')
  await step(10)
  await snap('zoom', 1.21)
  await drag(-78, 114)
  await snap('tilt', 1.21)
  for (let i = 0; i < 5; i++) await tap('#minus')
  await step(10)
  await snap('small', 0.58)
  await tap('#up')
  await step(2)
  await snap('back', 1, false)
  await tap('#orbit')
  await step(4)
  await snap('orbits', 1, false)
  await tap('#up')
  for (const id of [0, 1, 2, 3, 4, 6, 7, 8, 9]) {
    await focus(id)
    await drag(146, 63)
    await snap('planet-' + id, 1, ![6, 7, 9].includes(id))
    await tap('#up')
  }
  await resize(390, 844)
  await focus(5)
  await drag(130, 80)
  await snap('mobile')
  await tap('#plus')
  await step(10)
  await snap('mobile-zoom', 1.21)
  await resize(1366, 830)
  await snap('resized', 1.21)
  for (let k = 0; k < 4; k++) await tap('#plus')
  await step(12)
  await drag(-254, -105)
  await snap('max-zoom', 2.1)
  await tap('#up')
  await step(2)
  await tap('[data-planet="3"]')
  await step(3)
  await snap('earth', 1, false)
  await tap('#compass')
  await tap('[data-id="48"]')
  await step(3)
  await tap('#back')
  await step(3)
  await snap('earth-return', 1, false)
  await tap('#up')
  await step(3)
  await focus(5)
  await drag(157)
  await snap('revisit')
  writeFileSync(out + '/measurements.json', JSON.stringify(results, null, 2))
  if (!before)
    for (const row of results) {
      // At the maximum focus magnification part of the globe leaves the viewport.
      assert.ok(row.rays >= (row.label === 'max-zoom' ? 20 : 64), row.label + ' cropped')
      assert.ok(row.minimum > 12, row.label + ' missing glow')
      assert.ok(row.maxDelay <= 2, row.label + ' detached glow')
      if (row.label === 'jupiter') assert.ok(row.left > row.right * 1.3, 'missing directional rim')
    }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
