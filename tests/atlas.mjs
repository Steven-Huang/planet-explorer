import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { stops } from '../src/data.js'
import { pathToFileURL } from 'node:url'
const dir = 'test-output/' + (process.argv[2] || 'after')
const ids = process.argv.slice(3).map(Number)
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: dir.endsWith('mobile') ? {width:390,height:844} : { width: 1000, height: 670 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 500))
  })
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    let time = 0
    const queue = []
    window.requestAnimationFrame = (cb) => queue.push(cb)
    window.capture = (n) => {
      for (let i = 0; i < n; i++) {
        time += 50
        queue.splice(0).forEach((cb) => cb(time))
      }
      return document.querySelector('#view').toDataURL('image/jpeg', 0.87).split(',')[1]
    }
  })
  await page.goto(pathToFileURL(process.cwd() + '/index.html').href)
  await page.waitForFunction(() => document.querySelector('#splash').style.opacity === '0', null, {
    polling: 100,
  })
  const click = (s) => page.evaluate((s) => document.querySelector(s).click(), s)
  await click('[data-planet="3"]')
  for (const { id, name } of stops) {
    if (ids.length && !ids.includes(id)) continue
    await click('#compass')
    await click('[data-id="' + id + '"]')
    await page.waitForFunction((name)=>document.querySelector('#learn')?.textContent.includes(name),name,{polling:100,timeout:8000})
    await page.waitForTimeout(125)
    const shot = async (n, suffix = '') => {
      const pic = await page.evaluate((n) => window.capture(n), n)
      writeFileSync(dir + '/' + id + suffix + '.jpg', Buffer.from(pic, 'base64'))
      assert.deepEqual(errors, [])
    }
    await shot(12)
    if (dir.endsWith('after')) {
      await click('#pause')
      for (let i = 0; i < 6; i++) await click('#plus')
      await shot(9, '-detail')
    }
    console.log(id, name)
    await click('#back')
  }
} finally {
  await browser.close()
}
