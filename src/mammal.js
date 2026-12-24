import { grazerProfile } from './grazer-profiles'
import * as T from 'three'
import { bodyColor, portrait } from './field-marks'
import { coat as fibers, bell, noise } from './dromedary-coat'
import { sculpt } from './sculpt'
import { mesh, canvas, rand, clamp } from './util'

const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
function fleece(geometry, paint, bare) {
  const p = geometry.attributes.position,
    uv = [],
    rgb = []
  const g = canvas(512)
  g.fillStyle = '#eeeeee'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 44000; i++) {
    let x = rand() * 512,
      y = rand() * 512
    g.strokeStyle = rand() > 0.42 ? '#ffeedd83' : '#44261041'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + (bare ? rand() * 14 : rand() * 3), y + (bare ? Math.cos(13 * x) * 1.5 : rand() * 6 + 2))
    g.stroke()
  }
  const map = new T.CanvasTexture(g.canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const c = paint(x, y, Math.abs(z))
    const grain = 0.84 + rand() * 0.21 + 0.059 * Math.sin(32 * x + 12 * z + 4 * Math.sin(y * 9))
    rgb.push(c.r * grain, c.g * grain, c.b * grain)
    uv.push(x * 1.39 + z * 0.72, y * 1.32 - 0.29 * x + z * 0.51)
  }
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  return new T.MeshStandardMaterial({
    vertexColors: true,
    map,
    bumpMap: map,
    bumpScale: bare ? 0.006 : 0.002,
    roughness: 0.96,
  })
}

export function mammal(
  body,
  {
    height: H,
    thick: D,
    neckH,
    neckL,
    base,
    species: s,
    id,
    hoof,
    cat,
    bear,
    elephant,
    bovine,
    fox,
    h,
    snout,
    tail,
    short,
  },
) {
  const giraffe = id === 24,
    panda = s === 22
  const t = elephant
    ? 0.193
    : s === 57
      ? 0.167
      : bovine
        ? 0.128
        : bear
          ? 0.139
          : s === 58
            ? 0.077
            : s === 55
              ? 0.114
              : [33, 39, 59].includes(s)
                ? 0.062
                : hoof
                  ? 0.083
                  : s === 37
                    ? 0.117
                    : 0.098
  const hip = D * (elephant ? 0.61 : cat ? 0.578 : 0.535)
  const top = neckH + 0.086,
    hx = -0.72 - neckL
  const end = h * 0.56 + snout * 1.02
  const {
    mass: m,
    loft,
    surface,
  } = sculpt(
    [Math.min(-1.93, hx - end - 0.17), -H - 0.13, -0.78],
    [1.44, Math.max(top + 0.61, 1.05), 0.78],
    cat || elephant ? 0.021 : 0.016,
  )
  // The facial profiles and the neck share the same distance field. Retain
  // local landmark coordinates for the eye sockets, lip, horns and ears.
  const faceMass = (x, y, ...args) => m(hx + x, top + y, ...args)
  const relief =
    hoof &&
    grazerProfile(s, h, end, {
      mass: faceMass,
      loft: (a, b, section) =>
        loft(hx + a, hx + b, (x) => {
          const row = section(x - hx)
          row[1] += top
          row[2] += top
          return row
        }),
    })
  const faceColor = !cat && sculptFace(faceMass, { base, id, s, h, end, fox, hoof, bear })
  if (!cat && !elephant) {
    // The ear cup sinks into a low ridge of the skull on either side.
    for (const sign of [-1, 1])
      faceMass(h * 0.235, h * 0.621, sign * h * 0.432, h * 0.305, h * 0.246, h * 0.245, -0.28, 0.037)
  }
  const dock = tail.position
  if (short) {
    const length = s === 51 || s === 43 ? 0.149 : s === 52 ? 0.244 : 0.18
    m(1.007, dock.y - 0.061, 0, length, 0.081, 0.092, -0.76, 0.056)
    m(1.045 + length * 0.394, dock.y - 0.146, 0, length * 0.85, 0.057, 0.071, -1.054, 0.029)
  } else if (s !== 63) {
    const r = fox || s === 32 || s === 62 ? 0.118 : cat ? 0.083 : 0.068
    m(0.976, dock.y - 0.028, 0, 0.158, r, r, -0.365, 0.064)
  }
  // Shoulder blades, depth of chest and the lumbar tuck are independent.
  if (cat || [20, 54, 55, 56].includes(s)) {
    m(-0.528, -0.043, 0, 0.436, D * (s === 58 ? 1.24 : 1.062), D * 0.818, 0.168, 0.085)
    m(-0.246, 0.282, 0, 0.568, D * 0.342, D * 0.547, -0.07, 0.089)
    for (const side of [-1, 1]) {
      m(-0.563, 0.047, side * hip, 0.188, D * 0.941, D * 0.413, -0.332, 0.071)
      m(0.647, -0.022, side * hip, 0.242, D * 0.917, D * 0.467, -0.34, 0.073)
    }
  }
  if ([26, 44, 39, 61, 33, 59].includes(s)) {
    m(-0.526, 0.181, 0, 0.41, D * 0.736, D * 0.571, -0.24, 0.085)
    m(0.655, 0.096, 0, 0.389, D * 0.865, D * 0.736, -0.204, 0.07)
  }
  if (s === 63) m(0.35, 0.102, 0, 0.676, 0.509, 0.423, 0.112, 0.142)
  if (s === 43) m(-0.461, 0.283, 0, 0.506, 0.375, 0.38, -0.207, 0.107)
  if (elephant) m(-0.294, 0.187, 0, 0.701, 0.524, 0.514, s === 38 ? 0.051 : -0.134, 0.142)
  if (s === 62) m(-0.394, 0.111, 0, 0.566, 0.331, 0.287, -0.006, 0.062)

  m(-0.27, 0.016, 0, 0.739, D * 1.034, D * 0.815, -0.026)
  m(
    0.35,
    s === 58 ? 0.114 : cat || s === 54 || s === 20 ? 0.079 : 0.02,
    0,
    0.62,
    D * (s === 58 ? 0.68 : cat ? 0.786 : s === 54 || s === 20 ? 0.798 : 0.95),
    D * (s === 58 ? 0.59 : 0.76),
    0.095,
    0.14,
  )
  if (s === 51) m(-0.47, 0.285, 0, 0.46, 0.334, 0.31, 0.15, 0.123)
  if (s === 52) m(0.04, 0.097, 0, 0.982, 0.413, 0.397, 0.013, 0.09)
  if (s === 55) m(-0.24, 0.08, 0, 0.81, 0.413, 0.381, 0, 0.117)
  if (s === 57) m(-0.42, 0.177, 0, 0.592, 0.587, 0.524, 0.095, 0.092)
  if (s === 24) m(-0.469, 0.127, 0, 0.484, 0.455, 0.334, 0.17, 0.111)
  m(0.691, 0.061, 0, 0.364, D * 0.901, D * 0.72, 0.16, 0.095)
  if (bear && !panda) m(-0.48, 0.24, 0, 0.43, 0.336, 0.314, 0, 0.126)
  if (bovine) m(-0.534, 0.281, 0, 0.497, s === 50 ? 0.589 : 0.404, 0.404, 0.19, 0.125)
  const neckSize = giraffe
    ? 0.179
    : s === 52
      ? 0.161
      : s === 51
        ? 0.263
        : hoof && !bovine && s !== 57
          ? 0.191
          : D * 0.66
  const length = Math.hypot(neckL, neckH),
    a = Math.atan2(neckH, -neckL)
  const neckRadius = Math.min(neckSize, cat ? h * 0.89 : h * 0.93)
  m(
    -0.72 - neckL * 0.34,
    0.086 + neckH * 0.34,
    0,
    length * 0.48 + 0.124,
    neckRadius * (hoof && !bovine ? 1.19 : 1.34),
    neckRadius * 1.06,
    a,
    0.136,
  )
  m(
    -0.72 - neckL * 0.715,
    0.086 + neckH * 0.715,
    0,
    length * 0.31 + 0.043,
    neckRadius * (hoof && !bovine ? 0.89 : 0.972),
    neckRadius * (cat ? 0.965 : 0.841),
    a,
    0.084,
  )
  for (const f of [true, false])
    for (const side of [-1, 1]) {
      const u = f ? -0.649 : 0.662,
        z = side * hip
      const pad = elephant ? 0 : hoof ? (f ? 0.002 : 0.021) : f ? 0.033 : 0.089
      const sign = f ? 1 : -1
      const breadth = elephant ? 1.2 : hoof ? (f ? 1.78 : 2.14) : cat ? (f ? 1.76 : 2.19) : f ? 1.54 : 1.92
      m(u, 0.024, z, t * breadth, Math.min(H * 0.328 + 0.092 * D, D * 0.936), t * 1.3, -0.189 * sign, 0.08)
      m(
        u + pad * sign,
        -H * 0.276,
        z,
        t * (cat && !f ? 1.59 : 1.33),
        H * 0.24,
        t * 1.085,
        hoof ? (f ? -0.026 : 0.168) : 0.257 * sign,
        0.057,
      )
      const joint = u + (f ? -0.018 : elephant ? 0.042 : 0.114)
      m((joint + u) * 0.5, -H * 0.474, z, t * 0.876, H * 0.264, t * 0.877, f ? 0.118 : 0.28, 0.043)
      m(joint, -H * 0.62, z, t * 0.962, t * 1.34, t * 0.91, 0.012, 0.027)
      m(
        (u + joint) * 0.5,
        -H * 0.768,
        z,
        t * (elephant ? 0.94 : s === 57 ? 0.86 : 0.64),
        H * 0.188,
        t * (elephant ? 0.931 : s === 57 ? 0.84 : 0.643),
        f ? -0.046 : -0.24,
        0.032,
      )
      m(u, -H + 0.137, z, t * 0.839, 0.118, t * 0.75, 0, 0.032)
      const foot = elephant ? 0.215 : s === 57 ? 0.19 : s === 61 ? 0.144 : hoof ? 0.109 : t * 1.28
      m(u - 0.039, -H + 0.071, z, foot, 0.073, t * 0.974, 0.13, 0.025)
      if (elephant || s === 57) {
        for (let j = -1; j <= 1; j++)
          m(u - foot * 0.917, -H + 0.045, z + j * t * 0.53, 0.047, 0.043, 0.044, 0, 0.012)
      } else if (hoof && ![26, 44].includes(s)) {
        for (const side of [-1, 1])
          m(u - 0.083, -H + 0.044, z + side * t * 0.431, foot * 0.693, 0.047, t * 0.51, 0.09, 0.009)
      }
      if (!hoof && !elephant)
        for (let j = -1; j <= 1; j++)
          m(u - t * 1.21, -H + 0.046, z + j * t * 0.516, t * 0.59, 0.047, t * 0.406, 0.08, 0.011)
    }
  const geo = surface()
  const p = geo.attributes.position
  if (relief) {
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) - hx,
        v = p.getY(i) - top
      if (u < 0 && v > -0.32) p.setZ(i, relief(u, v, p.getZ(i)))
    }
    geo.computeVertexNormals()
  }
  // Sample the bind pose in skull coordinates for facial details. This
  // proxy shares the geometry and is never added to the rendered scene.
  const face = cat ? null : new T.Mesh(geo)
  if (face) face.matrixWorld.makeTranslation(-hx, -top, 0)
  const headMix = (x, y) => {
    const u = x - hx,
      v = y - top
    return (
      ease(-1.05, 0.11, (-u * 0.91 + v * 0.42) / h) * ease(-1.48, -0.66, v / h + Math.max(0, -u / h) * 0.33)
    )
  }
  const dark = new T.Color(0x291e19),
    white = new T.Color(0xfff3da),
    coat = new T.Color(base)
  const paint = (x, y, z) => {
    const c = coat.clone()
    const leg = ease(0.32, 0.59, Math.abs(x)) * ease(0.1, 0.61, -y / H)
    const depth = y / D
    if (!bear && !elephant && !bovine && s !== 63) c.lerp(white, (1 - leg) * 0.48 * ease(0.62, 0.99, -depth))
    bodyColor(c, s, x, y, z, H, D, leg)
    if (elephant || s === 57) {
      const fold = Math.sin(93 * y + 3 * Math.sin(9 * x + z) + 15 * noise(x * 4, 7 * y))
      const creases = bell(y + H * 0.57, 0.135) + bell(y + H * 0.88, 0.114)
      c.multiplyScalar(
        1 +
          0.29 * noise(49 * x + z * 27, 63 * y) +
          0.209 * fold * creases +
          0.127 * noise(x * 19 + y * 9, y * 24 + z * 19),
      )
      if (y + H < 0.083 && Math.abs(x + 0.21 - (x < 0 ? -0.649 : 0.662)) < 0.057) c.lerp(white, 0.42)
    } else if (hoof) c.lerp(dark, 1 - ease(0.079, 0.125, y + H))
    c.multiplyScalar(0.81 + 0.16 * ease(-0.51, 0.23, y))
    if (short && x > 1.0) {
      const light = s === 39 || s === 61 || s === 33 || s === 52
      c.lerp(light ? white : coat, ease(1, 1.115, x) * ease(0.028, 0.15, dock.y - y))
    }
    if (faceColor) {
      const f = headMix(x, y)
      if (f) c.lerp(faceColor(x - hx, y - top, z), f)
    }
    return c
  }
  const shag = {
    28: 0.013,
    29: 0.012,
    30: 0.018,
    58: 0.01,
    33: 0.013,
    39: 0.012,
    44: 0.011,
    51: 0.025,
    59: 0.011,
    20: 0.023,
    32: 0.036,
    34: 0.068,
    37: 0.019,
    43: 0.033,
    50: 0.058,
    52: 0.046,
    54: 0.039,
    55: 0.052,
    56: 0.015,
    61: 0.029,
    62: 0.038,
  }[s]
  const baseIndex = body.children.length
  let follow
  if (shag) {
    follow = fibers(
      body,
      geo,
      (x, y, z) => paint(x, y, Math.abs(z)),
      false,
      (x, y, z) => {
        const coat = shag * (0.35 + 0.65 * ease(-0.68, 0.01, y)) * (s === 50 ? 1 - ease(-0.38, 0.5, x) : 1)
        const faceLength = (s === 55 ? 0.019 : 0.008) * ease(-0.98 * h, 0, x - hx) + 0.001
        return cat ? coat : T.MathUtils.lerp(coat, faceLength, headMix(x, y))
      },
    )
  } else mesh(body, geo, fleece(geo, paint, elephant || s === 57)).frustumCulled = false
  body.children[baseIndex].name = 'walker-skin'
  const bind = p.array.slice(),
    w = new Float32Array(6 * p.count)
  const neckLength = Math.max(0.18, length * 0.69)
  // At a deep grazing angle, compress the inside of the bend progressively
  // rather than leaving a rounded projection below the jaw.
  const throat = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = Math.abs(p.getZ(i)),
      f = clamp(-y / H, 0, 1)
    const limb = ease(0.24, 0.56, Math.abs(x)) * (1 - ease(1, 1.3, Math.abs(x))) * ease(0.025, hip * 0.73, z)
    const k = 6 * i
    const along = ((-x - 0.72) * neckL + (y - 0.086) * neckH) / length
    const dorsal = ((x + 0.72) * neckH + (y - 0.086) * neckL) / length
    throat[i] =
      ease(0.018, neckRadius * 1.16, -dorsal) *
      bell(along / length - 0.612, 0.237) *
      ease(0.668, 0.995, -x) *
      (1 - ease(0.78, 0.95, along / length))
    const head =
      ease(-1.29, -0.19, (0.91 * (hx - x) + 0.36 * (y - top)) / h) *
      ease(-1.46, -0.78, (y - top + 0.6 * Math.max(0, hx - x)) / h)
    // Rotate by a fraction of the angle, not a fraction of the end-point
    // displacement. The neck retains its thickness through a deep bow.
    w[k + 3] = Math.max(head, ease(-0.188, neckLength, along) * ease(0.34, 0.801, -x) * ease(-0.4, -0.072, y))
    w[k + 4] = head
    w[k + 5] = ease(0.978, short ? 1.126 : 1.095, x) * (1 - ease(0.122, 0.225, z))
    const legWeight = limb * (1 - w[k + 3]) * (1 - w[k + 5])
    w[k] = ease(0, 0.94, f) * legWeight
    w[k + 1] = ease(0.018, 0.75, f) * legWeight
    w[k + 2] = Math.exp(-((f - 0.52) ** 2) / 0.031) * legWeight
  }
  const legs = [true, false].flatMap((front) =>
    [-1, 1].map((sign) => ({ front, sign, x: front ? -0.649 : 0.662, z: sign * hip })),
  )
  return {
    legs,
    face,
    pose(angle, head) {
      const point = new T.Vector3(),
        local = new T.Vector3()
      const compression = ease(0.59, 1.58, angle) * neckRadius * 0.43
      const dx = compression * Math.sin(a + angle)
      const dy = -compression * Math.cos(a + angle)
      for (let i = 0; i < p.count; i++) {
        const j = i * 3,
          k = i * 6
        point.fromArray(bind, j)
        const leg = legs[(point.x < 0 ? 0 : 2) + (point.z > 0 ? 1 : 0)]
        if (w[k + 4]) {
          local.set(point.x - hx, point.y - top, point.z).applyQuaternion(head.quaternion)
          local.x += hx
          local.y += top
          point.lerp(local, w[k + 4])
        }
        if (w[k + 3]) {
          const theta = angle * w[k + 3],
            sn = Math.sin(theta),
            cs = Math.cos(theta)
          const x = point.x + 0.72,
            y = point.y - 0.086
          point.x = -0.72 + x * cs - y * sn + dx * throat[i]
          point.y = 0.086 + y * cs + x * sn + dy * throat[i]
        }
        if (w[k + 5]) {
          local.copy(point).sub(dock).applyQuaternion(tail.quaternion).add(dock)
          point.lerp(local, w[k + 5])
        }
        p.setXYZ(i, point.x + w[k] * leg.dx + leg.bend * w[k + 2], point.y + w[k + 1] * leg.dy, point.z)
      }
      p.needsUpdate = true
      geo.computeVertexNormals()
      follow?.()
    },
  }
}

// Bridge, cheek, jaw and brow are sculpted in head coordinates.
function sculptFace(m, { base, id, s, h, end, fox, hoof, bear }) {
  if (id === 25) {
    m(0.026, 0.008, 0, 0.508, 0.477, 0.436)
    for (const side of [-1, 1]) {
      m(-0.113, s === 38 ? 0.283 : 0.213, side * 0.142, 0.327, s === 38 ? 0.286 : 0.254, 0.239, -0.131, 0.093)
      m(-0.229, -0.151, side * 0.149, 0.269, 0.316, 0.183, -0.234, 0.082)
      m(-0.285, 0.063, side * 0.246, 0.149, 0.068, 0.088, 0.17, 0.04)
    }
    m(-0.281, 0.012, 0, 0.207, 0.342, 0.223, -0.13, 0.09)
    return (x, y, z) =>
      new T.Color(base).multiplyScalar(
        0.92 +
          0.32 * noise(29 * x + 18 * z, 22 * y) +
          0.143 * Math.cos(82 * y + 14 * z + 3.7 * Math.sin(x * 15)),
      )
  }
  if (!hoof) {
    m(0, 0.012, 0, h * 1.093, h * (fox ? 0.886 : 0.944), h * 0.955)
    m(-h * 0.38, -h * 0.186, 0, h * 0.761, h * 0.712, h * 0.902, 0, 0.046)
    const radius = s === 62 ? 0.068 : s === 56 ? 0.078 : fox ? 0.095 : bear ? 0.147 : 0.124
    if (s === 62) {
      m(-0.329, -0.049, 0, 0.331, 0.127, 0.112, 0.154, 0.061)
      m(-0.609, -0.107, 0, 0.289, 0.075, 0.071, 0.112, 0.049)
      m(-0.813, -0.124, 0, 0.079, 0.056, 0.056, 0.038, 0.032)
    } else {
      m(-(end + h * 0.36) * 0.5, -0.067, 0, (end - h * 0.36) * 0.618, radius, radius * 0.95, 0.281, 0.063)
      m(-end + 0.067, -0.128, 0, radius * 0.914, 0.103, radius, 0.16, 0.035)
      m(-end * 0.67, -0.177, 0, end * 0.401, 0.067, radius * 0.907, 0.019, 0.041)
    }
    for (const sign of [-1, 1]) m(-h * 0.66, 0.087, 0.643 * h * sign, h * 0.33, 0.044, h * 0.221, 0.21, 0.022)
  }
  const dark = new T.Color(0x241915),
    white = new T.Color(0xf2dfba)
  return (x, y, z) => {
    const c = new T.Color(base)
    if (!hoof && s !== 63) c.lerp(white, 0.74 * ease(0.63, 0.96, -x / end) + 0.138 * ease(0.14, 0.21, -y))
    if (hoof && s !== 57) c.lerp(dark, 0.54 * ease(0.84, 1.035, -x / end))
    if (hoof) c.lerp(white, 0.29 * ease(0.21, 0.76, -y / h) * ease(0.27, 0.81, -x / h))
    if (hoof)
      c.lerp(
        new T.Color(s === 57 ? 0x514a43 : 0x372820),
        (s === 57 ? 0.41 : 0.91) * ease(0.976, 1.067, -x / end + 0.021 * noise(28 * x, 53 * y)),
      )
    return portrait(c, s, x, y, z, h)
  }
}
