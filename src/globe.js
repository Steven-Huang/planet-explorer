import * as T from 'three'
import { V, add, group, mesh, ball, batch, rad, pi, tau, clamp, rand, canvas, sun } from './util'
import { earthSurface } from './earth-surface'
const pos = (lon, lat, r = 1) =>
  V(
    Math.sin(lon * rad) * Math.cos(lat * rad),
    Math.sin(lat * rad),
    Math.cos(lon * rad) * Math.cos(lat * rad),
  ).multiplyScalar(r)
function frame(lon, lat, r) {
  let o = new T.Group()
  o.position.copy(pos(lon, lat, r))
  o.rotation.order = 'YXZ'
  o.rotation.set((90 - lat) * rad, lon * rad, 0)
  return o
}
function sky(w, h, r) {
  const el = document.querySelector('#sky'),
    d = Math.min(devicePixelRatio, 2),
    g = el.getContext('2d')
  el.width = w * d
  el.height = h * d
  g.scale(d, d)
  const glow = (x, y, size, colors) => {
    let grad = g.createRadialGradient(x, y, 0, x, y, size)
    colors.forEach(([s, c]) => grad.addColorStop(s, c))
    g.fillStyle = grad
    g.fillRect(x - size, y - size, 2 * size, 2 * size)
  }
  g.fillStyle = '#030c2e'
  g.fillRect(0, 0, w, h)
  glow(w * 0.48, h * 0.47, Math.max(w * 0.74, h * 0.84), [
    [0, '#0266aa'],
    [0.52, '#092963'],
    [1, '#040b2c'],
  ])
  glow(w * 0.12, h * 0.82, w * 0.45, [
    [0, '#214bba50'],
    [1, '#1136a500'],
  ])
  glow(w * 0.95, h * 0.12, w * 0.38, [
    [0, '#3c2dad4e'],
    [1, '#15218f00'],
  ])
  const fog = canvas(480, 300),
    pix = fog.createImageData(480, 300)
  for (let y = 0; y < 300; y++)
    for (let x = 0; x < 480; x++) {
      let v = 0
      for (let k = 1; k <= 32; k *= 2)
        v +=
          (Math.sin(x * k * 0.054 + y * k * 0.024 + Math.sin(y * k * 0.08)) +
            Math.sin(y * k * 0.06 - x * k * 0.03 + Math.sin(x * k * 0.04))) /
          k ** 0.63
      let i = 4 * (x + 480 * y),
        j = y - 252 + x * 0.42 + v * 20
      pix.data.set([42, 124, 245, 68 * Math.exp((-j * j) / 1800) * (0.7 + v * 0.14 + rand() * 0.27)], i)
    }
  fog.putImageData(pix, 0, 0)
  g.drawImage(fog.canvas, 0, 0, w, h)
  for (let i = 0; i < (w * h) / 780; i++) {
    let x = rand() * w,
      y = rand() * h,
      s = 0.28 + rand() ** 5 * 1.36
    if (s > 1.24)
      glow(x, y, s * 6, [
        [0, '#68dfff8c'],
        [1, '#45b4ff00'],
      ])
    g.fillStyle = 'rgba(221,247,255,' + (0.23 + rand() * 0.75) + ')'
    g.beginPath()
    g.arc(x, y, s, 0, tau)
    g.fill()
    if (rand() < 0.022) {
      g.fillStyle = '#cbf9ff'
      g.beginPath()
      for (let k = 0; k < 8; k++) {
        let a = (k * pi) / 4,
          f = k % 2 ? 1 : 3 + s * 3
        g.lineTo(x + Math.cos(a) * f * 0.78, y + Math.sin(a) * f)
      }
      g.fill()
    }
  }
  for (const [u, v, l] of [
    [0.09, 0.35, 0.09],
    [0.79, 0.77, 0.08],
    [0.72, 0.12, 0.047],
    [0.27, 0.74, 0.045],
  ]) {
    g.save()
    g.translate(w * u, h * v)
    g.rotate(-0.5)
    const len = w * l,
      grad = g.createLinearGradient(0, 0, len, 0)
    grad.addColorStop(0, '#baf8ff')
    grad.addColorStop(0.2, '#58cfff79')
    grad.addColorStop(1, '#389dff00')
    g.fillStyle = grad
    g.beginPath()
    g.moveTo(0, -1.3)
    g.lineTo(len, 0)
    g.lineTo(0, 1.3)
    g.fill()
    g.restore()
    glow(w * u, h * v, 8, [
      [0, '#94eaffbf'],
      [1, '#88ffff00'],
    ])
  }
  for (const [a, b, t, dash] of [
    [1.67, 0.45, -0.32, [5, 9]],
    [1.74, 0.49, -0.32, []],
  ]) {
    g.strokeStyle = dash.length ? '#91daff6b' : '#8adaff28'
    g.lineWidth = 1.15
    g.setLineDash(dash)
    g.beginPath()
    g.ellipse(w / 2, h * 0.51, r * a, r * b, t, 0, tau)
    g.stroke()
  }
}
export async function globe(buttons) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 104),
    pivot = group(scene),
    world = group(pivot),
    props = group(world)
  cam.position.z = 50
  const surface = await earthSurface(world, pos)
  const height = surface.coast
  const ctx = canvas(1536, 768)
  ctx.drawImage(height.image, 0, 0)
  const data = ctx.getImageData(0, 0, 1536, 768).data
  const level = (lon, lat) =>
    data[
      4 *
        (clamp(Math.round(((90 - lat) / 180) * 767), 0, 767) * 1536 +
          clamp(Math.round(((lon + 180) / 360) * 1535), 0, 1535))
    ] / 255
  add(scene, new T.HemisphereLight(0xeefaff, 0x91bcff, 1.88))
  sun(scene, 2.12, -3, 5, 4)
  add(scene, new T.DirectionalLight(0x77efff, 2.5), 4, 2, -2)
  const trees = [],
    trunks = [],
    waves = [],
    lobes = [],
    ice = []
  function piece(arr, parent, col, x, y, z, w, h, d = w) {
    let o = group(parent, x, y, z)
    o.scale.set(w, h, d)
    arr.push([o, col])
    return o
  }
  for (let i = 0; i < 1650; i++) {
    let lon = rand() * 360 - 180,
      lat = rand() * 140 - 65,
      alt = level(lon, lat)
    if (
      alt > 0.105 &&
      alt < 0.36 &&
      lat < 64 &&
      !(lon > -17 && lon < 60 && lat > 12 && lat < 34) &&
      !(lon > 115 && lon < 151 && lat < -17 && lat > -34) &&
      !(lon < -22 && lon > -60 && lat > 58)
    ) {
      for (let j = 0; j < 4; j++) {
        const a = lon + rand() * 4 - 2,
          b = lat + rand() * 3 - 1.5,
          l = level(a, b)
        if (l < 0.1 || l > 0.35) continue
        const tr = frame(a, b, 1.003 + Math.max(0, l - 0.11) * 0.076),
          s = 0.005 + rand() * 0.007
        piece(trunks, tr, 0x80513d, 0, s * 0.45, 0, s * 0.17, s)
        if (lat > 35 || lat < -33) {
          piece(trees, tr, rand() < 0.5 ? 0x008257 : 0x18a553, 0, s * 1.42, 0, s * 0.78, s * 2.1)
          piece(trees, tr, 0x43c957, 0, s * 2.1, 0, s * 0.56, s * 1.65)
        } else piece(lobes, tr, rand() < 0.5 ? 0x37bf39 : 0x069444, 0, s * 1.26, 0, s * 0.89, s * 1.23)
      }
    } else if (!alt && Math.abs(lat) < 72) {
      const site = frame(lon, lat, 1.001)
      piece(
        waves,
        site,
        rand() < 0.6 ? 0x81efff : 0xffffff,
        0,
        0,
        0,
        rand() * 0.014 + 0.003,
        0.001,
        0.0018,
      )
      if (rand() < 0.2) piece(waves, site, 0xc9ffff, 0.009, 0, 0.006, 0.009, 0.001, 0.0014)
    } else if (Math.abs(lat) > 63 && alt < 0.26) {
      piece(ice, frame(lon, lat, 1), 0xd6ffff, 0, 0.003, 0, 0.02 + rand() * 0.04, 0.013, 0.025)
    }
  }
  batch(props, new T.ConeGeometry(1, 1, 8), trees)
  batch(props, new T.CylinderGeometry(1, 1, 1, 5), trunks)
  batch(props, new T.IcosahedronGeometry(1, 1), lobes)

  batch(props, new T.CylinderGeometry(0.8, 1, 1, 6), ice)
  batch(
    props,
    new T.SphereGeometry(1, 8, 6),
    waves,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.65 }),
  )
  const sat = group(scene)
  mesh(sat, new T.CylinderGeometry(0.069, 0.069, 0.177, 24), 0xffb427).rotation.z = pi / 2
  for (let sign of [-1, 1]) {
    mesh(sat, new T.BoxGeometry(0.19, 0.118, 0.013), 0x7bbaff, sign * 0.196)
    for (let i = 0; i < 3; i++)
      for (let j of [-1, 1])
        mesh(
          sat,
          new T.BoxGeometry(0.053, 0.047, 0.015),
          0x294ab0,
          sign * (0.137 + i * 0.059),
          j * 0.028,
          0,
        )
    mesh(sat, new T.CylinderGeometry(0.076, 0.076, 0.032, 24), 0xe3eeff, sign * 0.077).rotation.z =
      pi / 2
  }
  ball(sat, 0xe6f7ff, 0, 0.083, 0, 0.087, 0.041, 0.087)
  ball(sat, 0xff7549, 0, 0.157, 0, 0.019)
  mesh(sat, new T.CylinderGeometry(0.005, 0.006, 0.07), 0x565679, 0, 0.13)
  sat.rotation.set(0.54, 0.31, -0.47)
  const planet = group(scene)
  ball(planet, 0xff9249, 0, 0, 0, 0.104)
  for (let r of [0.159, 0.185])
    mesh(planet, new T.TorusGeometry(r, r < 0.17 ? 0.013 : 0.005, 10, 60), 0xffce73).rotation.x = 1.23
  planet.rotation.z = 0.39
  const homeLon = 104,
    homeLat = 35
  let selected = null,
    land = true,
    lon = homeLon,
    lat = homeLat,
    zoom = 1,
    target = 1,
    vx = 0,
    vy = 0,
    w,
    h,
    r,
    flight,
    tilt = 0,
    flat = false,
    anchor
  const pins = buttons.map(([el, stop]) => ({
    el,
    stop,
    p: pos(stop.lon, stop.lat),
    height: surface.value(stop.lon, stop.lat),
    v: V(),
  }))
  const stopsInArea = (label) =>
    new Set(pins.filter(({ stop }) => !label || stop.country === label).map(({ stop }) => stop.id)).size
  const indicator = document.querySelector('#scale')
  const lens = document.querySelector('#lens')
  const tiltBtn = document.querySelector('#tilt')
  function resize() {
    if (w === innerWidth && h === innerHeight) return
    w = innerWidth
    h = innerHeight
    r = Math.min(w * 0.424, h * 0.389)
    sky(w, h, r)
    cam.left = -w / (2 * r)
    cam.right = -cam.left
    cam.top = h / (2 * r)
    cam.bottom = -cam.top
    cam.updateProjectionMatrix()
  }
  function fly(x, y, z) {
    anchor = null
    flight = { x, y }
    target = z
    vx = vy = 0
  }
  // Inverse projection onto the unit sphere. Keep the touched location under
  // the cursor during a zoom, including when the camera begins to tilt.
  function local(x, y, z, angle) {
    const dx = (x - w * 0.5) / (z * r),
      dy = (h * 0.51 - y) / (z * r) + Math.sin(angle)
    const dz = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy))
    if (dz < 0.16) return null
    return V(dx, dy, dz).applyAxisAngle(V(1, 0, 0), angle)
  }
  function focus(x, y) {
    const v = local(x, y, zoom, tilt)
    if (!v) return null
    v.applyQuaternion(world.quaternion.clone().invert())
    return { x, y, lat: Math.asin(clamp(v.y, -1, 1)), lon: Math.atan2(v.x, v.z) }
  }
  const offsets = [
    [0, 0],
    [74, 0],
    [-74, 0],
    [0, 94],
    [0, -81],
    [83, 78],
    [-83, 78],
    [80, -68],
    [-80, -68],
    [133, 10],
    [-133, 10],
  ]
  function update(t, dt) {
    const ease = 1 - Math.exp(-dt * 7.6)
    if (flight) {
      let dx = ((flight.x - lon + 540) % 360) - 180,
        dy = flight.y - lat
      lon += dx * ease
      lat += dy * ease
      if (Math.abs(dx) + Math.abs(dy) < 0.005) {
        lon = flight.x
        lat = flight.y
        flight = null
      }
    } else {
      lon += vx * dt
      lat += vy * dt
      vx *= Math.exp(-7 * dt)
      vy *= Math.exp(-7 * dt)
    }
    zoom *= Math.exp(Math.log(target / zoom) * (1 - Math.exp(-dt * 13)))
    if (Math.abs(target - zoom) < 0.0001) zoom = target
    const toTilt = flat ? 0 : 0.785 * T.MathUtils.smoothstep(zoom, 1.7, 6.6)
    tilt += (toTilt - tilt) * (1 - Math.exp(-dt * 11))
    if (anchor) {
      const q = local(anchor.x, anchor.y, zoom, tilt)
      if (q) {
        const a =
          Math.asin(clamp(Math.sin(anchor.lat) / Math.sqrt(1 - q.x * q.x), -1, 1)) - Math.atan2(q.y, q.z)
        const b = anchor.lon - Math.atan2(q.x, q.z * Math.cos(a) - q.y * Math.sin(a))
        if (Math.abs(a) < 1.49) {
          lat = a / rad
          lon = b / rad
        }
      }
      if (!q || (target === zoom && Math.abs(toTilt - tilt) < 0.001)) anchor = null
    }
    lat = clamp(lat, -87, 87)
    lon = ((lon + 540) % 360) - 180
    world.scale.setScalar(zoom)
    world.rotation.set(lat * rad, -lon * rad, 0)
    world.position.z = -zoom
    pivot.position.y = (-h * 0.01) / r
    pivot.rotation.x = -tilt
    const gain = surface.update(t, zoom, r, w, h, tilt, Math.abs(target/zoom-1)>.035||Math.abs(vx)+Math.abs(vy)>2)
    props.visible = zoom < 2.45
    sat.position.set((-w * 0.325) / r, (0.176 * h) / r + 0.038 * Math.sin(t * 0.65), 0.4)
    sat.rotation.z = -0.48 + 0.08 * Math.sin(t * 0.55)
    planet.position.set((w * 0.333) / r, (-h * 0.195) / r + 0.024 * Math.cos(t * 0.4), 0.15)
    sat.visible = planet.visible = w > h * 1.12 && zoom < 1.26
    const text = zoom.toFixed(1) + '×'
    if (indicator.textContent !== text) indicator.textContent = text
    tiltBtn.hidden = zoom < 2
    const displayed = new Set(),
      taken = [],
      ca = Math.cos(tilt),
      sa = Math.sin(tilt)
    const scale =
      clamp(r / 335, 0.65, 1.14) *
      (0.73 + 0.27 * T.MathUtils.smoothstep(zoom, 0.58, 1)) *
      (1 - 0.21 * T.MathUtils.smoothstep(zoom, 1.3, 4))
    let candidates = []
    for (const pin of pins) {
      let { v, p, stop, el } = pin
      if (land !== stop.land || zoom + 0.001 < (stop.minZoom || 0)) {
        if (!el.hidden) el.hidden = true
        continue
      }
      v.copy(p).applyQuaternion(world.quaternion)
      const altitude = pin.height * gain + 0.003
      const front = v.z * ca - v.y * sa
      const x = w * 0.5 + v.x * (1 + altitude) * r * zoom,
        y = h * 0.51 - (v.y * ca * (1 + altitude) + (v.z * (1 + altitude) - 1) * sa) * r * zoom
      if (front < 0.12 || x < 6 || x > w - 6 || y < 15 || y > h - 18) {
        if (!el.hidden) el.hidden = true
        continue
      }
      pin.x = x
      pin.y = y
      pin.priority =
        v.z +
        (stop === selected ? 0.25 : 0) +
        (stop.id === 22 && zoom < 2 ? 0.13 : 0) +
        (pin.shown ? 0.008 : 0)
      candidates.push(pin)
    }
    const nearby = candidates.slice().sort((a, b) => b.v.z - a.v.z)[0]?.stop
    let label = nearby?.country || ''
    if (lens.dataset.area !== label) {
      lens.dataset.area = label
      lens.querySelector('span').textContent = (label || '全球') + ' · ' + stopsInArea(label) + ' 种动物'
    }
    // Prefer the local observation when two ranges for a species overlap.
    for (const pin of candidates) if (label === pin.stop.country) pin.priority += 0.038
    for (const pin of candidates.sort((a, b) => b.priority - a.priority)) {
      const { x, y, el, stop } = pin
      if (displayed.has(stop.id)) {
        if (!el.hidden) el.hidden = true
        continue
      }
      let picked = false
      for (const [ox, oy] of zoom > 1.8 ? offsets : [offsets[0]]) {
        const left = x + ox * scale,
          top = y + oy * scale
        const half = Math.max(49, stop.name.length * 8.5 + 23) * scale
        if (left < half || left > w - half || top < 125 * scale + 5 || top > h - 15) continue
        if (top < 125 * scale + (w < 720 ? 105 : 85) && Math.abs(left - w / 2) < 180) continue
        if (top > h - 135 && left < Math.min(w * 0.43, 220)) continue
        if (top > h - 363 && left + half > w - Math.min(108, 0.045 * w + 56)) continue
        if (top < 120 * scale + Math.min(94, h * 0.155) && (left < 150 || left > w - 220)) continue
        if (w < 740 && h > 520 && top > h * 0.85 - 64 && Math.abs(left - w / 2) < 130) continue
        if (top > h - 85 && Math.abs(left - w / 2) < 176) continue
        if (taken.some(([a, b, c]) => Math.abs(left - a) < half + c && Math.abs(top - b) < 116 * scale))
          continue
        if (ox || oy) {
          if (taken.some(([a, b, c]) => Math.abs(x - a) < c && y > b - 105 * scale && y < b)) continue
        }
        picked = true
        displayed.add(stop.id)
        taken.push([left, top, half])
        if (pin.ox !== ox || pin.oy !== oy) {
          pin.ox = ox
          pin.oy = oy
          el.firstElementChild.style.translate = ox + 'px ' + oy + 'px'
          const line = el.lastElementChild
          line.style.width = Math.hypot(ox, oy - 14) + 'px'
          line.style.transform = 'rotate(' + Math.atan2(oy - 14, ox) + 'rad)'
        }
        el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + scale + ')'
        break
      }
      pin.shown = picked
      if (el.hidden === picked) el.hidden = !picked
    }
  }
  return {
    scene,
    cam,
    resize,
    update,
    filter(v) {
      land = v
    },
    locate(s) {
      selected = s
      fly(s.lon, s.lat, 7)
    },
    tilt() {
      flat = !flat
      anchor = null
      tiltBtn.setAttribute('aria-pressed', String(flat))
      tiltBtn.title = flat ? '切换斜视' : '切换俯视'
    },
    drag(dx, dy, dt) {
      selected = flight = anchor = null
      let k = 57.3 / (r * zoom),
        a = (-dx * k) / Math.max(0.24, Math.cos(lat * rad)),
        b = (dy * k) / Math.cos(tilt)
      lon += a
      lat += b
      vx = clamp(a / dt, -130 / zoom, 130 / zoom)
      vy = clamp(b / dt, -100 / zoom, 100 / zoom)
    },
    stop() {
      flight = anchor = null
      vx = vy = 0
    },
    zoom(f, x, y) {
      flight = null
      vx = vy = 0
      anchor = Number.isFinite(x) && Number.isFinite(y) ? focus(x, y) : null
      target = clamp(target * clamp(f, 0.52, 1.94), 0.58, 18)
    },
    reset() {
      flat = false
      selected = null
      tiltBtn.title = '切换俯视'
      tiltBtn.setAttribute('aria-pressed', 'false')
      fly(homeLon, homeLat, 1)
    },
  }
}
