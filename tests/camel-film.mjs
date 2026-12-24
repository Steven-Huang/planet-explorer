import { chromium } from 'playwright-core'
import { mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const dir = 'test-output/camel-frames'
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 720 } })
  page.on('pageerror', (e) => console.log(e.message))
  await page.context().setOffline(true)
  await page.addInitScript(() => {
    const frames = []
    HTMLCanvasElement.prototype.setPointerCapture = () => {}
    window.requestAnimationFrame = (fn) => frames.push(fn)
    window.draw = (t) => frames.splice(0).forEach((fn) => fn(t))
  })
  await page.goto(pathToFileURL(process.cwd() + '/单峰驼预览.html').href)
  await page.waitForFunction(() => document.querySelector('#splash').style.opacity === '0', null, {
    polling: 100,
  })
  await page.evaluate(() => document.fonts.ready)
  for (let i = -8; i < 192; i++) {
    let image = await page.evaluate((i) => {
      const scene = document.querySelector('#view')
      const smooth = (x) => {
        let t = Math.min(1, Math.max(x, 0))
        return t * t * (3 - 2 * t)
      }
      const zoom = (n) => smooth((n - 73) / 70)
      if (i > 73 && i <= 143)
        scene.dispatchEvent(
          new WheelEvent('wheel', {
            deltaY: -652 * (zoom(i) - zoom(i - 1)),
            bubbles: true,
            cancelable: true,
          }),
        )
      const x = 600 + 96 * smooth((i - 127) / 64)
      if (i === 103)
        scene.dispatchEvent(
          new PointerEvent('pointerdown', { pointerId: 1, clientX: x, clientY: 460, bubbles: true }),
        )
      if (i > 103)
        scene.dispatchEvent(
          new PointerEvent('pointermove', { pointerId: 1, clientX: x, clientY: 460, bubbles: true }),
        )
      window.draw(((i + 10) * 1000) / 24)
      return i < 0 ? '' : scene.toDataURL('image/jpeg', 0.955).split(',')[1]
    }, i)
    if (i >= 0)
      writeFileSync(dir + '/' + String(i).padStart(3, '0') + '.jpg', Buffer.from(image, 'base64'))
    if (i % 48 === 0) console.log('frame', i)
  }
} finally {
  await browser.close()
}
