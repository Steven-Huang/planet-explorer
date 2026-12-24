import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('test-output', { recursive: true })
let browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  let page = await browser.newPage({ viewport: { width: 1200, height: 764 } })
  let errs = []
  page.on('console', (e) => {
    if (e.type() === 'error') {
      console.log(e.text().slice(0, 400))
      errs.push(e.text())
    }
  })
  page.on('pageerror', (e) => {
    console.log(e)
    errs.push(e.message)
  })
  await page.context().setOffline(true)
  await page.goto('file://' + process.cwd() + '/index.html')
  let tap = (s) => page.locator(s).first().click({ timeout: 8000 })
  let shot = async (n) => {
    await page.waitForTimeout(600)
    await page.screenshot({ path: 'test-output/' + n + '.jpg', quality: 91 })
    console.log(n)
  }
  await page.waitForFunction(() => document.querySelector('#splash').style.opacity === '0')
  await shot('solar')
  await tap('[data-planet="6"]')
  await shot('saturn')
  await tap('#up')
  await tap('#orbit')
  await shot('motion')
  await tap('#up')
  await tap('[data-planet="3"]')
  await shot('earth')
  await tap('#land')
  await shot('land')
  await tap('#terrain')
  for (let i = 0; i < 6; i++) {
    await tap('[data-area="' + i + '"]')
    await shot('terrain' + i)
  }
  await tap('#land')
  for (let i of [22, 24, 28, 25, 26, 21, 20, 23, 27, 29, 30, 16, 17, 18, 19, 1, 7]) {
    await tap('#compass')
    await tap('[data-id="' + i + '"]')
    await shot('animal' + i)
    await tap('#back')
  }
  assert.deepEqual(errs, [])
} finally {
  await browser.close()
}
