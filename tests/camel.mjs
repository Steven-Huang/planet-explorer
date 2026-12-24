import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
mkdirSync('test-output', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 830 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e)
    errors.push(e.message)
  })
  page.on('console', (e) => {
    if (e.type() === 'error') {
      console.log(e.text().slice(0, 500))
      errors.push(e.text())
    }
  })
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(process.cwd() + '/单峰驼预览.html').href)
  const tap = (s) => page.locator(s).first().click({ timeout: 5000 })
  const snap = async (n) => {
    await page.waitForTimeout(670)
    await page.screenshot({ path: 'test-output/' + n + '.jpg', quality: 96 })
    console.log(n)
  }
  await page.waitForFunction(() => document.querySelector('#splash').style.opacity === '0')
  assert.match(await page.locator('#learn').innerText(), /单峰驼/)
  await snap('dromedary')
  await tap('#pause')
  for (let i = 0; i < 6; i++) await tap('#plus')
  await snap('portraitCamel')
  await page.mouse.move(600, 590)
  await page.mouse.down()
  await page.mouse.move(704, 590, { steps: 8 })
  await page.mouse.up()
  await snap('faceCamel')
  await tap('#reset')
  await tap('#pause')
  await snap('walkingCamel')
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('mobileCamel')
  await tap('#learn')
  await tap('.close')
  await tap('#mode')
  await tap('#mode')
  await tap('#back')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
