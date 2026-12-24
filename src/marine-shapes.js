import * as T from 'three'
import { mesh, ball, group, tau, clamp } from './util'
import { profile, noise, ease } from './dromedary-coat'
import { stroke } from './habitat-shapes'

export const mix = (a, b, t) => new T.Color(a).lerp(new T.Color(b), clamp(t, 0, 1))
export const line = (p, c, points, n = 24) => stroke(p, c, points, n, 9).shape

// A coloured patch with the same coordinates for pigment and deformation.
// For closed sections use a shared ring so the specular lobe crosses the seam.
export function patch(parent, m, n, point, closed = false, options = {}) {
  const pos = [],
    colors = [],
    idx = [],
    uv = [],
    stride = closed ? n : n + 1
  for (let i = 0; i <= m; i++)
    for (let j = 0; j < stride; j++) {
      const [x, y, z, c] = point(i / m, j / n)
      pos.push(x, y, z)
      colors.push(c.r, c.g, c.b)
      uv.push(i / m, j / n)
      if (i === 0 || (!closed && j === 0)) continue
      const k = i * stride + j,
        l = j ? k - 1 : k + n - 1
      idx.push(l - stride, l, k, l - stride, k, k - stride)
    }
  const geo = new T.BufferGeometry()
  for (const [name, arr, s] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(arr, s))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(
    parent,
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.54, ...options }),
  )
}

// Stations: longitudinal coordinate, dorsal line, ventral line, half beam.
export function hull(parent, rows, paint, m = 112, n = 64) {
  const section = profile(rows)
  function side(x, y) {
    const [, hi, lo, w] = section(x)
    return w * Math.sqrt(Math.max(0, 1 - ((2 * y - hi - lo) / Math.max(0.0001, hi - lo)) ** 2))
  }
  const shape = patch(
    parent,
    m,
    n,
    (u, v) => {
      const x = rows[0][0] + u * (rows.at(-1)[0] - rows[0][0]),
        [, hi, lo, w] = section(x),
        h = Math.sin(v * tau),
        y = (hi + lo + (hi - lo) * h) * 0.5,
        z = Math.cos(v * tau) * w
      return [x, y, z, paint(x, y, Math.abs(z), h, u)]
    },
    true,
  )
  return { shape, side, section }
}
export function eyes(p, x, y, z, r, iris, yaw = 0.35, pupil = 0.69) {
  for (const s of [-1, 1]) {
    const a = group(p, x, y, s * z)
    a.rotation.y = -s * yaw
    ball(a, 0x241619, 0, 0, 0, r * 1.13, r * 1.08, r * 0.48)
    ball(a, iris, 0, 0, s * r * 0.14, r, r * 0.97, r * 0.43)
    ball(
      a,
      new T.MeshStandardMaterial({ color: 0x070919, roughness: 0.21 }),
      0,
      0,
      s * r * 0.38,
      r * 0.73,
      r * pupil,
      r * 0.31,
    )
    ball(a, new T.MeshBasicMaterial({ color: 0xfff8de }), -r * 0.28, r * 0.26, s * r * 0.64, r * 0.115)
    ball(a, 0xacd4ed, r * 0.28, r * 0.08, s * r * 0.68, r * 0.049)
  }
}

// Difference between the two nearest scute centres gives light seams.
export function scales(x, y, base, edge) {
  let a = 9,
    b = 9,
    f = 0
  for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++)
    for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
      const k = noise(i, j),
        d = (x - i - 0.5 - 0.74 * k) ** 2 + (y - j - 0.5 - 0.69 * noise(j + 12, i)) ** 2
      if (d < a) {
        b = a
        a = d
        f = k
      } else b = Math.min(b, d)
    }
  return mix(base, edge, 0.1 + 0.25 * f + 0.8 * (1 - ease(0.02, 0.17, b - a)))
}
