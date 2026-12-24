import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
const folder = 'test-output/' + (process.argv[2] || 'current')
mkdirSync(folder, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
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
  const ids = process.argv.slice(3).map(Number)
  for (const id of ids.length ? ids : [22, 21, 23, 3, 9, 16, 8]) {
    await tap('#compass')
    await tap('[data-id="' + id + '"]')
    await page.waitForTimeout(220)
    for (const mode of ['body', 'head']) {
      const pic = await page.evaluate(
        ({ mode, id }) => {
          if (mode === 'head') {
            document.querySelector('#pause').click()
            for (let i = 0; i < 7; i++) document.querySelector('#plus').click()
            const view = document.querySelector('#view')
            view.setPointerCapture = () => {}
            const drag = (type, x) =>
              view.dispatchEvent(
                new PointerEvent(type, {
                  clientX: x,
                  clientY: 400,
                  pointerId: 1,
                  bubbles: true,
                  cancelable: true,
                }),
              )
            drag('pointerdown', 600)
            drag('pointermove', id > 20 ? 677 : 656)
            drag('pointerup', id > 20 ? 677 : 656)
          }
          for (let i = 0; i < (mode === 'head' ? 13 : id > 20 ? 15 : 9); i++) window.frame()
          return document.querySelector('#view').toDataURL('image/jpeg', 0.96).split(',')[1]
        },
        { id, mode },
      )
      writeFileSync(folder + '/' + id + '-' + mode + '.jpg', Buffer.from(pic, 'base64'))
    }
    console.log(id, await page.locator('#learn').innerText())
    await tap('#back')
    assert.deepEqual(errors, [])
  }
} finally {
  await browser.close()
}
