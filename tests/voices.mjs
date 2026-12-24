import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import { stops, habitats } from '../src/data.js'

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.context().setOffline(true)
  await p.addInitScript(() => {
    const original = HTMLMediaElement.prototype.play
    window.started = []
    HTMLMediaElement.prototype.play = function () {
      window.player = this
      const data = this.src.split(',')[1]
      const script = Array.from(document.querySelectorAll('[id^="voice-"]')).find(
        (s) => s.textContent === data,
      )
      window.started.push(script?.id.slice(6))
      return original.call(this)
    }
  })
  const url = pathToFileURL(process.cwd() + '/index.html').href
  await p.goto(url + '#animal-22')
  const tap = (s) => p.locator(s).first().click({ timeout: 12000 })
  const playing = async () => {
    await p.waitForFunction(() => window.player && !player.paused && player.currentTime > 0.05)
    return p.evaluate(() => started.at(-1))
  }
  const stopped = () => p.waitForFunction(() => player.paused && !player.getAttribute('src'))
  for (const yesFirst of [true, false]) {
    await p.waitForSelector('#learn')
    await p.evaluate((first) => {
      const original = Math.random
      try {
        Math.random = () => (first ? 0.1 : 0.9)
        document.querySelector('#learn').click()
      } finally {
        Math.random = original
      }
    }, yesFirst)
    const a = stops.find((s) => s.id === 22)
    assert.equal(await p.locator('.choices button').first().textContent(), yesFirst ? a.yes : a.no)
    await tap('#read')
    assert.equal(await playing(), 'story-22')
    await p.evaluate(() => (player.currentTime = player.duration - 0.18))
    await p.waitForFunction(() => started.at(-1) !== 'story-22')
    assert.equal(await playing(), yesFirst ? 'quiz-22' : 'flip-22')
    if (yesFirst) {
      await tap('#read')
      await stopped()
      assert.match(await p.locator('#read').innerText(), /听一听/)
      await tap('#read')
      assert.equal(await playing(), 'story-22')
      await tap('.choices button')
      await stopped()
    } else {
      await p.evaluate(() => (player.currentTime = player.duration - 0.18))
      await stopped()
    }
    await tap('.close')
  }
  await p.goto(url + '?test=habitat#animal-2')
  await tap('#mode')
  await tap('.spot:visible')
  await tap('#read')
  assert.match(await playing(), /^place-/)
  await tap('.close')
  await stopped()
  await tap('#back')
  await tap('#up')
  await tap('#guide')
  await tap('[data-star="6"]')
  await tap('#listen')
  assert.equal(await playing(), 'space-6')
  await tap('#nextP')
  await stopped()
  const durations = await p.evaluate(async () => {
    const ctx = new OfflineAudioContext(1, 24000, 24000)
    const result = []
    for (const s of document.querySelectorAll('[id^="voice-"]')) {
      const binary = Uint8Array.from(atob(s.textContent), (c) => c.charCodeAt(0))
      const audio = await ctx.decodeAudioData(binary.buffer)
      if (audio.duration < 1 || !audio.getChannelData(0).some((x) => Math.abs(x) > 0.01))
        throw Error(s.id)
      result.push(audio.duration)
    }
    return result
  })
  assert.equal(durations.length, stops.length * 3 + Object.keys(habitats).length + 10)
  assert.deepEqual(errors, [])
  console.log(
    'Offline playback, order, stop and navigation passed.',
    durations.length,
    'clips decoded,',
    durations.reduce((a, b) => a + b, 0).toFixed(1),
    'seconds',
  )
} finally {
  await browser.close()
}
