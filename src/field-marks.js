import * as T from 'three'
import { ease, bell, noise, generator, coat } from './dromedary-coat'
import { V, ball, mesh, group, pi } from './util'
import { stroke, fur } from './habitat-shapes'

const ink = new T.Color(0x211f1d),
  cream = new T.Color(0xf5e7ce)
const mix = (c, target, f) => c.lerp(target, T.MathUtils.clamp(f, 0, 1))
function cells(x, y) {
  let nearest = 10,
    next = 10
  for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++)
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) {
      const r = Math.hypot(x - i - 0.5 - 0.76 * noise(i, j), y - j - 0.5 - 0.79 * noise(j + 21, i))
      if (r < nearest) {
        next = nearest
        nearest = r
      } else next = Math.min(next, r)
    }
  return [nearest, next - nearest]
}
// Markings in anatomical coordinates keep their position when the skin bends.
export function bodyColor(c, s, x, y, z, H, D, leg) {
  const f = y / D,
    w = noise(7 * x, 9 * y + z) * 0.103 + noise(34 * x, 28 * y) * 0.038
  if (s === 24) {
    const [, edge] = cells(4.22 * (x + w), 4.26 * (y + z * 0.4))
    c.copy(cream).lerp(new T.Color(0x88512c), ease(0.035, 0.179, edge) * ease(-1.17, -0.68, y))
  }
  if (s === 26 || s === 28 || s === 37) {
    const zebra = s === 26
    const wave =
      x * (zebra ? 45 : s === 37 ? 31 : 36) +
      Math.sin(x * 7 + f * 1.62) * 2.1 +
      f * f * 1.6 +
      z * 3 +
      w * (zebra ? 6 : 12) +
      (zebra ? 0 : 0.79 * Math.sin(16 * x + f * 3) + 0.72 * Math.sin(12 * x - f * 4))
    const stripe = Math.cos(wave + 1.4 * Math.sin(2.4 * x - 3 * y)) + 0.31 * Math.sin(wave * 2.28 + f * 4)
    const light = zebra ? 0xf4ede1 : s === 37 ? 0xd48a44 : 0xcc712c
    c.set(light)
    mix(c, cream, ease(0.34, 1, -f))
    const mark =
      ease(zebra ? -0.21 : 0.237, 0.61, stripe) *
      (zebra ? 1 : ease(-0.96, -0.61 + 0.27 * Math.sin(17 * x), f + w))
    mix(c, ink, T.MathUtils.lerp(mark, ease(0.12, 0.72, Math.sin(40 * y + z * 11 + x * 9)), leg))
  }
  if ([29, 32, 58].includes(s)) {
    const [d] = cells(
      (x + 0.33 * w) * (s === 58 ? 9.5 : 6.38),
      (y + 0.45 * z + w * 0.37) * (s === 58 ? 10 : 6.43),
    )
    const ring =
      (s === 29 ? 1 - ease(0.075, 0.142, Math.abs(d - 0.31)) : bell(d - 0.282, 0.126)) *
      ease(-0.41, -0.116, noise(x * 35, y * 31))
    const solid = Math.max(leg, ease(0.69, 1.26, -x))
    c.set(s === 29 ? 0xbd833e : s === 32 ? 0xbfb9ad : 0xe2ab61)
    mix(c, cream, 0.86 * ease(0.19, 0.97, -f))
    mix(
      c,
      ink,
      (s === 58
        ? 1 - ease(0.199, 0.334, d)
        : T.MathUtils.lerp(ring + (s === 29 ? 0.99 : 0) * bell(d, 0.116), 1 - ease(0.153, 0.25, d), solid)) *
        0.98,
    )
  }
  if ([20, 54, 55, 56].includes(s)) {
    c.set(s === 20 ? 0xb45522 : s === 54 ? 0x867761 : s === 55 ? 0xedeae4 : 0xd49d60)
    if (s === 54) mix(c, ink, 0.9 * ease(-0.06, 0.794, f + w * 5 + 0.42 * noise(33 * x, 11 * y)))
    if (s === 20) mix(c, ink, 0.32 * ease(0.14, 0.84, f + w * 3) * bell(x + 0.41, 0.34))
    mix(
      c,
      cream,
      ease(0.35, 0.8, -f + w * 1.7) * (1 - leg) +
        0.95 * ease(0.64, 1, -x) * ease(0.54, -0.11 + 1.15, 0.96 - y),
    )
    if (s === 20) mix(c, ink, leg * ease(0.31, 0.65, -y / H))
  }
  if ([33, 39, 44, 59, 61].includes(s)) {
    if (s === 44) c.set(0x9f512f)
    mix(c, cream, ease(0.23, 0.57, -f + w) * (s === 39 ? 0.66 : 1))
    if (s === 44) mix(c, ink, 0.88 * ease(0.69, 0.99, f) * bell(z, 0.063))
    if (s === 33 || s === 59)
      mix(c, ink, leg * ease(0.24, 0.51, -y / H) * ease(0.08, 0.18, H + y) * ease(0.12, 0.23, z))
    if (s === 61) mix(c, cream, 0.89 * ease(0.26, 0.82, -x))
    if (s === 39) {
      const [d] = cells(x * 8.75, (y + z * 0.38) * 9.14)
      c.set(0x98603c)
      mix(
        c,
        cream,
        (1 - ease(0.095, 0.181, d)) * ease(-0.54, -0.23, f) +
          ease(0.72, 0.95, x) * ease(-0.69, -0.21, f) +
          ease(0.59, 0.96, -f) * (1 - leg),
      )
      mix(c, ink, leg * 0.52)
    }
  }
  if (s === 34 || s === 43 || s === 50) {
    mix(
      c,
      ink,
      s === 50 ? 0.63 * ease(0.05, 0.59, -x + w) : s === 43 ? 0.64 * leg : 0.38 * ease(-0.06, 0.61, -f),
    )
  }
  if (s === 52)
    mix(
      c,
      new T.Color(0x805337),
      0.97 * ease(-0.61, -0.389, x + w) * (1 - ease(0.61, 0.81, x + w)) * ease(-0.94, -0.71, y + w),
    )
  if (s === 51) mix(c, cream, 0.53 * leg * ease(0.46, 0.78, -y / H))
  if (s === 63)
    c.set(0x262329).lerp(
      new T.Color(0xd0d1d4),
      ease(-0.17, -0.098, x + 0.09 * f + w * 0.22) * ease(0.69, 0.79, 1.51 - x - 0.12 * f + w) * (1 - leg),
    )
  if (s === 62) {
    const u = Math.abs(y - 0.532 * x - 0.19 + w * 0.54)
    c.set(0x75675b)
    mix(c, cream, 1 - ease(0.188, 0.228, u))
    mix(c, ink, 1 - ease(0.111, 0.163, u))
    mix(c, cream, leg * ease(0.35, 0.63, -x))
  }
  return c
}
export function portrait(c, s, x, y, z, h) {
  const a = z / h,
    b = y / h,
    r = -x / h
  const stripe = bell(a - 0.6, 0.14) * bell(b - 0.08, 0.78)
  const mask = bell(a - 0.66, 0.24) * bell(b - 0.14, 0.19)
  if ([28, 29, 30, 32, 37, 58].includes(s)) {
    mix(c, cream, 0.87 * bell(b - 0.33, 0.113) * bell(a - 0.6, 0.28) + 0.81 * ease(0.36, 0.61, -b))
    if (s === 58)
      mix(c, ink, 0.94 * bell(a - 0.51 - b * 0.23, 0.081) * ease(0.15, 0.27, r) * ease(-0.24, 0.22, 0.08 - b))
    if (s === 37 || s === 28)
      mix(
        c,
        ink,
        ease(0.46, 0.88, Math.sin(19 * b + 7 * a + 2 * Math.cos(a * 7))) *
          ease(0.1, 0.58, b + 0.19) *
          ease(0.26, 0.72, r),
      )
    if (s === 32 || s === 29 || s === 58)
      mix(
        c,
        ink,
        ease(0.58, 0.84, Math.sin(84 * x + 32 * y) * Math.sin(87 * z + 38 * y)) * ease(-0.49, 0.18, b),
      )
    if (s === 28 || s === 37) {
      const cheek = 19 * b + 8 * a + 3.3 * Math.sin(5 * r + a)
      mix(c, ink, ease(0.51, 0.91, Math.sin(cheek)) * ease(0.673, 0.91, a) * ease(-0.81, -0.494, b))
      mix(c, cream, 0.67 * bell(b + 0.18, 0.154) * ease(0.56, 0.91, a))
    }
    mix(c, ink, mask * 0.77)
  }
  if ([20, 54, 55, 56].includes(s)) {
    mix(c, cream, ease(0.0, 0.43, -b + 0.22 * a) + 0.65 * bell(b - 0.38, 0.13) * bell(a - 0.55, 0.24))
    mix(c, ink, mask * 0.88)
    if (s === 54) {
      mix(
        c,
        cream,
        0.83 * bell(b - 0.47 * a + 0.42, 0.217) + 0.71 * bell(b - 0.328, 0.081) * bell(a - 0.58, 0.19),
      )
      mix(c, ink, 0.64 * ease(0.09, 0.44, b - 0.65 * a))
      mix(
        c,
        ink,
        0.614 * ease(0.18, 0.76, b) * ease(0.108, 0.71, a) +
          0.69 * bell(a - 0.61, 0.19) * bell(b - 0.12, 0.19),
      )
    }
    if (s === 20 || s === 56)
      mix(c, ink, 0.744 * bell(b - 0.17 * r + 0.109, 0.079) * ease(0.31, 0.81, r) * bell(a - 0.514, 0.28))
    if (s === 55) mix(c, cream, 0.65 * ease(-0.54, 0.47, b))
  }
  if (s === 24) {
    const [d] = cells(12 * x + z * 4, 12 * y)
    mix(c, new T.Color(0x63391d), 0.83 * (1 - ease(0.17, 0.284, d)) * ease(-0.38, -0.189, x))
    mix(c, cream, 0.64 * ease(1.05, 1.82, r) * (1 - ease(2.22, 2.57, r)))
  }
  if (s === 44) mix(c, cream, 0.947 * ease(1.51, 2.19, r))
  if (s === 39 || s === 52) {
    mix(c, cream, 0.85 * ease(0.27, 0.77, -b) + 0.75 * bell(b - 0.312, 0.129) * bell(r - 0.529, 0.34))
    mix(c, ink, mask * 0.58 + 0.91 * ease(1.67, 1.958, r))
  }
  if (s === 51) mix(c, ink, 0.625 * ease(0.76, 2.23, r))
  if (s === 59) {
    mix(c, ink, 0.86 * ease(1.58, 2.016, r))
    mix(c, cream, 0.89 * bell(a, 0.352))
    mix(c, ink, 0.98 * bell(b + 0.062, 0.185) * ease(0.25, 0.675, r) + 0.93 * bell(r - 1.611, 0.194))
  }
  if ([33, 43, 61].includes(s)) {
    mix(c, cream, ease(0.31, 0.73, b))
    mix(c, ink, Math.max(stripe, mask) * ease(0.15, 0.51, r) + 0.79 * ease(1.33, 2.16, r))
  }
  if (s === 44 || s === 39 || s === 24 || s === 52)
    mix(c, cream, 0.66 * bell(a - 0.67, 0.19) * bell(b - 0.24, 0.22))
  if (s === 62) mix(c, ink, 0.92 * ease(0.88, 2.59, r))
  if (s === 63 || s === 50) mix(c, ink, 0.69 * ease(0.27, 1.43, r))
  return c
}

export function earShell(ear, s, base, fox) {
  const feline = [28, 29, 30, 32, 37, 58].includes(s)
  const long = feline ? 0.728 : s === 56 ? 1.22 : s === 55 ? 0.63 : s === 54 ? 0.81 : 1
  const geo = new T.SphereGeometry(1, 36, 28),
    p = geo.attributes.position,
    rgb = []
  for (let i = 0; i < p.count; i++) {
    const u = (p.getY(i) + 1) / 2,
      v = p.getZ(i),
      x = p.getX(i)
    const inside = ease(0.12, 0.67, -x)
    const c = new T.Color(base).lerp(
      new T.Color(s === 55 ? 0x978787 : s === 54 ? 0x4e443d : 0x744736),
      inside,
    )
    mix(c, cream, 0.67 * bell(x + 0.22, 0.16))
    mix(c, new T.Color(base), 1 - ease(0.12, 0.35, u))
    if (s === 20) mix(c, ink, ease(0.6, 0.94, u))
    if (feline) {
      mix(c, ink, ease(0.45, 0.93, u) * 0.68 + 0.36 * ease(-0.1, 0.4, x))
      mix(c, cream, 0.85 * bell(u - 0.63, 0.184) * ease(0.45, 0.91, x))
    }
    p.setXYZ(
      i,
      x * (0.046 + 0.026 * (1 - ease(0.08, 0.48, u))) + 0.079 * u - 0.029 * Math.sin(u * pi) + inside * 0.057,
      (u * (fox ? 0.345 : 0.26) - 0.039) * long + 0.033 * (1 - (1 - u) ** 3) - 0.023 * (1 - ease(0, 0.24, u)),
      v * (feline ? 0.131 : s === 54 ? 0.158 - 0.122 * u : 0.153 - 0.08 * u) * (fox ? 1 : 0.79),
    )
    rgb.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.computeVertexNormals()
  mesh(ear, geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
}

export function plume(tail, s, base) {
  const snow = s === 32,
    canine = [20, 54, 55, 56].includes(s)
  const length = snow ? 1.79 : s === 58 ? 1.61 : canine ? 1.24 : 1.34
  const width = canine ? (s === 55 ? 0.224 : s === 54 ? 0.131 : 0.181) : snow ? 0.147 : 0.064
  const { shape } = stroke(
    tail,
    base,
    [
      [0, 0, 0, width * 0.52],
      [0.224, -0.083, 0, width * 0.66],
      [0.57 * length, -0.402, 0.04, width],
      [0.83 * length, -0.509, 0.09, width * 0.84],
      [length, -0.397, 0.13, width * 0.45],
      [length + 0.058, -0.348, 0.14, 0.003],
    ],
    84,
    32,
  )
  // The tube supplies the centreline and UVs. Grow the same surface fibres
  // used on the back so the tail is continuous with the rump in silhouette.
  const geo = shape.geometry
  tail.remove(shape)
  shape.material.dispose()
  const pigment = (x, y, z) => {
    const u = x / length
    const c = new T.Color(base)
    if (canine) {
      bodyColor(c, s, 0.8 + x, 0.167 + y * 0.14, Math.abs(z), 1, 0.38, 0)
      mix(c, s === 20 || s === 55 ? cream : ink, ease(0.721, 0.88, u + noise(31 * x, 19 * y) * 0.073))
    } else {
      const root = bodyColor(c.clone(), s, 0.91 + x, 0.19 + y, Math.abs(z), 1, 0.394, 0)
      if (s === 58 || s === 32) mix(c, cream, ease(0.29, 0.92, u))
      const band = ease(-0.32, 0.39, Math.cos(u * 55 + noise(13 * x, y * 9) * 1.4))
      mix(c, ink, band * (s === 58 ? ease(0.354, 0.56, u) : 0.98))
      mix(c, root, 1 - ease(0.15, 0.43, u))
    }
    return c
  }
  coat(
    tail,
    geo,
    pigment,
    false,
    (x) =>
      (canine ? (s === 55 ? 0.055 : 0.038) : snow ? 0.035 : 0.009) * (1 - ease(length, length + 0.064, x)),
  )
}

export function mane(body) {
  const a = group(body, -0.888, 0.21, 0)
  fur(
    a,
    [
      [0.027, 0.017, 0, 0.354, 0.477, 0.426],
      [-0.088, -0.117, 0, 0.249, 0.456, 0.396, 0.16, 0.093],
      [0.21, -0.035, 0, 0.336, 0.495, 0.377, 0.37, 0.142],
    ],
    (x, y, z) =>
      new T.Color(0x815026).lerp(
        ink,
        0.91 * ease(-0.09, 0.33, -y + 0.209 * Math.abs(z) + 0.084 * noise(15 * x, 28 * z)),
      ),
    0.084,
    0.014,
  )
  const rng = generator(300)
  for (let j = 0; j < 68; j++) {
    const angle = j * 2.4,
      z = 0.419 * Math.cos(angle),
      y = 0.47 * Math.sin(angle)
    stroke(
      a,
      rng() > 0.6 ? 0x673618 : 0x895026,
      [
        [-0.139, y * 0.69, z * 0.8, 0.047],
        [0.01, y, z, 0.048],
        [0.132 + rng() * 0.229, y * 1.08 - 0.114 - 0.123 * rng(), z * 1.05, 0.002],
      ],
      9,
      7,
    )
  }
}

export function elephantHead(head, african, base) {
  const m = new T.MeshStandardMaterial({ color: base, roughness: 1 })
  for (const side of [-1, 1]) {
    const ear = group(head, 0.091, 0.088, 0.272 * side)
    const geo = new T.SphereGeometry(1, 56, 40),
      p = geo.attributes.position,
      rgb = []
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        z = p.getZ(i) * side,
        f = african ? 1 : 0.727
      const r = 0.98 + 0.021 * Math.sin(37 * z + y * 8) + 0.018 * Math.sin(y * 21)
      const c = new T.Color(base).lerp(new T.Color(0xbb9487), (african ? 0.19 : 0.32) * ease(0.14, 0.76, z))
      p.setXYZ(
        i,
        0.035 * p.getX(i) +
          0.215 * z +
          0.018 * Math.sin(z * 16 + y * 5) * ease(0.03, 0.78, z) +
          0.036 * Math.sin(z * 7 + y * 4),
        f * (0.583 * y * r - 0.052 - 0.103 * z),
        f * side * (0.279 + z * (0.389 + 0.155 * y) * r),
      )
      c.multiplyScalar(
        0.84 + 0.236 * noise(z * 32, y * 29) + 0.108 * Math.sin(41 * z + 8 * y + noise(z * 6, y * 9) * 2),
      )
      rgb.push(c.r, c.g, c.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geo.computeVertexNormals()
    mesh(ear, geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
    ear.name = 'pinna'
    const tusk = stroke(head, 0xeedbb4, [
      [-0.261, -0.196, side * 0.178, 0.076],
      [-0.535, -0.356, side * 0.224, 0.061],
      [-0.788, -0.372, side * 0.264, 0.04],
      [-1.014, -0.259, side * 0.31, 0.001],
    ])
    if (!african) {
      tusk.shape.scale.set(0.72, 0.87, 0.91)
      tusk.shape.position.x = -0.082
    }
  }
  const trunk = stroke(
    head,
    m,
    [
      [-0.247, 0.165, 0, 0.214],
      [-0.51, -0.877, 0, 0.06],
    ],
    96,
    32,
  )
  const uv = trunk.shape.geometry.attributes.uv
  const pigment = []
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getY(i),
      a = uv.getX(i) * pi * 2
    const f = 0.81 + 0.21 * Math.cos(u * 177 + 1.17 * Math.sin(a * 3 + u * 19)) + 0.13 * noise(16 * a, 79 * u)
    pigment.push(f, f, f)
  }
  trunk.shape.geometry.setAttribute('color', new T.Float32BufferAttribute(pigment, 3))
  m.vertexColors = true
  const nostrils = group(head)
  for (const s of [-1, 1]) ball(nostrils, 0x362e2a, 0, 0, s * 0.024, 0.026, 0.014, 0.018)
  return (t) => {
    const curl = 0.5 + 0.5 * Math.sin(1.37 * t),
      arc = 0.24 * Math.sin(1.054 * t)
    const rows = [
      [-0.239, 0.138, 0, 0.217],
      [-0.385, 0.056, 0, 0.196],
      [-0.444, -0.021, 0, 0.18],
      [-0.464, -0.098, 0, 0.165],
    ]
    let x = -0.464,
      y = -0.098
    for (let i = 1; i <= 32; i++) {
      const u = i / 32,
        a = 0.11 + 0.18 * Math.sin(4 * u + t) + (1.04 + 1.68 * curl) * u ** 4
      y -= 0.039 * Math.cos(a)
      x -= 0.039 * Math.sin(a)
      rows.push([x, y, arc * u * u, (0.151 - 0.093 * u) * (1 + 0.049 * Math.cos(i * 2.88))])
      if (i === 32) {
        nostrils.position.set(x, y, arc)
        nostrils.rotation.z = -a
      }
    }
    trunk.bend(rows)
    head.children
      .filter((c) => c.name === 'pinna')
      .forEach((e) => (e.rotation.y = Math.sign(e.position.z) * (0.25 + 0.25 * Math.cos(t * 2.3))))
  }
}

// The tree is rooted in the scene, independently of the animal's head.
export function browseTree(scene, ground) {
  const tree = group(scene, -2.68, ground(-2.68, -0.39), -0.39)
  const twig = 0x65503d
  stroke(tree, twig, [
    [0, -0.32, 0, 0.172],
    [0.107, 1.02, -0.03, 0.107],
    [0.013, 1.86, -0.14, 0.076],
    [-0.216, 2.51, -0.1, 0.045],
  ])
  const rng = generator(24)
  for (let j = 0; j < 10; j++) {
    const a = j * 2.4
    const x = j === 0 ? 1.09 : 0.94 * Math.cos(a),
      z = j === 0 ? 0.367 : 0.925 * Math.sin(a),
      y = j === 0 ? 2.38 : 2.68 + 0.39 * rng()
    stroke(
      tree,
      twig,
      [
        [0.06, 1.352, 0, 0.064],
        [x * 0.36, y - 0.27, z * 0.711, 0.047],
        [x, y, z, 0.01],
      ],
      19,
      8,
    )
    for (let i = 0; i < 22; i++) {
      const o = ball(
        tree,
        [0x6d862c, 0x93a63a, 0x61732a][i % 3],
        x + 0.47 * (rng() - 0.5),
        y + 0.2 * rng(),
        z + 0.43 * (rng() - 0.5),
        0.184,
        0.024,
        0.071,
      )
      o.rotation.set(0.28, rng() * pi, rng() - 0.5)
    }
  }
  tree.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true
  })
}
