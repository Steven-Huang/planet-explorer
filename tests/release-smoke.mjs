import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { stops } from '../src/data.js'

const url = pathToFileURL(resolve('index.html')).href
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-unsafe-swiftshader', '--mute-audio'] })
try {
  assert.equal(stops.length, 60)
  for (const [width, height, mobile] of [[1152, 740, false], [390, 844, true]]) {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 })
    await context.setOffline(true)
    const page = await context.newPage()
    const errors = [], remote = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('request', r => { if (/^https?:/.test(r.url())) remote.push(r.url()) })
    const click = async (selector) => {
      const target = typeof selector === 'string' ? page.locator(selector).first() : selector
      await target[mobile ? 'tap' : 'click']({ timeout: 15000 })
    }
    const ready = () => page.waitForFunction(() => document.querySelector('#splash')?.style.opacity === '0', null, { timeout: 30000 })
    await page.goto(url)
    await ready()
    assert.equal(await page.locator('canvas#view').count(), 1)
    assert.equal(await page.locator('.planetLabel:visible').count(), 10)
    await click('#goEarth')
    await page.locator('#land').waitFor({state:'visible', timeout:15000})
    // Open a representative animal by its supported deep link.
    await page.goto(url + '?release-smoke=1#animal-46')
    await ready()
    await page.locator('#learn').waitFor({state:'visible',timeout:15000})
    assert.equal(await page.locator('[id^="voice-"]').count(), 214)
    await click('#tools'); await click('#sound'); await click('#closeTools')
    await click('#learn'); await click('#startQuiz')
    const s = stops.find(a => a.id === 46)
    await click(page.locator('.choices button').filter({hasText:s.no}).first())
    assert.equal(await page.locator('#quiz-star-number').innerText(),'0')
    await click(page.locator('.choices button').filter({hasText:s.yes}).first())
    assert.equal(await page.locator('#quiz-star-number').innerText(),'1')
    assert.deepEqual(errors,[]); assert.deepEqual(remote,[])
    console.log(`${width}x${height}: solar atlas, Earth, animal, 214 embedded narration clips, quiz scoring, no external requests or JS errors — PASS`)
    await context.close()
  }
} finally { await browser.close() }
