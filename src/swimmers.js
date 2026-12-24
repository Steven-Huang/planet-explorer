import * as T from 'three'
import { group, ball, tau, pi } from './util'
import { profile, noise, bell, ease } from './dromedary-coat'
import { hull, patch, eyes, mix, line, scales } from './marine-shapes'

// Flex a foil along its span. The distal part lags behind the power stroke.
// Preserve rest positions separately so pausing and resuming cannot cause drift.
function flex(surface, steps, side, speed, angle, offset, lag, twist) {
  const g = surface.geometry,
    { position: p, uv } = g.attributes,
    rest = p.array.slice()
  steps.push((t) => {
    let prev = -1,
      c,
      s
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i)
      if (prev !== u) {
        const a = ease(0, 0.18, u) * (offset + angle * Math.sin(speed * t - u * lag))
        c = Math.cos(a)
        s = Math.sin(a)
        prev = u
      }
      const y = rest[3 * i + 1] + twist * Math.sin(speed * t - 1.7 * u + 1.5) * u * (uv.getY(i) - 0.5),
        z = rest[3 * i + 2] * side
      p.setY(i, c * y + s * z)
      p.setZ(i, side * (c * z - s * y))
    }
    p.needsUpdate = true
    g.computeVertexNormals()
  })
}
// Anatomical profile detail: add small surface relief rather than independent
// spheres or floating strokes. Work on bind coordinates before rigging.
function relieve(surface, fn) {
  const g = surface.geometry,
    p = g.attributes.position,
    n = g.attributes.normal
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      h = fn(x, y, z, i)
    p.setXYZ(i, x + h * n.getX(i), y + h * n.getY(i), z + h * n.getZ(i))
  }
  p.needsUpdate = true
  g.computeVertexNormals()
}
function recessedEye(parent, x, y, z, r, iris, tilt = 0.15) {
  for (const side of [-1, 1]) {
    const a = group(parent, x, y, side * z)
    a.rotation.y = -side * tilt
    const globe = ball(
      a,
      new T.MeshStandardMaterial({ color: iris, roughness: 0.38 }),
      0,
      0,
      -side * 0.013,
      r * 0.9,
      r * 0.72,
      r * 0.45,
    )
    ball(
      a,
      new T.MeshStandardMaterial({ color: 0x121514, roughness: 0.17 }),
      -0.007,
      0.002,
      side * 0.012,
      r * 0.65,
      r * 0.58,
      r * 0.39,
    )
    line(
      a,
      0x2b2822,
      [
        [-r * 0.96, -r * 0.07, side * 0.006, 0.006],
        [-r * 0.64, r * 0.48, side * 0.012, 0.004],
        [r * 0.1, r * 0.63, side * 0.013, 0.0045],
        [r * 0.79, r * 0.29, side * 0.012, 0.004],
        [r * 0.93, -r * 0.11, side * 0.005, 0.004],
      ],
      16,
    )
    line(
      a,
      0x82766a,
      [
        [-r * 0.94, -r * 0.06, side * 0.005, 0.004],
        [-r * 0.31, -r * 0.5, side * 0.009, 0.003],
        [r * 0.7, -r * 0.38, side * 0.008, 0.003],
      ],
      12,
    )
  }
}
export function turtle(p, steps) {
  const ivory = 0xd4c5a6,
    earth = 0x473d37
  const rows = [
    [-0.9, 0.003, 0.003, 0],
    [-0.84, 0.132, -0.121, 0.28],
    [-0.68, 0.29, -0.184, 0.477],
    [-0.37, 0.43, -0.245, 0.67],
    [0.02, 0.465, -0.258, 0.724],
    [0.39, 0.416, -0.238, 0.667],
    [0.79, 0.281, -0.159, 0.494],
    [1.04, 0.146, -0.063, 0.289],
    [1.195, 0.037, 0.007, 0.097],
    [1.232, 0.022, 0.022, 0],
  ]
  const section = profile(rows)
  function carapace(x, h, side) {
    const a = Math.acos(h),
      u = (x + 0.02) / 1.09,
      band = a / 1.84
    const seam = 0.275 + 0.04 * Math.cos(13 * u)
    const part = band < seam ? 0 : band < 0.8 ? 1 : 2
    const cell = (u + 0.09 * band ** 2) * [2.48, 2.1, 5.66][part] + [0.52, 0.09, 0.48][part]
    const f = cell - Math.floor(cell) - 0.5
    const distance = Math.min(0.5 - Math.abs(f), Math.abs(band - seam) * 2, Math.abs(band - 0.8) * 2)
    const grain = noise(x * 24, a * 14) + 0.32 * noise(x * 75, a * 52)
    const star = Math.atan2(band - [0.12, 0.51, 0.89][part], 0.42 * f)
    const growth = Math.sin(35 * Math.hypot(f, band - [0.13, 0.52, 0.88][part]) + 2.4 * grain)
    const c = mix(
      0x27151b,
      0xb86741,
      0.45 + 0.18 * Math.sin(16 * star + grain * 2) + 0.53 * grain + 0.13 * growth,
    )
    c.lerp(new T.Color(0xf1b88b), 0.81 * (1 - ease(0.003, 0.021, distance)))
    c.lerp(new T.Color(ivory), ease(0.965, 1.05, band))
    return { c, distance, growth }
  }
  const shell = hull(p, rows, (x, y, z, h) => carapace(x, h, z).c, 212, 132)
  shell.shape.material.roughness = 0.56
  relieve(shell.shape, (x, y, z) => {
    const [, hi, lo] = section(x),
      h = T.MathUtils.clamp((2 * y - hi - lo) / Math.max(0.02, hi - lo), -1, 1)
    const { distance, growth } = carapace(x, h, z)
    return (
      (h > -0.18 ? -0.007 * (1 - ease(0, 0.032, distance)) + 0.0014 * growth : 0) *
      ease(0.003, 0.11, hi - lo)
    )
  })
  // The plastron and carapace meet at a narrow, dark, tapered seam, without the old floating yellow tube.
  for (const s of [-1, 1]) {
    const rim = []
    for (let j = 0; j <= 64; j++) {
      const x = -0.873 + (j * 2.09) / 64,
        [, hi, lo, w] = section(x)
      rim.push([
        x,
        (hi + lo) * 0.5 - 0.12 * (hi - lo),
        s * w * 0.963,
        0.009 * Math.sin((pi * j) / 64) ** 0.45,
      ])
    }
    line(p, 0x847259, rim, 72)
  }
  const skin = (x, y, z, h) => {
    const cheek = ease(-1.52, -1.37, x) * (1 - ease(-1.13, -0.99, x))
    const longitudinal = x * 10 + 12 * Math.max(0, x + 1.12),
      angular = Math.acos(h) * (3.5 + 2.6 * (1 - cheek))
    let c = scales(longitudinal + noise(x * 12, z * 10) * 0.15, angular, 0x241a23, 0xf3dfcb)
    c.lerp(new T.Color(0x726452), 0.15 * noise(31 * x, 19 * y) + 0.23)
    return c
      .lerp(new T.Color(ivory), ease(0.02, 0.62, -h) * 0.86)
      .multiplyScalar(0.93 + 0.24 * noise(48 * x, 55 * y))
  }
  // Broad blunt beak with hard hooked edge, flattened oval head, then a short thick annulated neck.
  const head = hull(
    p,
    [
      [-1.591, -0.012, -0.012, 0],
      [-1.565, 0.059, -0.065, 0.064],
      [-1.517, 0.13, -0.09, 0.125],
      [-1.45, 0.182, -0.12, 0.167],
      [-1.35, 0.223, -0.158, 0.186],
      [-1.226, 0.194, -0.159, 0.171],
      [-1.105, 0.124, -0.153, 0.146],
      [-0.988, 0.084, -0.176, 0.161],
      [-0.8, 0.103, -0.188, 0.203],
      [-0.58, 0.02, -0.08, 0.105],
      [-0.49, -0.03, -0.03, 0],
    ],
    (x, y, z, h) => {
      const c = skin(x, y, z, h)
      return c.lerp(new T.Color(0x867a62), 0.76 * (1 - ease(-1.55, -1.44, x)) * (1 - ease(0.1, 0.32, h)))
    },
    230,
    170,
  )
  relieve(
    head.shape,
    (x, y, z) =>
      0.003 * noise(34 * x, 40 * y + 19 * z) + 0.002 * ease(-1.15, -0.99, x) * Math.sin(83 * x + 4 * y),
  )
  recessedEye(p, -1.43, 0.068, head.side(-1.43, 0.068), 0.051, 0x514435, 0.3)
  for (const s of [-1, 1]) {
    const pts = [
      [-1.577, -0.014],
      [-1.537, -0.032],
      [-1.465, -0.057],
      [-1.385, -0.068],
      [-1.3, -0.027],
    ]
    line(
      p,
      0x3e362d,
      pts.map(([x, y], i) => [x, y, s * (head.side(x, y) + 0.001), i === 4 ? 0.001 : 0.0055]),
    )
    line(
      p,
      0xa89a81,
      pts.map(([x, y], i) => [
        x,
        y - 0.013,
        s * (head.side(x, y - 0.013) + 0.001),
        i === 4 ? 0.001 : 0.006,
      ]),
    )
    ball(p, 0x45382a, -1.551, 0.044, s * 0.056, 0.012, 0.007, 0.006)
    for (const front of [true, false]) {
      const root = group(p, front ? -0.67 : 0.76, -0.112, s * (front ? 0.37 : 0.24))
      const rows = profile(
        front
          ? [
              [0, 0.095, 0.131, 0.06],
              [0.13, -0.114, 0.222, 0.073],
              [0.29, -0.209, 0.221, 0.057],
              [0.49, -0.159, 0.179, 0.043],
              [0.72, 0.01, 0.126, 0.029],
              [0.9, 0.244, 0.063, 0.015],
              [1, 0.406, 0, 0.001],
            ]
          : [
              [0, -0.083, 0.11, 0.045],
              [0.27, 0.127, 0.189, 0.046],
              [0.66, 0.276, 0.186, 0.025],
              [0.88, 0.395, 0.105, 0.012],
              [1, 0.462, 0, 0],
            ],
      )
      const foil = patch(
        root,
        96,
        62,
        (u, v) => {
          const a = tau * v,
            [, cx, w, h] = rows(u),
            x = cx + w * Math.cos(a),
            // The first ring sits behind the rim, while the exposed paddle
            // retains its full reach and stroke.
            buried = 1 - ease(0, 0.21, u),
            y = h * Math.sin(a) - 0.105 * u - 0.032 * u * u + 0.065 * buried,
            z = s * (u * (front ? 1.23 : 0.55) - buried * (front ? 0.135 : 0.064))
          const c = scales(x * 16 + noise(x * 24, u * 10) * 0.17, u * (front ? 18 : 11), 0x403332, 0xd0c4af)
          return [x, y, z, c.lerp(new T.Color(ivory), ease(0.03, 0.57, -Math.sin(a)) * 0.84)]
        },
        true,
        { roughness: 0.67 },
      )
      relieve(foil, (x, y, z) => 0.0018 * noise(39 * x, 37 * z))
      flex(foil, steps, s, front ? 2.12 : 1.98, front ? 0.58 : 0.16, -0.18, 1.1, front ? 0.038 : 0.012)
    }
  }
}
export function penguin(p, steps) {
  const dark = 0x20242c,
    snow = 0xe8e4df
  // Curved bill with tapered lower edge, forehead continuous into short neck,
  // a deep breast and fuller belly followed by slim, tapered rump.
  const { side, shape } = hull(
    p,
    [
      [-1.58, -0.002, -0.008, 0],
      [-1.54, 0.043, -0.045, 0.027],
      [-1.4, 0.095, -0.018, 0.045],
      [-1.275, 0.133, -0.038, 0.067],
      [-1.16, 0.187, -0.079, 0.106],
      [-1.05, 0.262, -0.148, 0.167],
      [-0.93, 0.286, -0.192, 0.201],
      [-0.76, 0.267, -0.199, 0.188],
      [-0.58, 0.226, -0.249, 0.225],
      [-0.25, 0.318, -0.359, 0.314],
      [0.19, 0.366, -0.381, 0.354],
      [0.59, 0.293, -0.302, 0.258],
      [0.92, 0.147, -0.193, 0.137],
      [1.11, 0.071, -0.097, 0.077],
      [1.22, 0.009, -0.045, 0.029],
      [1.35, -0.031, -0.031, 0],
    ],
    (x, y, z, h) => {
      const arc = Math.acos(h),
        grain = noise(x * 125, arc * 68),
        barb = 0.5 + 0.5 * Math.cos(142 * x + 25 * arc + 1.4 * noise(x * 14, arc * 11))
      if (x < -1.175 + 0.031 * h) {
        // Emperor's orange-red stripe follows lower mandible only.
        const lip = ease(0.35, 0.66, -h) * ease(-1.571, -1.496, x) * (1 - ease(-1.2, -1.16, x))
        return mix(0x161b23, 0xf78e5e, lip * 0.94).multiplyScalar(0.96 + 0.16 * grain)
      }
      const earx = x + 0.67 + 0.22 * y,
        eary = y + 0.064 + 0.3 * (x + 0.6)
      const lobe = ease(
        0.26,
        0.47,
        bell(earx + 0.031 * bell(eary, 0.09), 0.123 - 0.041 * ease(0, 0.117, eary)) * bell(eary, 0.147),
      )
      const boundary = -0.058 - 0.25 * bell(x + 0.67, 0.215) + 0.04 * Math.cos(3 * x) - 0.052 * x
      const white = ease(-0.014, 0.012, boundary - y + 0.008 * grain) * ease(-0.79, -0.49, x)
      const c = mix(dark, 0x454b57, 0.37 * ease(-0.23, 0.66, h) * ease(-0.9, -0.47, x)).lerp(
        new T.Color(snow),
        white,
      )
      c.lerp(new T.Color(0xffda74), Math.max(lobe, 0.87 * white * bell(x + 0.55, 0.225)))
      return c.multiplyScalar(0.96 + 0.14 * grain + 0.027 * barb)
    },
    246,
    108,
  )
  shape.material.roughness = 0.8
  relieve(
    shape,
    (x, y, z) =>
      ease(-1.15, -0.98, x) *
      (0.0017 * noise(x * 97, z * 120 + y * 60) + 0.001 * noise(x * 193, y * 198 + z * 185)),
  )
  recessedEye(p, -1.035, 0.076, side(-1.035, 0.076), 0.034, 0x352e2b, 0.15)
  for (const s of [-1, 1]) {
    const lip = [
      [-1.564, -0.008],
      [-1.5, 0.014],
      [-1.4, 0.027],
      [-1.275, 0.034],
      [-1.196, 0.042],
    ]
    line(
      p,
      0x27232a,
      lip.map(([x, y], i) => [x, y, s * (side(x, y) + 0.001), i === 4 ? 0.001 : 0.0032]),
    )
    const wing = group(p, -0.414, 0.015, s * 0.227)
    // Flipper leading edge sweeps gently out from the shoulder; slim tapered
    // trailing edge with rounded end, rather than the old spear-like wing.
    const rows = profile([
      [0, -0.013, 0.103, 0.048],
      [0.16, 0.048, 0.17, 0.05],
      [0.37, 0.129, 0.193, 0.041],
      [0.63, 0.284, 0.158, 0.024],
      [0.83, 0.485, 0.097, 0.014],
      [0.95, 0.625, 0.045, 0.006],
      [1, 0.693, 0, 0],
    ])
    const foil = patch(
      wing,
      72,
      42,
      (u, v) => {
        const [, x, w, h] = rows(u),
          a = v * tau,
          white = ease(0.38, 0.63, -Math.sin(a))
        const c = mix(dark, snow, white * 0.94)
        return [
          x + w * Math.cos(a),
          h * Math.sin(a) + 0.02 * u,
          s * (u * 0.82 - 0.055 * (1 - ease(0, 0.16, u))),
          c.multiplyScalar(0.98 + 0.105 * noise(u * 54, a * 36)),
        ]
      },
      true,
      { roughness: 0.77 },
    )
    flex(foil, steps, s, 3.98, 0.69, -0.115, 0.87, 0.025)
    const foot = group(p, 0.985, -0.081, s * 0.052)
    // Webbing lies between the three tapered toes.
    patch(
      foot,
      36,
      28,
      (u, v) => [
        0.264 * u + 0.045 * u * Math.cos(v * 3 * tau),
        -0.077 * u - 0.021 * Math.sin(v * pi),
        s * (v - 0.5) * (0.078 + 0.124 * u),
        mix(dark, 0x484048, 0.25 + 0.13 * Math.cos(v * 3 * tau)),
      ],
      false,
      { roughness: 0.83 },
    )
    for (let j = -1; j < 2; j++)
      line(
        foot,
        0x373438,
        [
          [0, 0, j * 0.03, 0.024],
          [0.14, -0.043, j * 0.068, 0.02],
          [0.247, -0.067, j * 0.087, 0.011],
          [0.291, -0.079, j * 0.103, 0.002],
        ],
        18,
      )
  }
}
export function manta(p, steps) {
  const dark = 0x151e29,
    light = 0xdedfd8
  // One surface traverses the left wing, thick body, and right wing. The
  // longitudinal stations describe chords, not two intersecting ellipsoids.
  const rows = profile([
    [0, -0.96, 0.865, 0.248],
    [0.1, -0.964, 0.758, 0.238],
    [0.22, -0.846, 0.624, 0.194],
    [0.38, -0.552, 0.49, 0.121],
    [0.59, -0.11, 0.52, 0.067],
    [0.8, 0.302, 0.638, 0.033],
    [0.94, 0.62, 0.744, 0.014],
    [1, 0.775, 0.781, 0.001],
  ])
  const span = 2.03
  const surf = patch(
    p,
    180,
    112,
    (u, v) => {
      const signed = 2 * u - 1,
        f = Math.abs(signed),
        [, lo, hi, w] = rows(f),
        a = tau * v,
        ca = Math.cos(a),
        h = Math.sin(a)
      let x = (lo + hi + (hi - lo) * ca) * 0.5,
        y = w * h + 0.035 * f * f,
        z = signed * span
      // A broad and slightly recessed terminal mouth, defined in the central
      // anterior margin. Lips curve upward/downward instead of a black sphere.
      const oral = bell(signed, 0.13) * (1 - ease(-0.97, -0.86, x))
      x += 0.054 * oral * bell(h, 0.29)
      y += 0.025 * oral * Math.sign(h) * ease(0.045, 0.25, Math.abs(h))
      const shoulder =
        bell(x + 0.41 - 0.38 * f, 0.12 + 0.16 * f) * ease(0.078, 0.18, f) * (1 - ease(0.32, 0.6, f))
      let c = mix(dark, 0x465562, 0.26 + 0.27 * noise(x * 7, f * 12))
      c.lerp(new T.Color(0xcbd3d3), 0.35 * ease(0.3, 0.83, shoulder) * ease(0.0, 0.32, h))
      c.lerp(new T.Color(light), ease(0.05, 0.46, -h))
      c.lerp(new T.Color(0x4d5153), 0.52 * ease(0.67, 0.98, f) * ease(0.1, 0.5, -h))
      c.lerp(new T.Color(0x16202a), 0.98 * oral * bell(h, 0.28))
      return [x, y, z, c.multiplyScalar(0.96 + 0.105 * noise(x * 56, f * 88))]
    },
    true,
    { roughness: 0.66 },
  )
  const g = surf.geometry,
    { position: pos, uv } = g.attributes,
    bind = pos.array.slice()
  steps.push((t) => {
    for (let i = 0; i < pos.count; i++) {
      const z = bind[3 * i + 2],
        f = Math.abs(z) / span
      // Keep the head, eyes, gill slits and rolled lobes on the stable centre disc.
      const theta = 0.68 * ease(0.29, 0.96, f) * Math.sin(1.75 * t - 1.63 * f) - 0.1 * ease(0.35, 1, f)
      const y = bind[3 * i + 1],
        r = Math.abs(z),
        base = 0.07
      pos.setY(i, y * Math.cos(theta) + (r - base) * Math.sin(theta))
      pos.setZ(i, Math.sign(z) * (base + (r - base) * Math.cos(theta) - y * Math.sin(theta)))
    }
    pos.needsUpdate = true
    g.computeVertexNormals()
  })
  // Curled cephalic lobes are soft rolled paddles, continuous into the
  // lateral margin of the head. Fine dark lip and gill grooves follow the skin.
  for (const s of [-1, 1]) {
    const horn = patch(
      p,
      51,
      34,
      (u, v) => {
        const a = (v - 0.42) * 3.82,
          rad = 0.102 * (1 - 0.34 * u) * (0.98 - 0.58 * ease(0.76, 1, u))
        return [
          -0.765 - 0.465 * u - 0.025 * u * Math.cos(a),
          -0.011 + 0.08 * u + rad * Math.sin(a) - 0.115 * Math.sin(pi * u),
          s * (0.365 - 0.07 * u + rad * Math.cos(a)),
          mix(dark, 0x949c9d, 0.43 * ease(0.19, 0.68, -Math.sin(a))),
        ]
      },
      false,
      { roughness: 0.72 },
    )
    const hp = horn.geometry.attributes.position,
      ref = hp.array.slice()
    steps.push((t) => {
      for (let i = 0; i < hp.count; i++) {
        const u = horn.geometry.attributes.uv.getX(i)
        hp.setY(i, ref[3 * i + 1] + 0.02 * u * u * Math.sin(1.75 * t - 1.1))
      }
      hp.needsUpdate = true
      horn.geometry.computeVertexNormals()
    })
    for (let i = 0; i < 5; i++) {
      const x = -0.56 + i * 0.123
      const path = []
      for (let k = 0; k < 11; k++) {
        const u = k / 10,
          z = 0.093 + 0.41 * u,
          f = z / span,
          [, lo, hi, w] = rows(f),
          v = T.MathUtils.clamp((2 * (x - 0.022 * Math.sin(pi * u)) - lo - hi) / (hi - lo), -1, 1)
        path.push([
          x - 0.022 * Math.sin(pi * u),
          -0.004 - w * Math.sqrt(1 - v * v) + 0.035 * f * f,
          s * z,
          0.007 * Math.sin(pi * u) ** 0.45,
        ])
      }
      line(p, 0x454846, path, 22)
    }
  }
  // Sample the leading edge at eye height so the eyelids meet the disc.
  const eyeZ = 0.53, eyeY = 0.057, f = eyeZ / span
  const [, front, back, halfDepth] = rows(f)
  const edge = Math.sqrt(1 - ((eyeY - 0.035 * f * f) / halfDepth) ** 2)
  recessedEye(p, front + (back - front) * (1 - edge) / 2, eyeY, eyeZ, 0.04, 0x414a45, 0.87)
  // Mouth lips are not a floating capsule; upper and lower meet at the
  // corners and are embedded into the aperture.
  const mouth = []
  for (let k = 0; k <= 28; k++) {
    const u = k / 28,
      z = (2 * u - 1) * 0.318,
      f = Math.abs(z) / span,
      edge = rows(f)[1]
    mouth.push([edge + 0.022, 0.002 - 0.028 * Math.sin(pi * u), z, 0.004 + 0.009 * Math.sin(pi * u)])
  }
  line(p, 0x2d343b, mouth, 42)
  const tail = profile([
    [0, 0.08],
    [0.16, 0.054],
    [0.38, 0.025],
    [0.72, 0.009],
    [1, 0],
  ])
  patch(
    p,
    78,
    24,
    (u, v) => {
      const a = v * tau,
        r = tail(u)[1]
      return [
        0.67 + 1.76 * u,
        0.02 + 0.05 * Math.sin(pi * u) + r * Math.sin(a),
        0.075 * u * u + r * Math.cos(a),
        new T.Color(dark),
      ]
    },
    true,
    { roughness: 0.68 },
  )
  patch(
    p,
    36,
    22,
    (u, v) => {
      const a = v * tau,
        amp = 0.028 * Math.sin(pi * u),
        x = 0.405 + 0.425 * u,
        [, lo, hi, depth] = rows(0),
        skin = depth * Math.sqrt(1 - ((2 * x - lo - hi) / (hi - lo)) ** 2),
        h = 0.179 * Math.sin(pi * u) ** 0.74
      return [
        x,
        skin - 0.026 + h * (0.5 + 0.5 * Math.sin(a)),
        amp * Math.cos(a),
        new T.Color(dark),
      ]
    },
    true,
    { roughness: 0.69 },
  )
}
export function eel(p, steps) {
  const paint = (x, y, z, h) => {
    const m = noise(x * 13, y * 16 + z * 5) + 0.6 * noise(x * 63, y * 49) + 0.22 * noise(x * 153, y * 129)
    return mix(0x2b341d, 0x899039, 0.42 + 0.39 * m).lerp(new T.Color(0xbca36a), 0.56 * ease(0.05, 0.92, -h))
  }
  // Green moray: gently increasing cranial depth behind the eye, taper
  // through a thick neck into a long muscular trunk, not a bulb behind
  // narrow jaws. The upper lip is sculpted as part of the skull.
  const body = hull(
    p,
    [
      [-1.776, 0.039, 0.035, 0],
      [-1.723, 0.093, 0.017, 0.076],
      [-1.562, 0.154, -0.002, 0.127],
      [-1.402, 0.194, -0.009, 0.151],
      [-1.246, 0.237, -0.035, 0.177],
      [-1.1, 0.279, -0.11, 0.195],
      [-0.886, 0.292, -0.169, 0.202],
      [-0.56, 0.268, -0.182, 0.19],
      [-0.09, 0.243, -0.178, 0.162],
      [0.47, 0.197, -0.145, 0.123],
      [1.21, 0.133, -0.091, 0.079],
      [1.68, 0.075, -0.047, 0.038],
      [1.97, 0.004, 0.004, 0],
    ],
    (x, y, z, h) => {
      const lip = bell(y - 0.013, 0.024) * (1 - ease(-1.25, -1.12, x))
      const c = paint(x, y, z, h)
      return c.lerp(new T.Color(0x736445), 0.3 * lip)
    },
    260,
    96,
  )
  body.shape.material.roughness = 0.43
  relieve(body.shape, (x, y, z) => 0.0015 * noise(78 * x, 70 * y + 56 * z))
  recessedEye(p, -1.453, 0.117, body.side(-1.453, 0.117), 0.038, 0x6d7865, 0.16)
  // Lower jaw articulates at its posterior corner, with a broad tapered
  // lip, meeting the upper jaw at rest. Inner mouth recess is dark.
  const jaw = group(p, -1.17, -0.032, 0)
  const mandible = hull(
    jaw,
    [
      [-0.595, 0.057, 0.053, 0],
      [-0.548, 0.049, -0.013, 0.074],
      [-0.437, 0.045, -0.057, 0.111],
      [-0.294, 0.05, -0.082, 0.136],
      [-0.15, 0.047, -0.092, 0.15],
      [0.022, 0.032, -0.132, 0.17],
      [0.169, 0.015, -0.139, 0.139],
      [0.25, -0.055, -0.055, 0],
    ],
    (x, y, z, h) => {
      if (h > 0.49) return mix(0x3b3030, 0x94826c, ease(0.68, 1, h) * 0.28)
      return paint(x - 1.17, y - 0.03, z, h)
    },
    120,
    70,
  )
  mandible.shape.material.roughness = 0.57
  for (const s of [-1, 1]) {
    // Anterior tubular nostrils are short and slender; posterior openings
    // near the eye are pits, not protruding knobs.
    line(
      p,
      0x758147,
      [
        [-1.7, 0.073, s * 0.06, 0.009],
        [-1.728, 0.088, s * 0.054, 0.007],
        [-1.736, 0.095, s * 0.053, 0.006],
      ],
      10,
    )
    ball(p, 0x343c25, -1.736, 0.095, s * 0.053, 0.006, 0.004, 0.006)
    ball(p, 0x3b482a, -1.499, 0.141, s * 0.127, 0.006, 0.005, 0.004)
    const gill = []
    for (let i = 0; i <= 12; i++) {
      const u = i / 12,
        x = -0.929 + 0.028 * Math.sin(pi * u),
        y = 0.022 - 0.102 * u
      gill.push([x, y, s * (body.side(x, y) + 0.001), 0.002 + 0.0035 * Math.sin(pi * u)])
    }
    line(p, 0x344029, gill, 20)
    const lip = []
    for (let j = 0; j <= 18; j++) {
      const x = -1.762 + (0.57 * j) / 18,
        y = 0.032 - (0.044 * j) / 18
      lip.push([x, y, s * (body.side(x, y) + 0.001), 0.004 * Math.sin((pi * j) / 18) ** 0.45])
    }
    line(p, 0x4d4c32, lip, 28)
    // Small inward-pointing teeth mostly hidden by the lips while breathing.
    // Their bases use the inner beam, not the external side of the jaws.
    for (let j = 0; j < 10; j++) {
      const x = -1.704 + j * 0.044,
        z = s * (body.side(x, 0.033) * 0.78),
        len = 0.014 + 0.013 * (0.5 + 0.5 * Math.cos(j * 1.83))
      line(
        p,
        0xddcfab,
        [
          [x, 0.032, z, 0.008],
          [x + 0.009, 0.02, z, 0.006],
          [x + 0.016, 0.02 - len, z * 0.96, 0.001],
        ],
        8,
      )
      const local = x + 1.17,
        zz = s * mandible.side(local, 0.028) * 0.78
      line(
        jaw,
        0xceb88f,
        [
          [local, 0.029, zz, 0.007],
          [local + 0.01, 0.039 + len * 0.36, zz * 0.94, 0.001],
        ],
        8,
      )
    }
  }
  // Long thin dorsal and anal fins taper to the caudal region. Both follow
  // the same body deformation in animals.js, keeping their roots attached.
  for (const s of [-1, 1]) {
    const start = s === 1 ? -1.1 : 0.31,
      end = 1.965
    patch(
      p,
      150,
      15,
      (u, v) => {
        const x = start + (end - start) * u,
          [, hi, lo] = body.section(x),
          h0 = s === 1 ? hi : lo,
          h = 0.071 * Math.sin(pi * u) ** 0.58 * (s === 1 ? 1 : 0.65)
        const y = h0 + s * (h * v - 0.016 * (1 - v))
        return [
          x + 0.017 * v,
          y,
          0.007 * Math.sin(pi * u) * Math.sin(42 * u) * v,
          paint(x, y, 0, 0).lerp(new T.Color(0x5e6633), 0.16 * v),
        ]
      },
      false,
      { roughness: 0.57 },
    )
  }
  steps.push((t) => (jaw.rotation.z = 0.037 + 0.039 * Math.sin(t * 2.25)))
}
