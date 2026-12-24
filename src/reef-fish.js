import * as T from 'three'
import { group, pi, tau, canvas } from './util'
import { patch, mix, line } from './marine-shapes'
import { noise, bell, ease, profile } from './dromedary-coat'

const ink = 0x100f1c,
  cream = 0xfff3d4
// Longitudinal stations measured in rest-space. The butterflyfish and
// surgeonfish are deep, thin discs; clownfish is fuller and lionfish has
// a broad head tapering abruptly behind the dorsal spines.
const forms = {
  1: [
    [-1.12, -0.045, -0.045, 0.014],
    [-1.08, 0.07, -0.127, 0.073],
    [-0.96, 0.234, -0.222, 0.148],
    [-0.74, 0.331, -0.31, 0.205],
    [-0.36, 0.399, -0.379, 0.248],
    [0.13, 0.365, -0.329, 0.222],
    [0.52, 0.255, -0.225, 0.129],
    [0.78, 0.142, -0.124, 0.064],
    [0.94, 0.087, -0.078, 0.032],
    [0.99, 0.065, -0.065, 0.012],
  ],
  10: [
    [-1.18, -0.075, -0.075, 0.019],
    [-1.135, -0.041, -0.11, 0.046],
    [-1.02, 0.014, -0.13, 0.069],
    [-0.8, 0.294, -0.35, 0.126],
    [-0.52, 0.463, -0.501, 0.159],
    [-0.15, 0.548, -0.548, 0.184],
    [0.23, 0.53, -0.489, 0.163],
    [0.57, 0.347, -0.325, 0.112],
    [0.8, 0.111, -0.13, 0.044],
    [0.95, 0.055, -0.057, 0.015],
  ],
  17: [
    [-1.15, -0.13, -0.13, 0.018],
    [-1.105, -0.075, -0.178, 0.062],
    [-0.98, 0.11, -0.313, 0.117],
    [-0.75, 0.323, -0.435, 0.177],
    [-0.38, 0.477, -0.495, 0.21],
    [0.1, 0.456, -0.464, 0.196],
    [0.5, 0.321, -0.315, 0.124],
    [0.77, 0.145, -0.151, 0.061],
    [0.94, 0.069, -0.072, 0.026],
    [1, 0.057, -0.057, 0.018],
  ],
  19: [
    [-1.18, -0.06, -0.06, 0.029],
    [-1.135, 0.059, -0.166, 0.113],
    [-0.99, 0.245, -0.293, 0.212],
    [-0.78, 0.319, -0.35, 0.263],
    [-0.49, 0.345, -0.318, 0.248],
    [-0.14, 0.325, -0.241, 0.205],
    [0.26, 0.215, -0.17, 0.131],
    [0.58, 0.13, -0.11, 0.074],
    [0.86, 0.072, -0.067, 0.025],
    [0.98, 0.044, -0.043, 0.015],
  ],
}
const features = {
  1: { eye: [-0.848, 0.095, 0.044], mouth: [-0.12, 0.105, -0.012], gill: [-0.548, 0.198, -0.231, 0.083] },
  10: { eye: [-0.748, 0.126, 0.048], mouth: [-0.09, 0.14, -0.005], gill: [-0.49, 0.19, -0.25, 0.1] },
  17: { eye: [-0.775, 0.17, 0.051], mouth: [-0.11, 0.13, -0.012], gill: [-0.49, 0.21, -0.27, 0.11] },
  19: { eye: [-0.827, 0.13, 0.059], mouth: [-0.16, 0.14, -0.034], gill: [-0.54, 0.24, -0.24, 0.105] },
}
function colour(id, x, y, z, h) {
  let c
  const d = x + 0.011 * noise(21 * x, 17 * y)
  if (id === 1) {
    const f = Math.min(
      Math.abs(d + 0.624 + 0.25 * y * y - 0.105 * y) - 0.13,
      Math.abs(d - 0.064 + 0.57 * y * y + 0.075 * bell(y, 0.11)) - 0.139,
      Math.abs(d - 0.784 + 0.13 * y) - 0.075,
    )
    c = mix(0xce2f07, 0xff7815, 0.51 - 0.28 * h)
    c.lerp(new T.Color(0x19191e), 1 - ease(0.005, 0.032, f))
    c.lerp(new T.Color(0xf6f4df), 1 - ease(-0.012, 0.007, f))
  } else if (id === 10) {
    // C. lunula: dark raccoon mask, ivory moon-shaped stripe behind it,
    // broad dark dorsal cap split by golden oblique bands; not alternating
    // black stripes across the body.
    const mask = Math.abs(d + 0.825 - 0.3 * y)
    c = mix(0xffac0c, 0xffde1d, 0.53 + 0.3 * h)
    const goldenArc =
      1 - ease(0.004, 0.035, Math.abs(y - 0.25 - 0.56 * (x + 0.55) + 0.37 * (x + 0.55) ** 2))
    const goldenArc2 = 1 - ease(0.006, 0.022, Math.abs(y - 0.4 - 0.46 * (x + 0.62) + 0.4 * (x + 0.62) ** 2))
    const cap = ease(-0.033, 0.074, y - 0.11 * x - 0.65 * (x + 0.12) ** 2)
    c.lerp(new T.Color(0x373a31), cap * (1 - 0.88 * Math.max(goldenArc, goldenArc2)))
    const str = Math.sin(50 * (y - 0.045 * x - 0.21 * (x + 0.09) ** 2))
    c.lerp(new T.Color(0x9a7431), 0.57 * ease(0.31, 0.9, str) * (1 - cap) * ease(-0.77, -0.47, x))
    c.lerp(new T.Color(cream), 1 - ease(0.104, 0.133, mask))
    c.lerp(new T.Color(0x23252b), 1 - ease(0.067, 0.091, mask))
    const mark = Math.hypot((d - 0.66 + 0.18 * y) / 0.088, (y + 0.034) / 0.145)
    c.lerp(new T.Color(0xffe87d), 1 - ease(1, 1.26, mark)).lerp(
      new T.Color(0x25242b),
      1 - ease(0.85, 1, mark),
    )
  } else if (id === 17) {
    c = mix(0x253ee3, 0x548bff, 0.62 - 0.45 * h)
    // Palette mark follows the dorsal silhouette, with a closed blue
    // island, then converges on the yellow tail. The cheek stays blue.
    const top = 0.43 - 0.227 * (x + 0.09) ** 2
    const bottom = -0.115 - 0.038 * x + 0.22 * bell(x + 0.65, 0.25)
    const contour = Math.min(top - y, y - bottom)
    const loop = Math.hypot((d - 0.13 + 0.39 * (y - 0.14)) / 0.337, (y - 0.195 + 0.126 * x) / 0.131)
    const palette = ease(-0.014, 0.014, contour) * ease(0.95, 1.07, loop) * ease(-0.87, -0.72, x + 0.34 * y)
    c.lerp(new T.Color(0x10152d), palette)
    c.lerp(new T.Color(0x88a5c2), 0.51 * ease(0.72, 1, -h))
    c.lerp(new T.Color(0xffd819), ease(0.72, 0.95, x - 1.5 * Math.abs(y)))
  } else {
    // Narrow cream pinstripes are wavy and branched rather than regular
    // rings. The head stripe angles are distinct from the torso.
    let a = 11.5 * d + 4.2 * y + 0.64 * Math.sin(8 * y + 3 * x) + 0.213 * noise(23 * x, 26 * y)
    a += 1.08 * bell(x + 0.91, 0.22) * Math.sin(y * 13 - 0.8)
    c = mix(0x210f18, 0x642d24, 0.62 + 0.24 * Math.cos(a) + 0.19 * noise(8 * x, 12 * y))
    const stripes = 1 - ease(0.041, 0.135, Math.abs(Math.sin(a)))
    c.lerp(new T.Color(0xffedd5), stripes)
  }
  return c.multiplyScalar(1 + 0.068 * noise(67 * x + z, 75 * y))
}

const coats = new Map()
function fishCoat(id, section, a, b) {
  if (coats.has(id)) return coats.get(id)
  // Paint UV coordinates at higher resolution than the mesh for crisp
  // pinstripes and palette edges instead of interpolated vertex staircases.
  const w = 1024,
    h = 512,
    ctx = canvas(w, h),
    image = ctx.createImageData(w, h),
    data = image.data
  for (let j = 0; j < h; j++) {
    const ang = tau * (1 - (j + 0.5) / h),
      sy = Math.sin(ang)
    for (let i = 0; i < w; i++) {
      const x = a + ((b - a) * (i + 0.5)) / w,
        [, hi, lo, width] = section(x)
      const y = (hi + lo + (hi - lo) * sy) * 0.5,
        z = Math.abs(width * Math.cos(ang))
      const colourAt = colour(id, x, y, z, sy)
      // A fine overlapping scale texture fades before the eye and mouth.
      // Pigment contrast is deliberately low; scale relief is subtle.
      const kx = x * 62,
        ky = y * 67 + 0.5 * (Math.floor(kx) & 1),
        dx = kx - Math.floor(kx) - 0.5,
        dy = ky - Math.floor(ky) - 0.5
      const scaleLine = 1 - ease(0.02, 0.1, Math.abs(Math.sqrt((dx + 0.14) ** 2 + dy * dy) - 0.52))
      const visible = ease(a + 0.45, a + 0.7, x) * (1 - ease(0.77, 0.94, x))
      colourAt.multiplyScalar(1 + visible * (0.035 - 0.067 * scaleLine))
      colourAt.convertLinearToSRGB()
      const k = (j * w + i) * 4
      data[k] = Math.min(255, Math.max(0, colourAt.r * 255))
      data[k + 1] = Math.min(255, Math.max(0, colourAt.g * 255))
      data[k + 2] = Math.min(255, Math.max(0, colourAt.b * 255))
      data[k + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  const tex = new T.CanvasTexture(ctx.canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  coats.set(id, tex)
  return tex
}

// Side-view contours, gill cover and small mouth are part of the surface,
// so there is no floating plastic "smile". The operculum is a gently
// incised curve with a subtle lip; scale ridges are a fine relief, rather
// than a coarse printed lattice over the eye and lips.
function fishBody(p, id, small) {
  const rows = forms[id],
    section = profile(rows),
    a = rows[0][0],
    b = rows.at(-1)[0],
    {
      eye: [ex, ey, r],
      mouth: [mx, ml, my],
      gill: [gx, gt, gb, gbow],
    } = features[id]
  function relief(x, y) {
    const g = (y - (gt + gb) / 2) / ((gt - gb) / 2)
    const gline = gx + gbow * (1 - g * g)
    const slit = bell(x - gline, 0.012) * ease(-1, -0.82, g) * (1 - ease(0.77, 1, g))
    const mouth =
      ease(a - 0.006, a + 0.018, x) *
      (1 - ease(a + ml * 0.65, a + ml, x)) *
      bell(y - (rows[0][1] + my * ease(a, a + ml, x)), 0.009)
    return { slit, mouth, eye: bell(x - ex, r * 1.35) * bell(y - ey, r * 1.3) }
  }
  function side(x, y) {
    const [, hi, lo, w] = section(x)
    let q = (2 * y - hi - lo) / Math.max(0.0001, hi - lo)
    const { slit, mouth, eye } = relief(x, y)
    return Math.max(0, w * Math.sqrt(Math.max(0, 1 - q * q)) - 0.009 * slit - 0.007 * mouth - 0.018 * eye)
  }
  const countU = small ? 100 : 186,
    countV = small ? 64 : 100
  const shape = patch(
    p,
    countU,
    countV,
    (u, v) => {
      const x = a + (b - a) * u,
        [, hi, lo, w] = section(x),
        ang = tau * v,
        h = Math.sin(ang),
        y = (hi + lo + (hi - lo) * h) * 0.5
      const { slit, mouth, eye } = relief(x, y)
      // Close the last ring onto the caudal web, keeping the peduncle full upstream.
      let z = side(x, y) * Math.sign(Math.cos(ang)) * (1 - ease(b - 0.055, b, x))
      const scale =
        (!small
          ? Math.pow(0.5 + 0.5 * Math.cos(130 * x + 1.4 * Math.cos(104 * y)), 9) *
            Math.pow(0.5 + 0.5 * Math.cos(104 * y), 3)
          : 0) *
        ease(a + 0.5, a + 0.78, x) *
        (1 - ease(0.76, 0.93, x))
      z += 0.0017 * scale * Math.sign(z)
      const c = new T.Color(0xffffff)
      c.multiplyScalar(1 - 0.49 * slit - 0.56 * mouth - 0.17 * eye + 0.07 * scale)
      return [x, y, z, c]
    },
    false,
    { roughness: 0.51, metalness: 0.025, map: fishCoat(id, section, a, b) },
  )
  // The UV seam duplicates vertices, but matching normals prevent a crease.
  const normals = shape.geometry.attributes.normal,
    vec = new T.Vector3()
  for (let i = 0; i <= countU; i++) {
    const j = i * (countV + 1),
      k = j + countV
    vec
      .set(
        normals.getX(j) + normals.getX(k),
        normals.getY(j) + normals.getY(k),
        normals.getZ(j) + normals.getZ(k),
      )
      .normalize()
    normals.setXYZ(j, vec.x, vec.y, vec.z)
    normals.setXYZ(k, vec.x, vec.y, vec.z)
  }
  normals.needsUpdate = true
  // Continuous, dome-shaped eye with a dark pupil embedded in iris color.
  // A single convex surface replaces the former collection of spheres.
  for (const sideSign of [-1, 1]) {
    const z = side(ex, ey),
      slope = (side(ex + 0.008, ey) - side(ex - 0.008, ey)) / 0.016
    const socket = group(p, ex, ey, sideSign * (z + 0.012))
    socket.rotation.y = -sideSign * Math.atan(slope)
    const iris = id === 1 ? 0x96753b : id === 19 ? 0x946b51 : id === 10 ? 0x7d603f : 0x314d73
    patch(
      socket,
      24,
      52,
      (u, v) => {
        const angle = v * tau,
          t = u * pi * 0.5,
          rr = Math.sin(t) * r
        const c = mix(0x090d13, iris, ease(0.44, 0.69, u))
          .lerp(new T.Color(0x53402d), ease(0.89, 1, u))
          .multiplyScalar(1 + 0.09 * noise(21 * v, 6 * u))
        return [rr * Math.cos(angle), rr * Math.sin(angle), sideSign * (0.018 * Math.cos(t)), c]
      },
      true,
      { roughness: 0.23, metalness: 0.02 },
    )
  }
  return { shape, side, section }
}

// Fin rays radiate from an embedded root and stop just beyond the soft web.
function fan(parent, rays, point, paint, opacity = 1) {
  return patch(
    parent,
    rays * 7,
    21,
    (u, v) => {
      const rib = 0.5 + 0.5 * Math.cos(tau * u * rays)
      const [x, y, z] = point(u, v * (1 - 0.02 * (1 - rib) * v ** 3))
      const c = paint(u, v, rib)
      return [x, y, z + 0.003 * rib * v, c.multiplyScalar(0.89 + 0.14 * rib)]
    },
    false,
    { roughness: 0.64, transparent: opacity < 1, opacity, depthWrite: opacity === 1 },
  )
}
export function reefFish(p, id, steps, small) {
  const lion = id === 19,
    tang = id === 17,
    butter = id === 10
  const { side, section } = fishBody(p, id, small)
  const base = lion ? 0x8a3021 : tang ? 0x154aff : butter ? 0xffda10 : 0xff7506
  function web(u, v, rib) {
    if (lion)
      return mix(0x50131c, 0xffedce, rib ** 3 * (0.7 + 0.3 * Math.sin(v * 27)) + 0.21 * ease(0.79, 1, v))
    let c = mix(base, ink, ease(0.62, 0.82, v))
    if (tang) c.lerp(new T.Color(0x498bff), ease(0.9, 0.98, v))
    else c.lerp(new T.Color(cream), 0.66 * ease(0.942, 1, v))
    return c
  }
  fan(
    p,
    19,
    (u, v) => {
      let a = (u - 0.5) * 1.42
      const root = forms[id].at(-1)[0] - 0.09
      const l = (tang ? 0.43 : butter ? 0.37 : lion ? 0.46 : 0.47) * v
      return [
        root + l * (tang ? 1 + 0.16 * a * a : Math.cos(a * 0.91)),
        0.004 + (0.072 + l * (tang ? 1.1 : 0.91)) * Math.sin(a),
        0.022 * Math.sin(4 * v) * Math.sin(a) * v,
      ]
    },
    (u, v, r) => {
      if (lion)
        return mix(0xbda890, 0x553028, ease(0.32, 0.84, Math.sin(26 * v + 1.8 * Math.sin(19 * u))) * r)
      if (tang)
        return mix(
          0xffd916,
          0x15192a,
          Math.max(ease(0.39, 0.49, Math.abs(u - 0.5)), ease(0.89, 0.985, v) * 0.32),
        )
      if (butter) return mix(0xf6cd28, 0x746938, ease(0.76, 0.95, v) * 0.65)
      return web(u, Math.max(v, 1.91 * Math.abs(u - 0.5)), r)
    },
    lion ? 0.67 : 1,
  )
  for (const s of [-1, 1]) {
    // Species-specific dorsal and anal silhouette; their bases are
    // buried into the curved skin, not suspended above it.
    if (!(lion && s === 1)) {
      const dorsal = s === 1
      const keys =
        id === 1
          ? dorsal
            ? [
                [-0.69, 0],
                [-0.52, 0.168],
                [-0.24, 0.152],
                [-0.11, 0.052],
                [0.12, 0.177],
                [0.39, 0.155],
                [0.76, 0.028],
              ]
            : [
                [-0.24, 0],
                [0.04, 0.123],
                [0.42, 0.14],
                [0.76, 0.012],
              ]
          : butter
            ? dorsal
              ? [
                  [-0.54, 0],
                  [-0.32, 0.14],
                  [0.14, 0.18],
                  [0.45, 0.15],
                  [0.76, 0.075],
                  [0.87, 0],
                ]
              : [
                  [-0.28, 0],
                  [0.02, 0.15],
                  [0.44, 0.14],
                  [0.78, 0.04],
                  [0.87, 0],
                ]
            : tang
              ? dorsal
                ? [
                    [-0.63, 0],
                    [-0.38, 0.13],
                    [0.1, 0.143],
                    [0.54, 0.142],
                    [0.78, 0.08],
                    [0.9, 0],
                  ]
                : [
                    [-0.3, 0],
                    [0.11, 0.15],
                    [0.53, 0.153],
                    [0.8, 0.064],
                    [0.9, 0],
                  ]
              : [
                  [-0.3, 0],
                  [0.12, 0.094],
                  [0.45, 0.1],
                  [0.74, 0],
                ]
      const fin = profile(keys)
      fan(
        p,
        dorsal ? 28 : 17,
        (u, v) => {
          const x = keys[0][0] + (keys.at(-1)[0] - keys[0][0]) * u,
            root = section(x)[dorsal ? 1 : 2]
          const h = Math.max(0, fin(x)[1])
          return [
            x + 0.115 * v * Math.sin(pi * u),
            root + s * (-0.028 + v * (h + 0.028)),
            0.009 * Math.sin(u * 5) * v,
          ]
        },
        (u, v, r) => {
          if (butter)
            return mix(0xf0bd21, 0x54472b, ease(0.5, 0.92, v) * 0.64).lerp(
              new T.Color(0xffcb28),
              ease(0.91, 1, v),
            )
          return web(u, v, r)
        },
      )
    }
    const px = lion ? -0.62 : butter ? -0.48 : tang ? -0.5 : -0.45,
      py = lion ? -0.095 : -0.07
    // Start the fan and all its rays under the gill cover. Give the
    // shoulder a short, broad insertion instead of a single floating point.
    const wing = group(p, px, py, s * (side(px, py) - 0.025))
    const rootY = (u) => (u - 0.5) * (lion ? 0.104 : 0.067)
    if (lion) {
      fan(
        wing,
        13,
        (u, v) => {
          const a = -1.83 + u * 3.6
          const len = 0.61 + 0.11 * Math.sin(pi * u)
          return [
            len * v * Math.cos(a) - 0.13 * v * v,
            0.72 * v * Math.sin(a) - 0.13 * v + rootY(u) * (1 - v),
            s * (0.735 * v),
          ]
        },
        (u, v, r) => mix(0x53131d, 0xffe3bd, 0.67 * r ** 3 + 0.2 * ease(0.6, 0.88, Math.sin(26 * v))),
        0.67,
      )
      for (let i = 0; i <= 13; i++) {
        const f = i / 13,
          a = -1.83 + 3.6 * f,
          ln = 1.32 + 0.16 * Math.sin(pi * f)
        line(wing, i % 3 ? 0xe9e1cd : 0xc6a88a, [
          [0, rootY(f), 0, 0.014],
          [0.44 * Math.cos(a) - 0.06, 0.52 * Math.sin(a) - 0.08, s * 0.48, 0.008],
          [ln * Math.cos(a) - 0.28, 1.25 * Math.sin(a) - 0.31, s * (0.96 + 0.14 * Math.sin(a * 3)), 0.001],
        ])
      }
      for (const [x, y, l] of [
        [-0.844, 0.269, 0.218],
        [-1, -0.234, -0.171],
        [-0.944, -0.268, -0.129],
      ]) {
        const z = side(x, y) * s
        line(p, 0xa65338, [
          [x, y, z, 0.027],
          [x + 0.058, y + l * 0.6, z + s * 0.062, 0.019],
          [x + 0.028, y + l, z + s * 0.088, 0.001],
        ])
      }
    } else {
      fan(
        wing,
        13,
        (u, v) => {
          const a = (u - 0.5) * (tang ? 1.68 : 1.92),
            ln = tang ? 0.4 : butter ? 0.35 : 0.32
          return [
            ln * v * Math.cos(a),
            0.24 * v * Math.sin(a) - 0.105 * v + rootY(u) * (1 - v),
            s * (0.244 * v + 0.023 * Math.sin(v * pi)),
          ]
        },
        (u, v, r) =>
          tang
            ? mix(0x213fa0, 0xffd813, ease(0.63, 0.8, v))
            : butter
              ? mix(0xffc624, cream, 0.42 * r)
              : web(u, v, r),
        0.84,
      )
      fan(
        p,
        7,
        (u, v) => [
          -0.38 + 0.21 * u + 0.275 * v,
          section(-0.38 + 0.21 * u)[2] + 0.034 - 0.163 * v * (1 - u * 0.73),
          s * (0.045 + 0.093 * v),
        ],
        web,
      )
    }
    steps.push((t) => {
      wing.rotation.y = s * (lion ? 0.18 : 0.38) * Math.sin(t * (lion ? 1.74 : 5.41))
      wing.rotation.x = 0.128 * s * Math.sin(4 * t)
    })
  }
  if (lion)
    for (let i = 0; i < 13; i++) {
      const x = -0.752 + 0.096 * i,
        y = section(x)[1],
        l = 0.69 - 0.031 * i + 0.055 * Math.sin(0.6 * i),
        d = 0.09 + i * 0.025
      line(p, 0xf4e6cf, [
        [x, y - 0.034, 0, 0.017],
        [x + 0.32 * d, y + 0.53 * l, 0, 0.009],
        [x + d, y + l, 0, 0.001],
      ])
      fan(
        p,
        3,
        (u, v) => [
          x + 0.099 * u + d * v * 0.46,
          y - 0.047 + l * v * (0.56 - 0.163 * Math.sin(u * pi)),
          0.003,
        ],
        web,
        0.79,
      )
    }
}
