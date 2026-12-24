import * as T from 'three'
import { canvas, clamp, tau } from './util'
import { noise, ease, bell, generator, coat } from './dromedary-coat'

// Paint in anatomical coordinates, then bind the colour to the rest pose.
// The second UV set holds the high-resolution boundaries between markings.
// The short guard hairs sample that same map at their individual roots.
export function painted(parent, geo, box, project, draw, groom, face = false) {
  const [left, low, right, high] = box,
    w = face ? 1024 : 1536,
    h = 1024
  const g = canvas(w, h),
    sx = w / (right - left),
    sy = h / (high - low)
  g.setTransform(sx, 0, 0, -sy, -left * sx, high * sy)
  draw(g)
  const image = g.getImageData(0, 0, w, h),
    pixels = image.data,
    random = generator(820)
  const original = pixels.slice()
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = 4 * (j * w + i)
      const grain =
        0.963 +
        0.091 * noise(i * 0.193, j * 0.094) +
        0.108 * (random() - 0.5) +
        0.046 * noise(i * 0.025, j * 0.03)
      const d = (face ? 4.5 : 2.7) * (noise(i * 0.096, j * 0.147) + 0.43 * noise(i * 0.33, j * 0.39))
      const offset =
        4 * (clamp(i + Math.round(d), 0, w - 1) + w * clamp(j + Math.round(d * 0.66), 0, h - 1))
      for (let l = 0; l < 3; l++)
        pixels[k + l] = (0.19 * original[k + l] + 0.81 * original[offset + l]) * grain
    }
  g.putImageData(image, 0, 0)
  const p = geo.attributes.position,
    uv = []
  const coords = (x, y, z) => {
    const [a, b] = project(x, y, z)
    return [(a - left) / (right - left), (high - b) / (high - low)]
  }
  for (let i = 0; i < p.count; i++) uv.push(...coords(p.getX(i), p.getY(i), p.getZ(i)))
  const first = parent.children.length
  const follow = coat(
    parent,
    geo,
    (x, y, z) => {
      const [u, v] = coords(x, y, z)
      const k = (clamp(Math.floor(w * u), 0, w - 1) + clamp(Math.floor(h * v), 0, h - 1) * w) * 4
      return new T.Color().setRGB(
        pixels[k] / 255,
        pixels[k + 1] / 255,
        pixels[k + 2] / 255,
        T.SRGBColorSpace,
      )
    },
    face,
    groom,
  )
  const skin = parent.children[first]
  const map = new T.CanvasTexture(g.canvas)
  map.colorSpace = T.SRGBColorSpace
  map.channel = 1
  map.flipY = false
  map.anisotropy = 8
  geo.setAttribute('uv1', new T.Float32BufferAttribute(uv, 2))
  geo.deleteAttribute('color')
  skin.material.vertexColors = false
  skin.material.map = map
  skin.material.bumpScale = face ? 0.0012 : 0.0014
  return { skin, follow }
}
export function wash(g, color, x, y, w, h, a = 0) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(w, h)
  const grad = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  grad.addColorStop(0, color)
  grad.addColorStop(0.51, color + 'ea')
  grad.addColorStop(1, color + '00')
  g.fillStyle = grad
  g.fillRect(-1, -1, 2, 2)
  g.restore()
}
// Width is a half-width perpendicular to the centreline. A curved band may
// split, narrow to a hairline or end in the middle of the coat.
export function band(g, c, rows) {
  const curve = new T.CatmullRomCurve3(
    rows.map(([x, y, r]) => new T.Vector3(x, y, r)),
    false,
    'catmullrom',
    0.42,
  )
  const reverse = []
  g.fillStyle = c
  g.beginPath()
  const n = rows.length * 9
  for (let i = 0; i <= n; i++) {
    const { x, y, z } = curve.getPoint(i / n),
      d = curve.getTangent(i / n)
    const r = Math.max(0.0002, z) / Math.max(0.001, Math.hypot(d.x, d.y))
    g.lineTo(x - d.y * r, y + d.x * r)
    reverse.push([x + d.y * r, y - d.x * r])
  }
  for (const pt of reverse.reverse()) g.lineTo(...pt)
  g.closePath()
  g.fill()
}
export const black = '#1a1514',
  white = '#fff5e2'
export function bodyPaint(g, zebra, winter) {
  const rand = generator(zebra ? 79 : winter ? 501 : 171)
  g.fillStyle = zebra ? '#f5f0de' : winter ? '#d29354' : '#de8129'
  g.fillRect(-3, -1, 6, 5)
  if (zebra) {
    // Upright bands on the neck flow into chevrons at the shoulder.
    const ink = '#19191d'
    for (let i = 0; i < 11; i++) {
      const x = -1.76 + 0.102 * i,
        r = 0.024 + 0.011 * rand()
      band(g, ink, [
        [x - 0.13, 2.81, r],
        [x - 0.036, 2.21, r * 0.81],
        [x + 0.079, 1.835, r],
        [x + 0.15, 1.52, r * 0.86],
        [x + 0.069, 1.332, r * 0.573],
        [x - 0.007, 1.241, 0.001],
      ])
    }
    for (let i = 0; i < 10; i++) {
      const x = -0.641 + i * 0.121,
        a = 0.039 * Math.cos(i * 0.78) + 0.016 * Math.sin(2.16 * i)
      band(g, ink, [
        [x + 0.12, 2.21, 0.041],
        [x + 0.056 + a, 1.89, 0.036],
        [x - 0.016, 1.56, 0.036 + 0.006 * Math.cos(i * 1.44)],
        [x + 0.028 - a, 1.282, 0.034],
        [x + 0.119, 1.084, 0.023],
        [x + 0.204, 0.878, 0.002],
      ])
    }
    // Broad rump bands turn almost horizontal across the outer thigh.
    for (let i = 0; i < 8; i++) {
      const y = 1.836 - i * 0.112,
        x = 0.736 - i * 0.019
      band(g, ink, [
        [x - 0.139, y - 0.258, 0.001],
        [x - 0.094, y - 0.119, 0.021],
        [x, y - 0.029, 0.037],
        [x + 0.169, y, 0.039],
        [1.029, y - 0.022, 0.042],
        [1.296, y - 0.057, 0.039],
      ])
    }
    for (let i = 0; i < 4; i++)
      band(g, ink, [
        [0.434 + i * 0.134, 2.22, 0.045],
        [0.479 + i * 0.126, 1.993, 0.032],
        [0.568 + i * 0.096, 1.865, 0.021],
        [0.797 + i * 0.101, 1.853, 0.001],
      ])
    for (const s of [-1, 1]) {
      for (let i = 0; i < 14; i++) {
        const x = s * 0.778,
          y = 0.173 + i * 0.066 + 0.008 * Math.sin(i * 2.3 + s)
        const r = 0.014 + 0.006 * rand()
        band(g, ink, [
          [x - 0.309, y - 0.088, r],
          [x - 0.071, y + 0.004, r],
          [x + 0.065, y - 0.009, r * 0.871],
          [x + 0.306, y + 0.037, r],
        ])
      }
    }
    g.fillStyle = '#f5f0de'
    g.beginPath()
    g.moveTo(-1.17, 0.996)
    g.lineTo(-1.17, 1.34)
    g.quadraticCurveTo(-0.817, 1.184, -0.734, 1.411)
    g.lineTo(-0.495, 1.056)
    g.lineTo(-0.495, 0.996)
    g.fill()
    for (let i = 0; i < 5; i++) {
      const y = 1.042 + 0.068 * i
      band(g, ink, [
        [-1.14, y - 0.127, 0.012],
        [-0.841, y - 0.021, 0.024],
        [-0.749, y, 0.022],
        [-0.572, y - 0.096, 0.017],
        [-0.503, y - 0.18, 0.001],
      ])
    }
    wash(g, '#39312d', 0, 0, 2.9, 0.211)
    return
  }
  const base = winter ? '#d69b60' : '#ea832d'
  wash(g, winter ? '#a76d47' : '#b7470e', -0.13, 1.492, 1.61, 0.364)
  wash(g, white, 0, 0.52, 1.32, 0.51)
  wash(g, white, -1.19, 0.843, 0.562, 0.309, -0.6)
  wash(g, white, -1.394, 1.04, 0.52, 0.18, -0.3)
  for (const sign of [-1, 1]) {
    wash(g, base, sign * 0.724, 0.767, 0.343, 0.548)
    wash(g, winter ? '#eedfc7' : '#f0c38e', sign * 0.771, 0.126, 0.364, winter ? 0.353 : 0.298)
    wash(g, '#b49675', sign * 0.771, 0.011, 0.361, 0.091)
  }
  // Individual trunk stripes with tapered forks and open orange intervals.
  const paths = winter
    ? [
        [-1.31, 0.007, 1.06],
        [-1.114, 0.078, 0.918],
        [-0.932, 0.109, 1.15],
        [-0.694, 0.098, 0.925],
        [-0.529, 0.073, 0.867],
        [-0.282, 0.024, 0.731],
        [-0.04, -0.034, 0.898],
        [0.18, -0.095, 0.775],
        [0.356, -0.157, 0.842],
        [0.55, -0.227, 0.838],
        [0.751, -0.243, 0.867],
        [0.972, -0.25, 1.126],
        [1.142, -0.154, 1.062],
      ]
    : [
        [-1.35, 0.084, 0.96],
        [-1.164, 0.127, 0.874],
        [-0.95, 0.18, 1.11],
        [-0.805, 0.14, 1.203],
        [-0.649, 0.135, 0.982],
        [-0.536, 0.098, 0.797],
        [-0.386, 0.076, 0.666],
        [-0.212, 0.092, 0.81],
        [-0.054, 0.023, 0.609],
        [0.104, -0.01, 0.821],
        [0.242, -0.066, 0.693],
        [0.408, -0.127, 0.817],
        [0.553, -0.196, 0.745],
        [0.721, -0.21, 0.712],
        [0.879, -0.212, 0.993],
        [1.023, -0.228, 1.082],
        [1.169, -0.203, 1.156],
      ]
  for (const [i, [x, lean, tip]] of paths.entries()) {
    const r = (winter ? 0.026 : 0.019) + 0.018 * rand(),
      d = (rand() - 0.5) * 0.083
    const top = 1.632 + 0.113 * rand()
    const a = x + lean * 0.35,
      b = x + lean * 0.84
    const end = x + lean + (rand() - 0.5) * 0.131
    band(g, winter ? '#34231c' : '#1d1514', [
      [x - 0.078, 1.971, r * 0.85],
      [x, top, r],
      [a + d, 1.368, r * 0.84],
      [b, tip + (1.368 - tip) * 0.61, r * (0.55 + rand() * 0.47)],
      [end, tip + 0.074, r * 0.44],
      [end + 0.056, tip, 0.001],
    ])
    if (i % 3 !== 0)
      band(g, black, [
        [a + d, 1.408, r * 0.27],
        [a + 0.061, 1.283, r * 0.413],
        [b + 0.062, tip + 0.164, 0.009],
        [end + 0.073, tip + 0.076, 0],
      ])
  }
  const haunch = winter ? '#37251e' : black
  for (let j = 0; j < (winter ? 2 : 3); j++) {
    const x = 0.638 + 0.094 * j,
      y = 0.789 + 0.103 * j
    band(g, haunch, [
      [x, y, 0],
      [x + 0.123, y + 0.058, 0.016],
      [x + 0.267, y + 0.103, 0.029],
      [x + 0.346, y + 0.203, 0.022],
      [x + 0.434, y + 0.319, 0],
    ])
  }
  band(g, haunch, [
    [-1.132, 1.283, 0],
    [-1.017, 1.144, 0.013],
    [-0.913, 1.111, 0.021],
    [-0.791, 1.058, 0.009],
    [-0.737, 0.953, 0],
  ])
  // Markings on the limbs break at the front, leaving the inner wrists pale.
  const rear = winter ? 4 : 5
  for (const sign of [-1, 1]) {
    const x = sign * 0.793
    for (let i = 0; i < (sign < 0 ? 4 : rear); i++) {
      const y = 0.323 + i * 0.122 + 0.041 * rand()
      const r = 0.011 + 0.012 * rand()
      const offset = (rand() - 0.43) * 0.133
      band(g, black, [
        [x - 0.123 + offset, y + 0.061, 0],
        [x - 0.024 + offset, y + 0.013, r * 0.61],
        [x + 0.107, y + 0.023, r],
        [x + 0.273, y + 0.134 + offset, 0.001],
      ])
    }
    for (let i = 0; i < 15; i++) {
      const u = x + 0.132 * rand() - 0.05,
        v = 0.199 + 0.344 * rand()
      wash(g, '#614124', u, v, 0.005 + 0.009 * rand(), 0.005 + 0.011 * rand())
    }
  }
  for (const x of [-0.888, -0.748, 0.694, 0.865]) wash(g, '#7e6042', x, 0.005, 0.047, 0.077)
}
export function skinUV(x, y, z) {
  const warp = 0.006 * noise(x * 34 + z, y * 37) + 0.002 * noise(81 * x, 89 * y)
  return [x + warp + 0.018 * noise(x * 6 + z * 4, y * 7) + 0.037 * z, y + 0.068 * Math.abs(z) + warp]
}
