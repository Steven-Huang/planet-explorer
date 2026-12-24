import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
mkdirSync('test-output', { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 830 }, hasTouch: true })
  let errors = []
  page.on('console', (e) => {
    if (e.type() === 'error') {
      errors.push(e.text())
      console.log(e.text().slice(0, 900))
    }
  })
  page.on('pageerror', (e) => {
    console.log(e)
    errors.push(e.message)
  })
  await page.context().setOffline(true)
  await page.goto('file://' + process.cwd() + '/index.html')
  const tap = async (s) => page.locator(s).first().click({ timeout: 6000 })
  async function snap(n) {
    await page.waitForTimeout(950)
    await page.screenshot({ path: 'test-output/' + n + '.jpg', quality: 92 })
    console.log(
      n,
      await page.locator('#scale').textContent(),
      await page.locator('.pin:not([hidden]) strong').allTextContents(),
    )
  }
  await page.waitForFunction(() => document.querySelector('#splash').style.opacity === '0')
  await tap('[data-planet="3"]')
  await snap('china')
  assert.equal(await page.locator('#lens').getAttribute('data-area'), '中国')
  const total = () => page.locator('.pin:not([hidden])').count()
  const start = await total()
  await tap('#lens')
  assert.equal(await page.locator('[data-id]').count(), 23)
  await snap('chineseFauna')
  await tap('[data-find="7"]')
  await page.waitForTimeout(1300)
  await tap('[data-species="7"][title*="山东"] strong')
  assert.match(await page.locator('.where').innerText(), /山东威海/)
  await tap('#back')
  await tap('#lens')
  await page.selectOption('#region', '澳大利亚')
  assert.equal(await page.locator('[data-id]').count(), 5)
  await tap('[data-find="49"]')
  await snap('australia')
  assert.ok(
    (await page.locator('[data-species="49"]').isVisible()) ||
      (await page.locator('[data-species="49"] strong').isVisible()),
  )
  await tap('#reset')
  await page.waitForTimeout(1150)
  assert.equal(await page.locator('#lens').getAttribute('data-area'), '中国')
  for (const n of ['region', 'zoom', 'high']) {
    for (let i = 0; i < (n === 'high' ? 2 : 3); i++) await tap('#plus')
    await snap(n)
    if (n === 'region') assert.ok((await total()) > start)
    if (n === 'zoom') {
      await tap('#animals')
      assert.ok(await page.locator('#pins').isHidden())
      await snap('relief')
      await tap('#animals')
    }
  }
  await tap('#tilt')
  await snap('flat')
  await tap('#reset')
  await page.waitForTimeout(850)
  await page.mouse.move(685, 410)
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 135)
  await snap('smallEarth')
  const canceled = await page.evaluate(
    () =>
      !document
        .querySelector('#view')
        .dispatchEvent(
          new WheelEvent('wheel', {
            ctrlKey: true,
            deltaY: -60,
            cancelable: true,
            bubbles: true,
            clientX: 685,
            clientY: 410,
          }),
        ),
  )
  assert.ok(canceled)
  await snap('restored')
  await tap('#reset')
  await page.setViewportSize({ width: 390, height: 844 })
  await snap('mChina')
  const session = await page.context().newCDPSession(page)
  for (let d of [0, 10, 20, 40, 60, 80, 100]) {
    const touchPoints = [
      { x: 171 - d, y: 440 },
      { x: 219 + d, y: 440 },
    ]
    await session.send('Input.dispatchTouchEvent', { type: d ? 'touchMove' : 'touchStart', touchPoints })
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await snap('mZoom')
  assert.equal(await page.evaluate(() => visualViewport.scale), 1)
  await tap('#lens')
  await snap('mRegion')
  await tap('[data-find="47"]')
  await snap('mRiver')
  await tap('[data-species="47"] strong')
  await page.locator('#learn').waitFor()
  assert.match(await page.locator('#learn').textContent(), /江豚/)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
