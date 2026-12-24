import * as T from 'three'
import {
  createIcons,
  BookOpen,
  Settings,
  Music,
  Sparkles,
  Compass,
  Trees,
  ChevronLeft,
  Mountain,
  Footprints,
  VolumeX,
  Volume2,
  Maximize,
  Minimize,
  CircleHelp,
  Hand,
  PawPrint,
  Plus,
  Minus,
  Scan,
  Earth,
  X,
  MapPin,
  ChevronRight,
  Check,
  Play,
  Pause,
  Headphones,
  Star,
  Waves,
} from 'lucide'
import { terrain, regions } from './terrain'
import { solar, planets } from './solar'
import china from '../assets/china.png'
import fauna from '../assets/fauna.png'
import wild from '../assets/wild.png'
import { globe } from './globe'
import { sites, stops, habitats } from './data'
import atlas from '../assets/sprites.png'
const $ = (s) => document.querySelector(s)
const onlineMode = document.body.hasAttribute('data-online')
let sceneLoading = false
const allowText = el => el?.closest?.('input,textarea,[contenteditable="true"]')
// Suppress native long-press selection/callout without cancelling pointer or touch events.
for (const type of ['contextmenu', 'selectstart', 'dragstart']) {
  document.addEventListener(type, event => {
    if (!allowText(event.target)) event.preventDefault()
  }, { passive: false, capture: true })
}
function showLoading(message) {
  const splash = $('#splash')
  splash.textContent = message
  splash.style.opacity = '1'
  splash.classList.add('online-loading')
  document.body.setAttribute('aria-busy', 'true')
}
function hideLoading() {
  const splash = $('#splash')
  splash.style.opacity = '0'
  splash.classList.remove('online-loading')
  document.body.removeAttribute('aria-busy')
}
const icons = () =>
  createIcons({
    icons: {
      BookOpen,
      Settings,
      Music,
      Sparkles,
      Compass,
      Trees,
      ChevronLeft,
      Mountain,
      Footprints,
      VolumeX,
      Volume2,
      Maximize,
      Minimize,
      CircleHelp,
      Hand,
      PawPrint,
      Plus,
      Minus,
      Scan,
      Earth,
      X,
      MapPin,
      ChevronRight,
      Check,
      Play,
      Pause,
      Headphones,
      Star,
      Waves,
    },
  })
const sprite = (i) => '<span class="sprite s' + i + '"></span>'
const style = document.createElement('style')
style.textContent = Array.from(
  { length: 64 },
  (_, i) =>
    '.s' +
    i +
    '{background-position:' +
    ((i % 4) * 100) / 3 +
    '% ' +
    (Math.floor((i % 16) / 4) * 100) / 3 +
    '%}',
).join('')
document.head.append(style)
for (const [k, url] of [atlas, wild, china, fauna].entries()) {
  style.sheet.insertRule(
    Array.from({ length: 16 }, (_, i) => '.sprite.s' + (i + k * 16)).join(',') +
      '{background-image:url(' +
      url +
      ')}',
  )
}
let cache = {}
try {
  cache = JSON.parse(localStorage.oceanV1 || '{}')
} catch {}
let dragEnd = 0
const buttons = sites.map((s) => {
  const el = document.createElement('button')
  el.className = 'pin'
  el.dataset.species = s.id
  el.title = s.place + ' · ' + s.name
  el.style.setProperty('--delay', -s.id * 0.47 + 's')
  el.innerHTML =
    '<span class="float">' +
    sprite(s.id) +
    '<strong>' +
    s.name +
    '</strong></span><i class="leader"></i>'
  el.setAttribute('aria-label', s.place + ' · ' + s.name)
  el.onclick = () => {
    if (performance.now() - dragEnd > 200) enter(s)
  }
  $('#pins').append(el)
  return [el, s]
})
function progress() {
  buttons.forEach(([e, s]) => e.classList.toggle('seen', !!cache[s.id]))
  $('#count').textContent = stops.filter((s) => cache[s.id]).length + '/' + stops.length
  try {
    localStorage.oceanV1 = JSON.stringify(cache)
  } catch {}
}
progress()
let relief,
  system,
  landMode = true,
  current,
  world,
  active,
  renderer,
  prev = 0
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2, 2100 / innerWidth))
  renderer.setSize(innerWidth, innerHeight, false)
  active.resize()
}
function tick(time) {
  const frameTime = (time - prev) / 1000,
    dt = Math.min(0.05, frameTime)
  prev = time
  active.update(time / 1000, active === world || active===system ? Math.min(0.1, frameTime) : dt)
  renderer.render(active.scene, active.cam)
  requestAnimationFrame(tick)
}
async function init() {
  renderer = new T.WebGLRenderer({ canvas: $('#view'), alpha: true, antialias: true })
  const onPlanet = i => { if (performance.now() - dragEnd > 200) openPlanet(i) }
  // Web first paint only builds the solar atlas. Terrain and Earth data load on first entry.
  if (onlineMode) {
    showLoading('正在点亮星空…')
    system = await solar(onPlanet)
  } else {
    ;[world, system, relief] = await Promise.all([globe(buttons), solar(onPlanet), terrain()])
  }
  active = system
  addEventListener('resize', resize)
  resize()
  icons()
  requestAnimationFrame(tick)
  const directId = document.body.hasAttribute('data-camel') || location.hash === '#camel'
    ? 27 : Number(location.hash.match(/^#animal-(\d+)$/)?.[1])
  const direct = stops.find(stop => stop.id === directId)
  if (direct) {
    if (await openPlanet(3)) enter(direct)
  }
  hideLoading()
}
const pointers = new Map()
const midpoint = () => {
  const [a, b] = pointers.values()
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
}
const manipulation = (e) => !$('#modal').open && !e.target.closest?.('#lesson,.geoText,#toolbox')
document.addEventListener('pointerdown', (e) => {
  if (!active || !e.target.closest('#view,.pin,.planetLabel') || pointers.size >= 2) return
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, time: e.timeStamp, total: 0 })
  active.stop()
  if (!e.target.closest('.pin,.planetLabel')) e.target.setPointerCapture(e.pointerId)
  if (pointers.size === 2) for (const p of pointers.values()) p.total = 13
})
addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId)
  if (!p) return
  const dx = e.clientX - p.x,
    dy = e.clientY - p.y,
    before = pointers.size === 2 ? midpoint() : null
  p.x = e.clientX
  p.y = e.clientY
  p.total += Math.hypot(dx, dy)
  if (p.total > 12) {
    dragEnd = performance.now()
    if (before) {
      const center = midpoint()
      active.zoom(center.gap / before.gap, center.x, center.y)
    } else active.drag(dx, dy, Math.max(0.012, (e.timeStamp - p.time) / 1000))
  }
  p.time = e.timeStamp
})
for (const ev of ['pointerup', 'pointercancel'])
  addEventListener(ev, (e) => {
    if (pointers.get(e.pointerId)?.total > 12) dragEnd = performance.now()
    pointers.delete(e.pointerId)
  })
// Chromium sends trackpad pinch as Ctrl+wheel. Safari also uses gesture events.
let lastScale = 1,
  gesturing = false
for (const type of ['gesturestart', 'gesturechange', 'gestureend'])
  addEventListener(
    type,
    (e) => {
      if (!active || !manipulation(e)) return
      e.preventDefault()
      if (type === 'gesturestart') {
        lastScale = 1
        gesturing = true
      }
      if (type === 'gesturechange' && pointers.size < 2 && e.scale > 0) {
        active.zoom(e.scale / lastScale, e.clientX, e.clientY)
        lastScale = e.scale
      }
      if (type === 'gestureend') gesturing = false
    },
    { passive: false, capture: true },
  )
addEventListener(
  'wheel',
  (e) => {
    if (!active || !manipulation(e)) return
    e.preventDefault()
    if (gesturing || pointers.size === 2) return
    const unit = e.deltaMode === 1 ? 15 : e.deltaMode === 2 ? innerHeight : 1
    const wheel = e.deltaY * unit
    const k = e.ctrlKey ? 0.009 : e.metaKey ? 0.003 : 0.0021
    active.zoom(Math.exp(-Math.max(-0.59, Math.min(0.59, wheel * k))), e.clientX, e.clientY)
  },
  { passive: false, capture: true },
)
$('#plus').onclick = () => active.zoom(active === world ? 1.46 : 1.21)
$('#minus').onclick = () => active.zoom(1 / (active === world ? 1.46 : 1.21))
$('#tilt').onclick = () => {
  world.tilt()
  toast($('#tilt').title === '切换斜视' ? '俯视地形' : '斜视地形')
}
init().catch((e) => {
  console.error(e)
  $('#splash').textContent = '请使用支持 WebGL 2 的浏览器并开启硬件加速'
})
import {soundtrack} from './music'
import {quizSoundPlayer} from './quiz-sound'
import { dive } from './dive'
const modal = $('#modal'),
  under = $('#under')
let timer,
  sound = true,
  musicEnabled = true,
  audioCtx,
  volume,duck,musicGain,
  reading = false
// Version 2 migrates away from v1, which automatically persisted its old default 'off'.
// After this update, an intentional off setting is preserved. Master mute is unchanged.
try{sound=localStorage.oceanSoundV1!=='off';musicEnabled=localStorage.oceanMusicPreferenceV2!=='off'}catch{}
function ensureAudio(){
  if(audioCtx)return audioCtx
  const AudioAPI=window.AudioContext||window.webkitAudioContext
  if(!AudioAPI)return null
  try{
    audioCtx=new AudioAPI()
    volume=audioCtx.createGain()
    volume.gain.value=.88
    volume.connect(audioCtx.destination)
    return audioCtx
  }catch{return null}
}
function ensureMusic(){
  const ctx=ensureAudio()
  if(!ctx)return
  if(!musicGain){
    musicGain=ctx.createGain()
    musicGain.gain.value=0
    musicGain.connect(volume)
    duck=soundtrack(ctx,musicGain)
    duck(!!reading)
  }
  musicGain.gain.setTargetAtTime(sound&&musicEnabled?1:0,ctx.currentTime,.065)
  if(sound&&musicEnabled)ctx.resume().catch(()=>{})
}
const quizFX=quizSoundPlayer(ensureAudio,()=>volume,()=>sound)
const icon = (n) => '<i data-lucide="' + n + '"></i>'
const toolbox = $('#toolbox')
function setTools(open = false) {
  toolbox.hidden = !open
  $('#tools').setAttribute('aria-expanded', String(open))
}
$('#tools').onclick = () => setTools(toolbox.hidden)
$('#closeTools').onclick = () => { setTools(); $('#tools').focus() }
document.addEventListener('pointerdown', e => {
  if (!toolbox.hidden && !e.target.closest('#toolbox,#tools')) setTools()
}, true)
$('#goEarth').onclick = () => openPlanet(3)

const starTotal = () => stops.filter((s) => cache[s.id] === 2).length
let clearReward = () => {}
function rewardMarkup() {
  const earned = starTotal()
  return '<div class="quiz-star-count" aria-label="已收集 ' + earned + ' / ' + stops.length + ' 颗星星">' +
    icon('star') + '<strong id="quiz-star-number">' + earned + '</strong><span>/' + stops.length + '</span></div>'
}
function rewardStar(origin, earned) {
  clearReward()
  const badge = modal.querySelector('.quiz-star-count')
  if (!badge) return
  badge.querySelector('strong').textContent = earned
  badge.setAttribute('aria-label', '已收集 ' + earned + ' / ' + stops.length + ' 颗星星')
  badge.classList.add('just-earned')
  // The star count reflects the saved score immediately; motion is purely decorative.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !origin.animate) return
  const overlay = document.createElement('div')
  overlay.className = 'quiz-reward-fx'
  overlay.setAttribute('aria-hidden', 'true')
  modal.append(overlay)
  const box = modal.getBoundingClientRect(), start = origin.getBoundingClientRect(), end = badge.getBoundingClientRect()
  const x = start.left + start.width / 2 - box.left
  const y = Math.min(box.height - 20, Math.max(20, start.top + start.height / 2 - box.top))
  const tx = end.left + end.width / 2 - box.left
  const ty = end.top + end.height / 2 - box.top
  const dx = tx - x, dy = ty - y
  const animations = []
  const glyph = '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-linejoin="round"><path d="m12 2.5 2.95 6.1 6.73.98-4.87 4.75 1.14 6.7L12 17.86l-5.95 3.17 1.14-6.7L2.32 9.58l6.73-.98z"/></svg>'
  const particle = (className, content, px = x, py = y) => {
    const node = document.createElement('span')
    node.className = className
    node.innerHTML = content
    node.style.left = px + 'px'
    node.style.top = py + 'px'
    overlay.append(node)
    return node
  }
  const play = (el, frames, opts) => {
    const animation = el.animate(frames, { fill: 'both', ...opts })
    animations.push(animation)
    return animation
  }
  const main = particle('quiz-flight-star', glyph)
  const arcX = Math.max(22, Math.min(box.width - 22, x + dx * .42 - Math.sign(dx || 1) * 40)) - x
  const arcY = Math.min(-35, dy * .57)
  play(main, [
    { transform: 'translate(-50%,-50%) scale(.15) rotate(-28deg)', opacity: 0, offset: 0 },
    { transform: 'translate(-50%,-50%) scale(1.25) rotate(12deg)', opacity: 1, offset: .19 },
    { transform: `translate(calc(-50% + ${arcX}px),calc(-50% + ${arcY}px)) scale(.86) rotate(90deg)`, opacity: 1, offset: .55 },
    { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.42) rotate(170deg)`, opacity: 0, offset: 1 },
  ], { duration: 760, easing: 'cubic-bezier(.28,.65,.55,1)' })
  const plus = particle('quiz-score-float', '+1 ' + glyph, x, Math.max(35, y - 20))
  play(plus, [
    { transform: 'translate(-50%,-50%) scale(.7)', opacity: 0 },
    { transform: 'translate(-50%,calc(-50% - 22px)) scale(1.15)', opacity: 1, offset: .28 },
    { transform: 'translate(-50%,calc(-50% - 44px)) scale(.96)', opacity: 1, offset: .75 },
    { transform: 'translate(-50%,calc(-50% - 58px)) scale(.9)', opacity: 0 },
  ], { duration: 850, easing: 'ease-out' })
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2
    const r = 28 + (i % 3) * 12
    const px = Math.cos(angle) * r, py = Math.sin(angle) * r
    const spark = particle('quiz-score-spark ' + (i % 2 ? 'tiny' : ''), glyph)
    play(spark, [
      { transform: 'translate(-50%,-50%) scale(.2)', opacity: 0 },
      { transform: `translate(calc(-50% + ${px * .55}px),calc(-50% + ${py * .55}px)) scale(1.05)`, opacity: 1, offset: .25 },
      { transform: `translate(calc(-50% + ${px}px),calc(-50% + ${py}px)) scale(.1) rotate(${i * 43}deg)`, opacity: 0 },
    ], { duration: 530 + (i % 3) * 70, easing: 'ease-out' })
  }
  play(badge, [
    { transform: 'scale(1)', boxShadow: '0 0 0 0 #ffc44500' },
    { transform: 'scale(1.14)', boxShadow: '0 0 0 7px #ffc44540', offset: .35 },
    { transform: 'scale(.96)', boxShadow: '0 0 0 12px #ffc44500', offset: .67 },
    { transform: 'scale(1)', boxShadow: '0 0 0 12px #ffc44500' },
  ], { duration: 420, delay: 680, easing: 'ease-out' })
  const timeout = setTimeout(() => clearReward(), 1250)
  clearReward = () => {
    clearTimeout(timeout)
    animations.forEach((a) => a.cancel())
    overlay.remove()
    clearReward = () => {}
  }
}
window.addEventListener('pagehide', () => clearReward())
function toast(text) {
  $('#toast').textContent = text
  clearTimeout(timer)
  timer = setTimeout(() => ($('#toast').textContent = ''), 2300)
}
function hush() {
  if (!reading) return
  const { player, button } = reading
  reading = false
  player.onended = player.onerror = null
  player.pause()
  player.removeAttribute('src')
  player.load()
  duck?.(false)
  if (button.isConnected) {
    button.innerHTML = icon('headphones') + (button.dataset.listen || '听一听')
    icons()
  }
}
function speak(tracks, button, done) {
  quizFX.stop()
  if(!sound){
    button.innerHTML=icon('volume-x')+'声音已关闭'
    button.title='可在工具中开启声音'
    icons()
    return
  }
  const stop = reading && reading.button === button
  hush()
  if (stop) return
  const player = new Audio()
  const session = { player, button }
  reading = session
  duck?.(true)
  button.innerHTML = icon('pause') + '暂停听'
  icons()
  const fail = () => {
    if (reading !== session) return
    hush()
    toast('录音播放失败，请再试一次')
  }
  // Reuse one audio element so the question follows the story on mobile.
  function next() {
    if (reading !== session) return
    if (!tracks.length) { hush(); done?.(); return }
    const recording = document.getElementById('voice-' + tracks.shift())
    if (!recording) return fail()
    player.src = recording.dataset.src || ('data:audio/mpeg;base64,' + recording.textContent)
    player.play().catch(fail)
  }
  player.onended = next
  player.onerror = fail
  next()
}
window.addEventListener('pagehide',()=>{quizFX.stop();hush()})
function chime(notes) {
  if (!sound || !musicEnabled || audioCtx?.state!=='running') return
  notes.forEach((n, i) => {
    let o = audioCtx.createOscillator(),
      g = audioCtx.createGain(),
      a = audioCtx.currentTime + i * 0.16
    o.frequency.value = n
    g.gain.setValueAtTime(0, a)
    g.gain.linearRampToValueAtTime(0.053, a + 0.04)
    g.gain.exponentialRampToValueAtTime(0.0001, a + 1.35)
    g.connect(volume)
    o.connect(g)
    o.start(a)
    o.stop(a + 1.41)
  })
}
function updateSoundButtons(){
  const b=$('#sound'),m=$('#music')
  b.setAttribute('aria-label',sound?'关闭声音':'开启声音')
  b.setAttribute('aria-pressed',String(sound))
  b.innerHTML=icon(sound?'volume-2':'volume-x')
  m.setAttribute('aria-label',musicEnabled?'关闭背景音乐':'开启背景音乐')
  m.setAttribute('aria-pressed',String(musicEnabled))
  m.innerHTML=icon('music')
  try{localStorage.oceanSoundV1=sound?'on':'off';localStorage.oceanMusicPreferenceV2=musicEnabled?'on':'off'}catch{}
}
updateSoundButtons()
$('#sound').onclick=()=>{
  sound=!sound
  if(!sound){
    quizFX.stop()
    hush()
    if(musicGain)musicGain.gain.setTargetAtTime(0,audioCtx.currentTime,.025)
    audioCtx?.suspend().catch(()=>{})
  }else if(musicEnabled)ensureMusic()
  updateSoundButtons();icons()
}
$('#music').onclick=()=>{
  if(!sound){toast('请先开启声音');return}
  musicEnabled=!musicEnabled
  ensureMusic()
  updateSoundButtons();icons()
}
// If the user selected background music earlier, unlock it only after a
// genuine gesture. Quiz feedback remains independently available by default.
document.addEventListener('pointerdown',()=>{
  if(sound&&musicEnabled)ensureMusic()
},{once:true,capture:true})
const full = $('#full')
full.hidden = !document.fullscreenEnabled
full.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    toast('当前窗口不支持全屏')
  }
}
document.onfullscreenchange = () => {
  full.innerHTML = icon(document.fullscreenElement ? 'minimize' : 'maximize')
  full.setAttribute('aria-label', document.fullscreenElement ? '退出全屏' : '全屏')
  icons()
}
function show(title, html, type = '') {
  clearReward()
  quizFX.stop()
  setTools()
  if (current) { active.keys.clear(); active.pad.x = active.pad.y = 0 }
  hush()
  modal.className = type
  modal.innerHTML =
    '<div class="title"><h2 id="dialog-title">' +
    title +
    '</h2>' +
    (type === 'learn' ? rewardMarkup() : '') +
    '<button class="close" aria-label="关闭">' +
    icon('x') +
    '</button></div><div class="body">' +
    html +
    '</div>'
  modal.setAttribute('aria-labelledby', 'dialog-title')
  $('.close').onclick = () => modal.close()
  if (!modal.open) modal.showModal()
  icons()
}
// A child's palm or stray background tap should not dismiss a learning card.
modal.onclose = () => {
  if (!modal.open) { clearReward(); quizFX.stop(); hush() }
}
$('#help').onclick = () =>
  show('怎么玩？',
    '<div class="guideSteps"><div>'+sprite(0)+'<h3>点地球</h3><p>认识小动物</p></div><div>'+sprite(3)+'<h3>点动物</h3><p>听它讲故事</p></div><div>'+sprite(14)+'<h3>答一题</h3><p>收集金星星</p></div></div>'+
    '<details class="kid-detail"><summary>更多玩法</summary><p>拖动旋转，双指缩放。进入栖息地后可点动物或名片听故事；点自己游/走可以用摇杆移动、查看环境；再点找动物返回跟随。工具里还有缩放、暂停、全屏、声音和复位。太阳系可演示公转，地貌可点看海拔。键盘支持 WASD、方向键、E 上升、Q 下降。</p></details>', 'kid-sheet')
function browse(book, area = '') {
  const countries = [...new Set(sites.map((a) => a.country))].sort((a, b) =>
    a === '中国' ? -1 : b === '中国' ? 1 : a.localeCompare(b, 'zh-CN'),
  )
  const list = area ? sites.filter((a) => area === a.country) : book ? stops : sites
  const total = stops.filter((a) => cache[a.id] === 2).length
  const options = countries
    .map((c) => '<option ' + (c === area ? 'selected' : '') + '>' + c + '</option>')
    .join('')
  const select =
    '<select id="region" aria-label="按国家或地区筛选"><option value="">全球</option>' +
    options +
    '</select>'
  const summary = book
    ? '⭐ ' + total + ' / ' + stops.length + ' 颗星星'
    : '点小动物就出发'
  const rows = list
    .map((a) => {
      const name = a.name
      const note = book
        ? cache[a.id]
          ? a.place
          : '待探索'
        : a.place
      const badge = book && cache[a.id] ? icon(cache[a.id] === 2 ? 'star' : 'check') : ''
      const button =
        '<button data-id="' +
        a.id +
        '">' +
        sprite(a.id) +
        '<div><strong>' +
        name +
        '</strong><small>' +
        note +
        '</small></div>' +
        badge +
        '</button>'
      return book
        ? button
        : '<div>' +
            button +
            '<button data-find="' +
            a.id +
            '" aria-label="定位' +
            a.place +
            '">' +
            icon('map-pin') +
            '定位</button></div>'
    })
    .join('')
  show(
    book ? '动物图鉴' : '探索地点',
    '<div class="summary">' +
      select +
      '<span>' +
      summary +
      '</span></div><div class="' +
      (book ? 'collection' : 'places') +
      '">' +
      rows +
      '</div>',
    'wide',
  )
  $('#region').onchange = (e) => browse(book, e.target.value)
  modal.querySelectorAll('[data-id]').forEach((el, i) => (el.onclick = () => enter(list[i])))
  modal.querySelectorAll('[data-find]').forEach(
    (el, i) =>
      (el.onclick = () => {
        const s = list[i]
        modal.close()
        setRealm(s.land)
        world.locate(s)
        toast(s.place + ' · ' + s.name)
      }),
  )
}
$('#lens').onclick = () => browse(false, $('#lens').dataset.area)
$('#book').onclick = () => browse(true)
$('#compass').onclick = () => browse(false)
function learn() {
  const a = current
  let answered = false
  const answers = Math.random() < 0.5 ? [a.yes, a.no] : [a.no, a.yes]
  const voice = (answers[0] === a.yes ? 'quiz-' : 'flip-') + a.id
  show(a.name,
    '<div class="learn-path" aria-label="学习进度：故事、答题"><span class="pathStory on">① 听故事</span><span class="pathQuiz">② 答一题</span></div>'+
    '<section id="storyStep"><div class="fact">'+sprite(a.id)+'<div><small>'+a.type+'</small><h3>'+a.title+'</h3></div></div>'+
    '<button id="read" class="kid-listen" data-listen="听故事">'+icon('headphones')+'听故事</button>'+
    '<details class="kid-detail"><summary>故事文字 · 更多知识</summary><p>'+a.fact+'</p><p class="habitat">'+a.habitat+'</p></details>'+
    '<button id="startQuiz" class="kid-cta">'+icon('star')+' 去答题 '+icon('chevron-right')+'</button></section>'+
    '<section id="quizStep" hidden><div class="quiz-animal">'+sprite(a.id)+'<h3 class="question">'+a.question+'</h3></div>'+
    '<button id="readQuiz" class="kid-listen" data-listen="听题目">'+icon('headphones')+'听题目</button>'+
    '<div class="choices">'+answers.map((x,i)=>'<button data-choice="'+(i+1)+'" aria-label="选项 '+(i+1)+'：'+x+'">'+x+'</button>').join('')+'</div>'+
    '<div id="answer" role="status"></div><button id="reviewStory" class="kid-link">'+icon('chevron-left')+' 再听故事</button></section>',
    'learn')
  function goQuiz(auto = true) {
    hush()
    $('#storyStep').hidden = true
    $('#quizStep').hidden = false
    modal.querySelector('.pathStory').classList.remove('on')
    modal.querySelector('.pathQuiz').classList.add('on')
    modal.querySelector('.body').scrollTop = 0
    if (auto && !answered) speak([voice], $('#readQuiz'))
    if (!auto) $('#readQuiz').focus({preventScroll:true})
  }
  function goStory() {
    hush()
    $('#storyStep').hidden=false
    $('#quizStep').hidden=true
    modal.querySelector('.pathStory').classList.add('on')
    modal.querySelector('.pathQuiz').classList.remove('on')
    modal.querySelector('.body').scrollTop=0
    $('#read').focus({preventScroll:true})
  }
  $('#read').onclick = e => speak(['story-'+a.id], e.currentTarget, ()=>{ $('#storyStep')?.classList.add('heard') })
  $('#readQuiz').onclick = e => speak([voice], e.currentTarget)
  $('#startQuiz').onclick = () => goQuiz()
  $('#reviewStory').onclick = goStory
  modal.querySelectorAll('.choices button').forEach(b=>b.onclick=()=>{
    if(answered || b.disabled || !modal.open || !b.isConnected) return
    hush()
    if(b.textContent===a.yes){
      answered=true
      const newlyEarned=cache[a.id]!==2
      quizFX.play(true)
      b.className='right'
      cache[a.id]=2
      progress()
      modal.querySelectorAll('.choices button').forEach(x=>x.disabled=true)
      const earned=starTotal()
      $('#answer').innerHTML='<span class="quiz-feedback">'+
        (newlyEarned?'<b class="quiz-new-star">+1 '+icon('star')+'</b> ':'')+
        (earned===stops.length?'太棒啦！集齐 '+stops.length+' 颗星星':newlyEarned?'答对啦！':'答对啦！星星已收集')+
        '</span><button id="next" class="kid-cta">'+(earned===stops.length?'看图鉴':'下一站')+icon('chevron-right')+'</button>'
      $('#reviewStory').hidden=true
      $('#next').onclick=()=>{
        const next=stops.find(x=>!cache[x.id])||stops.find(x=>cache[x.id]!==2)
        if(next) enter(next)
        else {modal.close();$('#back').click();browse(true)}
      }
      icons()
      if(newlyEarned) rewardStar(b,earned)
    } else {
      quizFX.play(false)
      b.className='wrong'
      $('#answer').textContent='没关系，再试一次！'
    }
  })
}
function changeScene(next) {
  setTools()
  renderer.shadowMap.enabled = !!current?.land
  renderer.shadowMap.type = T.PCFSoftShadowMap
  active = next
  resize()
  pointers.clear()
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('#view').animate([{ opacity: 0.16 }, { opacity: 1 }], { duration: 350 })
}
function enter(a, walking=false) {
  const switching = current===a
  if (modal.open) modal.close()
  if (current) active.dispose()
  current = a
  cache[a.id] ||= 1
  progress()
  if (!switching) chime([784, 659, 523, 392])
  $('#extraTools').innerHTML = ''
  under.innerHTML =
    '<div class="where">' +
    icon('map-pin') +
    a.sea +
    ' · ' +
    a.place +
    '</div><button id="learn" class="glass">' +
    sprite(a.id) +
    '<div>' +
    a.name +
    '<small>听故事 · 得星星</small></div>' +
    icon('chevron-right') +
    '</button><div class="modes"><button class="round glass" id="pause" aria-label="暂停">' +
    icon('pause') +
    '</button><button class="glass" id="mode"></button></div><div id="pad" class="glass" hidden aria-label="游动摇杆"><span></span></div>'
  document.body.classList.add('diving')
  changeScene(dive(a, walking))
  if (a.id===22||a.id===29){
    const action = document.createElement('button')
    action.id = 'activity'
    action.className = 'glass'
    action.innerHTML = icon(walking?'trees':'footprints')+(walking?(a.id===22?'坐着吃竹':'树上休息'):'林间行走')
    action.onclick = () => enter(a,!walking)
    $('#extraTools').append(action)
  }
  $('#extraTools').append($('#pause'))
  const discover = document.createElement('button')
  discover.id = 'discover'
  discover.className = 'glass'
  discover.innerHTML = icon('compass') + '看看周围'
  discover.onclick = () => {
    show('周围有什么？', '<div class="discoverList">'+active.landmarks.map((label,i)=>'<button data-spot="'+i+'">'+icon('compass')+habitats[label.name][0]+'</button>').join('')+'</div>', 'kid-sheet')
    modal.querySelectorAll('[data-spot]').forEach(b=>b.onclick=()=>openHabitat(active.landmarks[+b.dataset.spot]))
    icons()
  }
  $('#extraTools').append(discover)
  syncMode()
  $('#mode').onclick = () => {
    active.toggle()
    syncMode()
    toast(active.free ? '拖动摇杆，去探索！' : '动物回来啦！')
  }
  $('#pause').onclick = (e) => {
    const b = e.currentTarget,
      paused = active.pause()
    b.innerHTML = icon(paused ? 'play' : 'pause')
    b.setAttribute('aria-label', paused ? '继续' : '暂停')
    icons()
  }
  $('#learn').onclick = learn
  $('#learn').classList.add('kid-primary')
  $('#mode').classList.add('kid-secondary')
  $('#pad').setAttribute('role','group')
  const stick = $('#pad')
  function move(e) {
    if (!stick.hasPointerCapture(e.pointerId)) return
    let r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      k = Math.max(Math.hypot(x, y), 33)
    active.pad.x = x / k
    active.pad.y = y / k
    stick.firstChild.style.transform = 'translate(' + (x / k) * 33 + 'px,' + (y / k) * 33 + 'px)'
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    move(e)
  }
  stick.onpointermove = move
  stick.onlostpointercapture = () => {
    if (current) active.pad.x = active.pad.y = 0
    stick.firstChild.style.transform = ''
  }
}
$('#view').addEventListener('click', (e) => {
  if (active === relief && performance.now() - dragEnd > 200) {
    const value = relief.sample(e.clientX, e.clientY)
    if (value !== undefined) $('#geo b').textContent = value ? '海拔约 ' + value + ' 米' : '接近海平面'
  }
  if (active === system && performance.now() - dragEnd > 200) {
    let id = system.hit(e.clientX, e.clientY)
    if (id >= 0) openPlanet(id)
  }
  if (current && performance.now() - dragEnd > 200 && active.hit(e.clientX, e.clientY, 18)) learn()
})
function openHabitat(label) {
  const [title, story] = habitats[label.name]
  show(title, '<div class="habitatHero">'+icon('compass')+'</div><button class="kid-listen" id="read">'+icon('headphones')+' 听一听</button><details class="kid-detail"><summary>看知识文字</summary><p>'+story+'</p></details>', 'kid-sheet')
  $('#read').onclick=()=>speak(['place-'+label.name],$('#read'))
}
function syncMode() {
  for (const label of active.landmarks) {
    if (!label.el) {
      let b = (label.el = document.createElement('button'))
      const [title, story] = habitats[label.name]
      b.className = 'spot glass'
      b.innerHTML = icon('plus') + title
      b.onclick = () => openHabitat(label)
      under.append(b)
    }
    label.el.hidden = true
  }
  $('#mode').innerHTML =
    icon(active.free ? 'scan' : current.land ? 'footprints' : 'waves') +
    (active.free ? '找动物' : current.land ? '自己走' : '自己游')
  $('#mode').setAttribute('aria-pressed', String(active.free))
  document.body.classList.toggle('freewalk', active.free)
  $('#pad').hidden = !active.free
  icons()
}
function togglePins(visible) {
  $('#pins').hidden = !visible
  $('#animals').setAttribute('aria-pressed', String(visible))
  $('#animals').title = visible ? '隐藏动物路标' : '显示动物路标'
}
$('#animals').onclick = () => togglePins($('#pins').hidden)
$('#reset').onclick = () => {
  if (active === world) togglePins(true)
  active.reset()
  if (current) syncMode()
}
$('#back').onclick = () => {
  if (!current) return
  active.dispose()
  if (!!current.land !== landMode) setRealm(!!current.land)
  current = null
  under.innerHTML = ''
  $('#extraTools').innerHTML = ''
  document.body.classList.remove('diving','freewalk')
  changeScene(world)
  chime([392, 523, 659])
  toast('')
}
addEventListener('keydown', (e) => {
  if (!active || sceneLoading || modal.open || e.altKey) return
  if (e.ctrlKey || e.metaKey) {
    if (!['=', '+', '-', '0'].includes(e.key)) return
    e.preventDefault()
    if (e.key === '0') {
      $('#reset').click()
      return
    }
  }
  const k = e.key.toLowerCase()
  if(k === 'escape' && !toolbox.hidden){setTools();return}
  if (current) {
    if (k === 'escape') $('#back').click()
    else active.keys.add({ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[k] || k)
  } else if (k.startsWith('arrow'))
    active.drag(
      (k === 'arrowleft' ? 1 : k === 'arrowright' ? -1 : 0) * 40,
      (k === 'arrowup' ? 1 : k === 'arrowdown' ? -1 : 0) * 40,
      0.08,
    )
  if (!current && k === 'escape') up()
  if (k === '+' || k === '=') active.zoom(1.2)
  if (k === '-') active.zoom(0.83)
})
addEventListener('keyup', (e) => {
  if (current) {
    const k = e.key.toLowerCase()
    active.keys.delete({ arrowup: 'w', arrowdown: 's', arrowleft: 'a', arrowright: 'd' }[k] || k)
  }
})
addEventListener('blur', () => {
  pointers.clear()
  gesturing = false
  if (current) active.keys.clear()
})

const lesson = $('#lesson'),
  orbit = $('#orbit')
function leaveRelief() {
  document.body.classList.remove('terrain')
  $('#geo').hidden = true
}
function setRealm(land) {
  if (active === relief) {
    leaveRelief()
    changeScene(world)
  }
  landMode = land
  document.body.classList.toggle('land', land)
  togglePins(true)
  world.filter(land)
}
$('#ocean').onclick = () => setRealm(false)
$('#land').onclick = () => setRealm(true)
function toSpace(mode = 'atlas', id = -1) {
  hush()
  if (modal.open) modal.close()
  document.body.classList.add('space')
  document.body.classList.toggle('reading', mode === 'focus')
  document.body.classList.toggle('orbiting', mode === 'motion')
  lesson.hidden = mode !== 'focus'
  $('#speed').hidden = mode !== 'motion'
  orbit.innerHTML = mode === 'motion' ? icon('pause') + '暂停公转' : icon('play') + '看看公转'
  $('#caption').textContent =
    mode === 'motion' ? '点星球听故事 · 公转周期按比例加速 · 间距为示意' : '按太阳距离排列 · 拖动旋转 · 大小与间距为示意'
  system.select(mode, id)
  syncOrbitQuick()
  changeScene(system)
  icons()
}
function up() {
  if (!active || sceneLoading) return
  if (active === relief) {
    leaveRelief()
    toSpace()
    return
  }
  if (active !== system || system.mode !== 'atlas') toSpace()
}
$('#up').onclick = up
let rate = 1
orbit.onclick = () => {
  if (system.mode === 'atlas') toSpace('motion')
  else {
    let paused = system.pause()
    orbit.innerHTML = paused ? icon('play') + '继续公转' : icon('pause') + '暂停公转'
    syncOrbitQuick()
  }
}
$('#orbitQuick').onclick=()=>{orbit.click();syncOrbitQuick()}
function syncOrbitQuick(){
  $('#orbitQuick').innerHTML=orbit.innerHTML
  icons()
}
$('#speed').onclick = () => {
  rate = rate === 10 ? 0.25 : rate === 0.25 ? 1 : rate === 1 ? 3 : 10
  system.setSpeed(rate)
  $('#speed').textContent = rate + '×'
}
async function openPlanet(id) {
  if (!active || sceneLoading) return false
  if (id !== 3) return focusPlanet(id)
  if (modal.open) modal.close()
  hush()
  if (!world) {
    sceneLoading = true
    showLoading('正在加载地球乐园…')
    try { world = await globe(buttons) }
    catch (err) { console.error(err); toast('地球加载失败，请检查网络后再试'); return false }
    finally { sceneLoading = false; hideLoading() }
  }
  document.body.classList.remove('space', 'reading', 'orbiting')
  lesson.hidden = true
  setRealm(true)
  world.reset()
  changeScene(world)
  chime([659, 784, 988])
  return true
}
const tour=[0,1,2,3,9,4,5,6,7,8]
function focusPlanet(i) {
 const index=tour.indexOf(i)
  toSpace('focus', i)
  const a = planets[i]
  lesson.innerHTML =
    '<small>' + a.kind + '</small><h1>' +
    a.name +
    '</h1><h3>' +
    a.title +
    '</h3><details class="planet-details"><summary>看看星球知识</summary><p>' + a.story + '</p><b>' +
    (i===9?'绕地球一圈约 27.3 个地球日':i
      ? '公转一圈约 ' +
        (i < 5 ? Math.round(a.days) + ' 个地球日' : (a.days / 365.26).toFixed(1) + ' 个地球年')
      : '太阳系中唯一的恒星') +
    '</b></details><div><button id="prevP" aria-label="上一颗">' +
    icon('chevron-left') +
    '</button><button id="listen">' +
    icon('headphones') +
    '听一听</button><button id="nextP" aria-label="下一颗">' +
    icon('chevron-right') +
    '</button></div>' +
    (i === 3 ? '<button id="visit">进入地球乐园 ›</button>' : '')
  $('#prevP').onclick = () => focusPlanet(tour[(index+tour.length-1)%tour.length])
  $('#nextP').onclick = () => focusPlanet(tour[(index+1)%tour.length])
  $('#listen').onclick = (e) => speak(['space-' + i], e.currentTarget)
  if (i === 3) $('#visit').onclick = () => openPlanet(3)
  icons()
}
$('#guide').onclick = () => {
  show(
    '星球图鉴',
    '<div class="summary">太阳、八大行星和地球的卫星月球</div><div class="planetGrid">' +
      tour.map(i=>planets[i])
        .map(
          (p) =>
            '<button data-star="' +
            p.id +
            '"><strong>' +
            p.name +
            '</strong><small>' +
            p.kind +
            '</small></button>',
        )
        .join('') +
      '</div>',
  )
  modal.querySelectorAll('[data-star]').forEach((b) => (b.onclick = () => focusPlanet(+b.dataset.star)))
}

$('#terrain').onclick = async () => {
  if (!world || sceneLoading) return
  if (!relief) {
    sceneLoading = true
    showLoading('正在加载地貌数据…')
    try { relief = await terrain() }
    catch (err) { console.error(err); toast('地貌加载失败，请检查网络后再试'); return }
    finally { sceneLoading = false; hideLoading() }
  }
  document.body.classList.add('terrain')
  const geo = $('#geo')
  geo.hidden = false
  geo.innerHTML =
    '<div id="regionTabs" class="glass">' +
    regions.map(([kind], i) => '<button data-area="' + i + '">' + kind + '</button>').join('') +
    '</div><div class="geoText glass"><b></b><h3></h3><p></p><small>NASA 高程数据 · 低处绿色，高处棕白 · 垂直起伏已放大</small></div>'
  geo.querySelectorAll('[data-area]').forEach(
    (el, i) =>
      (el.onclick = () => {
        geo.querySelectorAll('button').forEach((b) => b.classList.toggle('selected', el === b))
        $('#geo b').textContent = '点地形查看海拔'
        $('#geo h3').textContent = regions[i][1]
        $('#geo p').textContent = regions[i][5]
        relief.build(i)
        relief.reset()
      }),
  )
  geo.querySelector('button').click()
  changeScene(relief)
}
