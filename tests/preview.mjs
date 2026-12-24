import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
mkdirSync('test-output', { recursive: true })
let browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
let page = await browser.newPage()
page.on('console', (e) => console.log(e.text().slice(0, 220)))
page.on('pageerror', (e) => console.log(e))
await page.setViewportSize({ width: 1366, height: 840 })
await page.goto('file://' + process.cwd() + '/index.html')
await page.waitForTimeout(1500)
async function snap(n) {
  await page.screenshot({ path: 'test-output/' + n + '.jpg', quality: 90 })
}
await snap('map')
await page.setViewportSize({ width: 390, height: 844 })
await page.waitForTimeout(600)
await snap('mobile')
await browser.close()
