import * as T from 'three'
import { group, mesh, ball, tau, pi, V } from './util'
import { patch, mix, line, eyes } from './marine-shapes'
import { noise, ease, bell, profile } from './dromedary-coat'

export function seahorse(p, steps) {
  // From the down-turned snout through the neck and breast to the coiled tail.
  // Radii are in the local tangent frame: the throat is not a separate oval.
  const rows = [
    [-0.89, 0.43, 0.056, 0.052],
    [-0.85, 0.454, 0.059, 0.057],
    [-0.7, 0.517, 0.043, 0.047],
    [-0.55, 0.581, 0.06, 0.062],
    [-0.44, 0.653, 0.098, 0.093],
    [-0.336, 0.717, 0.141, 0.129],
    [-0.216, 0.733, 0.145, 0.137],
    [-0.108, 0.658, 0.112, 0.11],
    [-0.085, 0.497, 0.102, 0.098],
    [-0.105, 0.304, 0.143, 0.119],
    [-0.12, 0.116, 0.201, 0.151],
    [-0.104, -0.079, 0.223, 0.156],
    [-0.066, -0.255, 0.193, 0.143],
    [0.023, -0.41, 0.146, 0.12],
    [0.129, -0.539, 0.109, 0.093],
    [0.223, -0.659, 0.081, 0.067],
    [0.278, -0.785, 0.061, 0.051],
    [0.271, -0.891, 0.052, 0.045],
    [0.203, -0.961, 0.043, 0.039],
    [0.098, -0.985, 0.034, 0.03],
    [0.012, -0.95, 0.029, 0.025],
    [-0.03, -0.877, 0.023, 0.02],
    [-0.005, -0.815, 0.017, 0.015],
    [0.052, -0.795, 0.012, 0.01],
    [0.091, -0.826, 0.007, 0.006],
    [0.084, -0.865, 0.002, 0.002],
  ]
  const centre = new T.CatmullRomCurve3(
      rows.map((r) => V(r[0], r[1], 0)),
      false,
      'centripetal',
    ),
    radius = profile(rows.map((r, i) => [i / (rows.length - 1), r[2], r[3]]))
  const skin = patch(
    p,
    364,
    80,
    (u, v) => {
      const b = centre.getPoint(u),
        tan = centre.getTangent(u),
        [, rh, rw] = radius(u),
        a = v * tau,
        bone = ease(0.241, 0.36, u) * (1 - ease(0.83, 0.98, u)),
        rib = (0.5 + 0.5 * Math.cos(tau * (u * 27 + 0.085 * Math.cos(4 * a)))) ** 6,
        rail = (0.5 + 0.5 * Math.cos(6 * a + 0.29 * Math.sin(29 * u))) ** 6,
        n = noise(u * 49, 7 * Math.cos(a) + 3 * Math.sin(a)),
        relief = 1 + bone * (0.062 * rib + 0.061 * rail + 0.158 * rib * rail) + 0.025 * n,
        brow = 0.031 * bell(u - 0.222, 0.046) * Math.max(0, Math.sin(a)) ** 4,
        c = mix(
          0x8b3323,
          0xf17130,
          0.48 + 0.77 * n + 0.26 * rail - 0.24 * bone * rib + 0.14 * noise(u * 113, 23 * Math.sin(a)),
        )
      const flecks = noise(u * 112, 22 * Math.cos(a) + 14 * Math.sin(a))
      c.lerp(new T.Color(0xffc284), 0.813 * ease(0.236, 0.45, flecks))
      return [
        b.x - tan.y * (rh * relief + brow) * Math.sin(a),
        b.y + tan.x * (rh * relief + brow) * Math.sin(a),
        rw * relief * Math.cos(a),
        c,
      ]
    },
    true,
    { roughness: 0.76 },
  )
  eyes(p, -0.35, 0.727, 0.119, 0.036, 0xc77535, 0.18, 0.82)
  for (const s of [-1, 1]) {
    line(
      p,
      0x97603c,
      [
        [-0.445, 0.637, s * 0.083, 0.004],
        [-0.401, 0.604, s * 0.108, 0.006],
        [-0.29, 0.605, s * 0.105, 0.001],
      ],
      18,
    )
    // Two translucent, fan-shaped pectorals behind the opercula.
    const g = group(p, -0.104, 0.568, s * 0.078)
    patch(
      g,
      18,
      13,
      (u, v) => [
        v * (0.084 + 0.032 * Math.sin(pi * u)),
        v * 0.06 * (u - 0.52),
        s * v * 0.044,
        mix(0x9b693f, 0xf8cb8f, 0.45 + 0.29 * Math.cos(u * 10 * pi)),
      ],
      false,
      { transparent: true, opacity: 0.46, depthWrite: false },
    )
    steps.push((t) => {
      g.rotation.y = s * 0.32 * Math.sin(t * 24)
    })
  }
  line(
    p,
    0x7c432f,
    [
      [-0.89, 0.428, -0.047, 0.004],
      [-0.904, 0.411, 0, 0.011],
      [-0.89, 0.428, 0.047, 0.004],
    ],
    16,
  )
  // The coronet is a low angular ridge continuous with the top of the head.
  patch(
    p,
    40,
    24,
    (u, v) => {
      const a = tau * v,
        r = (1 - u) * 0.086
      return [
        -0.228 + r * Math.cos(a),
        0.848 + 0.091 * u + 0.039 * Math.sin(5 * a) * Math.sin(u * pi),
        r * Math.sin(a),
        mix(0xa45c30, 0xe79750, u),
      ]
    },
    true,
  )
  const fin = group(p, 0.064, 0.052, 0)
  patch(
    fin,
    56,
    22,
    (u, v) => [
      0.167 * Math.sin(pi * u) ** 0.64 * v - 0.055 * (1 - v) * (1 - ease(0, 0.54, u)),
      0.19 - 0.34 * u + 0.015 * v * Math.cos(tau * u * 9),
      0.014 * Math.sin(u * 42) * v,
      mix(0x9b6744, 0xffdb9b, 0.34 + 0.48 * (0.5 + 0.5 * Math.cos(tau * u * 9)) ** 5),
    ],
    false,
    { transparent: true, opacity: 0.63, depthWrite: false },
  )
  steps.push((t) => (fin.rotation.y = 0.31 * Math.sin(t * 22)))
}

export function moonJelly(p, steps) {
  const g = group(p, 0, 0.07, 0),
    shellY = (r) => 0.334 * (1 - r * r) - 0.082 * r ** 6
  // Flattened lens, 8 shallow marginal notches; a subtle network of branching
  // canals is printed into translucent tissue, not a cage of white tubes.
  const dome = patch(
    g,
    94,
    224,
    (u, v) => {
      const a = tau * v,
        r = u * (1 - 0.025 * u ** 6 * Math.cos(8 * a) ** 8),
        y = shellY(r) + 0.011 * u ** 5 * Math.sin(48 * a),
        n = noise(r * 14 * Math.cos(a), r * 14 * Math.sin(a)),
        ang = a + 0.018 * Math.sin(r * 10 + a * 3),
        branches = Math.max(0, Math.cos(ang * 16 + 1.9 * ease(0.43, 0.91, r) * Math.sin(ang * 8))) ** 23,
        fine = Math.max(0, Math.cos(ang * 32 + 0.8 * Math.sin(r * 13))) ** 22,
        shade = 0.18 + 0.13 * n + 0.76 * branches * ease(0.2, 0.44, r) + 0.17 * fine * ease(0.6, 0.9, r)
      return [r * Math.cos(a), y, r * Math.sin(a), mix(0xa2bfc5, 0xfff4e6, shade)]
    },
    true,
    { transparent: true, opacity: 0.32, roughness: 0.4, depthWrite: false },
  )
  dome.renderOrder = 4
  for (let i = 0; i < 4; i++) {
    const l = group(g)
    l.rotation.y = (i * pi) / 2
    patch(
      l,
      48,
      10,
      (u, v) => {
        const a = -2.39 + 4.78 * u,
          r = 0.124 + (v - 0.5) * 0.034
        const x = 0.217 + r * Math.cos(a),
          z = 0.84 * r * Math.sin(a)
        return [
          x,
          shellY(Math.hypot(x, z)) - 0.035 + 0.006 * Math.sin(v * pi),
          z,
          mix(0xcba7b2, 0xf8dfca, 0.4 + 0.4 * Math.sin(pi * v)),
        ]
      },
      false,
      { transparent: true, opacity: 0.89, depthWrite: false },
    )
    const arm = patch(
      l,
      65,
      18,
      (u, v) => {
        const s = 2 * v - 1,
          w = (0.086 + 0.077 * Math.sin(pi * u)) * (1 - 0.78 * u),
          y = 0.334 - u * 0.834,
          ruff = s * s * 0.025 * Math.sin(47 * u + 3 * s) * ease(0, 0.19, u)
        return [
          (0.063 + 0.075 * u + 0.073 * Math.sin(9 * u + i) + s * w) * ease(0, 0.19, u),
          y + ruff,
          0.03 * Math.sin(12 * u) + ruff * 1.6,
          mix(0xd7b5c7, 0xf5e0da, 0.46 + 0.35 * s * s),
        ]
      },
      false,
      { transparent: true, opacity: 0.38, depthWrite: false },
    )
    // Rotate around the attachment point on the bell.
    arm.geometry.translate(0, -0.334, 0)
    arm.position.y = 0.334
    steps.push((t) => (arm.rotation.z = 0.055 * Math.sin(2.4 * t + i)))
  }
  const strands = [],
    mat = new T.LineBasicMaterial({ color: 0xe2dbd4, transparent: true, opacity: 0.54, depthWrite: false })
  for (let i = 0; i < 112; i++) {
    const a = (i * tau) / 112,
      r = 1 - 0.025 * Math.cos(8 * a) ** 8,
      h = 0.085 + 0.1 * (0.5 + 0.5 * Math.sin(i * 3.57))
    for (let j = 0; j < 4; j++) {
      for (const k of [j, j + 1]) {
        const u = k / 4,
          rr = r - 0.023 * u + 0.012 * u * Math.sin(5 * u + i)
        strands.push(
          rr * Math.cos(a) + 0.018 * u * u * Math.sin(i),
          shellY(r) + 0.011 * Math.sin(48 * a) - h * u,
          rr * Math.sin(a) + 0.019 * u * Math.cos(i),
        )
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(strands, 3))
  g.add(new T.LineSegments(geo, mat))
  steps.push((t) => {
    const wave = (0.5 + 0.5 * Math.sin(2.7 * t)) ** 2,
      rad = 1 - 0.12 * wave
    g.scale.set(rad, 0.89 + 0.31 * wave, rad)
    g.rotation.z = 0.095 * Math.sin(0.72 * t)
  })
}
