import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const output = 'test-output/return-globe'
mkdirSync(output, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 830 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 350))
  })
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    const queue = []
    let now = 0
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.advance = (frames) => {
      while (frames-- > 0) {
        now += 50
        queue.splice(0).forEach((fn) => fn(now))
      }
    }
  })
  await page.goto(pathToFileURL(process.cwd() + '/index.html').href)
  await page.waitForFunction(() => document.querySelector('#splash').style.opacity === '0', null, {
    polling: 100,
  })
  const click = (sel) => page.evaluate((sel) => document.querySelector(sel).click(), sel)
  const results = []
  async function check(label) {
    const { image, counts } = await page.evaluate(() => {
      advance(3)
      const view = document.querySelector('#view')
      const canvas = document.createElement('canvas')
      canvas.width = view.width
      canvas.height = view.height
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(view, 0, 0)
      const count = (x, y, w, h, accept) => {
        const pixels = ctx.getImageData(x, y, w, h).data
        let n = 0
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i + 3] > 180 && accept(pixels[i], pixels[i + 1], pixels[i + 2])) n++
        return n
      }
      // Exclude the golden rings, satellite panels and cylindrical fuselage.
      const planet = count(1116, 555, 44, 44, (r, g, b) => r > 135 && r > g * 1.19 && r > b * 1.35)
      const beacon = count(238, 187, 54, 45, (r, g, b) => r > 140 && r > g * 1.25 && r > b * 1.3)
      const cap = count(229, 217, 48, 32, (r, g, b) => b > 170 && g > 150 && r > 125 && b > r)
      return { image: canvas.toDataURL().split(',')[1], counts: { planet, beacon, cap } }
    })
    writeFileSync(output + '/' + label + '.png', Buffer.from(image, 'base64'))
    results.push({ label, ...counts })
  }
  await click('[data-planet="3"]')
  await check('start')
  for (const id of [1, 49, 40, 28, 2, 1, 22, 29, 46, 47]) {
    await click('#compass')
    await click('[data-id="' + id + '"]')
    await page.evaluate(() => advance(4))
    if ([22, 29].includes(id)) {
      const action = page.locator('#activity')
      assert.equal(await action.innerText(), '林间行走')
      await page.setViewportSize({ width: 390, height: 844 })
      await page.evaluate(() => advance(3))
      await page.waitForTimeout(600)
      await page.screenshot({ path: output + '/' + id + '-activity.jpg' })
      for (const next of [id === 22 ? '坐着吃竹' : '树上休息', '林间行走']) {
        const target = await action.boundingBox()
        await page.mouse.click(target.x + target.width / 2, target.y + target.height / 2)
        assert.equal(await action.innerText(), next)
        assert.equal(await page.locator('#under .spot').count(), 2)
        await page.evaluate(() => advance(4))
        await click('#mode')
        await page.evaluate(() => advance(1))
        await click('#mode')
      }
      await page.setViewportSize({ width: 1366, height: 830 })
      await page.evaluate(() => advance(3))
    } else assert.equal(await page.locator('#activity').count(), 0)
    await click('#back')
    await check('return-' + id + '-' + results.length)
  }
  console.table(results)
  assert.deepEqual(errors, [])
  for (const row of results) {
    assert.ok(row.planet > 800, row.label + ' missing planet')
    assert.ok(row.beacon > 45, row.label + ' missing beacon')
    assert.ok(row.cap > 300, row.label + ' missing dish')
  }
} finally {
  await browser.close()
}
