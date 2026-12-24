import * as T from 'three'
import { group, mesh, ball, V, tau, clamp } from './util'
import { sculpt } from './sculpt'
import { coat, profile, bell, noise, ease } from './dromedary-coat'

// Individual longitudinal sections, from muzzle through neck and shoulders
// to rump. The last component sets the height of maximum breadth.
const anatomy = {
  22: {
    sections: [
      [-1.524, 1.022, 0.898, 0.074, 0.52],
      [-1.49, 1.068, 0.822, 0.151, 0.49],
      [-1.411, 1.171, 0.769, 0.221, 0.458],
      [-1.343, 1.322, 0.719, 0.35, 0.465],
      [-1.198, 1.449, 0.683, 0.42, 0.47],
      [-1.05, 1.444, 0.691, 0.417, 0.48],
      [-0.887, 1.417, 0.701, 0.389, 0.463],
      [-0.74, 1.46, 0.594, 0.438, 0.474],
      [-0.47, 1.567, 0.468, 0.495, 0.481],
      [-0.164, 1.568, 0.406, 0.526, 0.433],
      [0.278, 1.536, 0.413, 0.533, 0.452],
      [0.569, 1.506, 0.479, 0.486, 0.505],
      [0.804, 1.464, 0.547, 0.412, 0.52],
      [1.042, 1.306, 0.699, 0.257, 0.516],
      [1.124, 1.115, 0.918, 0.108, 0.5],
    ],
    eye: [-1.378, 1.127],
    ear: [-1.036, 1.412, 0.319, 0.139],
    jaw: 0.887,
    nose: 0.978,
    pad: 0.296,
    pace: 0.53,
    stride: 1.07,
    neck: -0.88,
  },
  21: {
    sections: [
      [-1.697, 0.974, 0.853, 0.062, 0.48],
      [-1.636, 1.054, 0.786, 0.141, 0.54],
      [-1.496, 1.081, 0.741, 0.18, 0.48],
      [-1.363, 1.161, 0.689, 0.224, 0.51],
      [-1.222, 1.315, 0.651, 0.303, 0.53],
      [-1.049, 1.4, 0.61, 0.346, 0.48],
      [-0.862, 1.472, 0.546, 0.395, 0.48],
      [-0.585, 1.664, 0.434, 0.487, 0.508],
      [-0.372, 1.688, 0.386, 0.499, 0.466],
      [-0.105, 1.546, 0.385, 0.478, 0.436],
      [0.283, 1.487, 0.423, 0.466, 0.452],
      [0.658, 1.542, 0.516, 0.455, 0.523],
      [0.891, 1.464, 0.598, 0.377, 0.462],
      [1.076, 1.279, 0.744, 0.239, 0.521],
      [1.142, 1.069, 0.878, 0.097, 0.5],
    ],
    eye: [-1.358, 1.049],
    ear: [-1.113, 1.329, 0.233, 0.111],
    jaw: 0.838,
    nose: 0.953,
    pad: 0.286,
    pace: 0.683,
    stride: 1.26,
    neck: -0.89,
  },
  23: {
    sections: [
      [-1.924, 1.003, 0.913, 0.066, 0.51],
      [-1.87, 1.083, 0.831, 0.144, 0.48],
      [-1.691, 1.149, 0.803, 0.203, 0.53],
      [-1.535, 1.234, 0.747, 0.239, 0.52],
      [-1.405, 1.314, 0.733, 0.287, 0.48],
      [-1.277, 1.304, 0.735, 0.267, 0.485],
      [-1.07, 1.29, 0.69, 0.284, 0.467],
      [-0.805, 1.372, 0.551, 0.368, 0.514],
      [-0.525, 1.461, 0.405, 0.446, 0.483],
      [-0.218, 1.48, 0.357, 0.486, 0.42],
      [0.29, 1.502, 0.352, 0.508, 0.442],
      [0.69, 1.553, 0.435, 0.476, 0.505],
      [0.949, 1.462, 0.512, 0.33, 0.512],
      [1.102, 1.268, 0.707, 0.234, 0.49],
      [1.18, 1.11, 0.883, 0.098, 0.54],
    ],
    eye: [-1.563, 1.081],
    ear: [-1.318, 1.24, 0.184, 0.088],
    jaw: 0.889,
    nose: 0.994,
    pad: 0.274,
    pace: 0.61,
    stride: 1.31,
    neck: -1.036,
  },
}

const ink = new T.Color(0x18191b),
  tan = new T.Color(0xc19465)
function headWidth(shape, x, y) {
  const [, top, bottom, width, h] = shape(x)
  const v = (y - bottom) / (top - bottom)
  const q = (v - h) / (v < h ? h : 1 - h)
  return width * (1 - 0.22 * Math.max(q, 0)) * Math.sqrt(Math.max(0, 1 - q * q))
}
function arc(parent, points, width, color) {
  return mesh(
    parent,
    new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), 24, width, 7),
    color,
  )
}
function features(root, kind, cfg, shape) {
  const [ex, ey] = cfg.eye,
    nx = cfg.sections[0][0],
    ny = cfg.nose
  const head = group(root),
    lids = []
  const nose = new T.SphereGeometry(1, 64, 40),
    p = nose.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.abs(z)
    const nostril = bell(a - 0.518, 0.232) * bell(y - 0.04 + 0.26 * (a - 0.46), 0.292) * ease(0, 0.54, -x)
    const crease = bell(z, 0.047) * ease(-0.02, 0.51, -y)
    const g = 0.8 + 0.54 * noise(40 * y, 45 * z) + 0.43 * noise(67 * x, 71 * z)
    const col = new T.Color(0x302a29)
      .lerp(new T.Color(0x030406), Math.min(1, 1.56 * nostril + 0.65 * crease))
      .multiplyScalar(g)
    colors.push(col.r, col.g, col.b)
    p.setXYZ(
      i,
      0.072 * (x + 0.61 * nostril + 0.11 * crease) - 0.017 * y,
      0.066 * y,
      0.116 * z * (0.91 + 0.34 * y),
    )
  }
  nose.computeVertexNormals()
  nose.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh(head, nose, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.52 }), nx + 0.021, ny, 0)
  const yaw = Math.atan((headWidth(shape, ex + 0.012, ey) - headWidth(shape, ex - 0.012, ey)) / 0.024)
  for (const s of [-1, 1]) {
    const socket = group(head, ex, ey, s * (headWidth(shape, ex, ey) - 0.021))
    socket.rotation.y = -s * yaw
    const eye = group(socket)
    lids.push(eye)
    const w = kind === 22 ? 0.032 : 0.029
    ball(eye, 0x241b19, 0, 0, 0, w * 1.27, w * 0.92, 0.019)
    ball(
      eye,
      new T.MeshStandardMaterial({ color: 0x422719, roughness: 0.35 }),
      -0.003,
      0,
      0.01 * s,
      w,
      w * 0.77,
      0.018,
    )
    ball(
      eye,
      new T.MeshStandardMaterial({ color: 0x0d0c0b, roughness: 0.26 }),
      -0.006,
      0,
      0.019 * s,
      w * 0.63,
      w * 0.65,
      0.012,
    )
    ball(
      eye,
      new T.MeshBasicMaterial({ color: 0xdee9ea }),
      -0.012,
      0.009,
      s * 0.0305,
      0.0038,
      0.003,
      0.0025,
    )
    arc(
      eye,
      [
        [-w * 1.3, 0, 0],
        [-0.005, w * 0.72, 0.017 * s],
        [w * 1.35, 0.006, 0],
      ],
      0.0045,
      0x201915,
    )
    const mouth = [
      [nx + 0.002, cfg.jaw + 0.007, 0],
      [nx + 0.009, cfg.jaw, s * 0.05],
    ]
    for (let j = 0; j <= 18; j++) {
      const t = j / 18,
        x = nx + 0.025 + (kind === 22 ? 0.113 : 0.299) * t,
        y = cfg.jaw - 0.048 * t + 0.018 * Math.sin(Math.PI * t)
      mouth.push([x, y, s * (headWidth(shape, x, y) - 0.008 - 0.044 * ease(0.53, 1, t))])
    }
    arc(head, mouth, 0.0045, 0x241a17)
  }
  return { head, lids }
}
function bearSkin(root, kind, cfg, shape, portrait = false) {
  const panda = kind === 22,
    polar = kind === 23,
    rows = cfg.sections
  const { mass, loft, surface } = portrait
    ? sculpt([-1.64, 0.52, -0.55], [-0.54, 1.72, 0.55], 0.008)
    : sculpt([-2.03, -0.08, -0.68], [1.32, 1.84, 0.68], 0.0135)
  loft(rows[0][0], rows.at(-1)[0], shape)
  const [ex, ey] = cfg.eye,
    [ax, ay, az, r] = cfg.ear
  for (const s of [-1, 1]) {
    mass(ax, ay + 0.009, az * s, r * 0.78, r * 1.198, r, 0, 0.026)
    if (portrait) continue
    const z = cfg.pad * s
    // Shoulder, forearm, haunch and hock. Each paw ends in five toe pads.
    mass(-0.595, 0.908, z, 0.278, 0.562, 0.212, -0.1, 0.13)
    mass(-0.596, 0.535, z, 0.186, 0.336, 0.165, 0.24, 0.094)
    mass(-0.69, 0.288, z, 0.142, 0.252, 0.14, -0.295, 0.067)
    mass(0.682, 0.904, z, 0.352, 0.547, 0.218, -0.17, 0.139)
    mass(0.651, 0.547, z, 0.238, 0.342, 0.18, 0.36, 0.082)
    mass(0.737, 0.306, z, 0.151, 0.249, 0.14, 0.29, 0.059)
    for (const x of [-0.725, 0.702]) {
      mass(x, 0.128, z, 0.188, 0.139, 0.148, 0.04, 0.057)
      for (let j = -2; j <= 2; j++)
        mass(x - 0.159 + 0.012 * j * j, 0.076, z + j * 0.061, 0.105, 0.071, 0.046, 0.16, 0.017)
    }
  }
  if (!portrait) mass(1.068, 0.961, 0, 0.135, 0.131, 0.124, 0.41, 0.044)
  const geo = surface(),
    p = geo.attributes.position
  const tip = rows[0][0]
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const d = x - tip
    const socket = bell(x - ex, 0.067) * bell(y - ey, 0.044)
    const brow = bell(x - ex, 0.091) * bell(y - ey - 0.054, 0.042)
    const fold =
      bell(y - cfg.jaw + (0.048 * d) / 0.305 - 0.018 * Math.sin((Math.PI * d) / 0.302), 0.015) *
      bell(d - 0.105, panda ? 0.098 : 0.143)
    const cup =
      bell(Math.abs(z) - az, 0.58 * r) * bell(y - ay - 0.032, 0.58 * r) * ease(0.018, 0.057, ax - x)
    p.setX(i, x + cup * 0.046)
    const cut = 0.021 * socket + 0.014 * fold - 0.013 * brow
    const tex = 0.006 * noise(24 * x + z, 19 * y) + 0.004 * noise(62 * y, 53 * z)
    p.setZ(i, z + Math.sign(z) * (tex - cut) * ease(0, 0.08, Math.abs(z)))
    p.setY(i, Math.max(0.002, y + tex))
  }
  geo.computeVertexNormals()
  const color = (x, y, z) => {
    z = Math.abs(z)
    const d = x - tip,
      eye = bell(x - ex, 0.074) * bell(y - ey, 0.051) * ease(0.078, 0.168, z)
    const snout = 1 - ease(0.08, 0.417, d)
    const ear = bell(x - ax, r * 1.36) * bell(z - az, r * 1.32) * ease(ay - r, ay, y)
    const ripple = noise(13 * x + 3 * y, 19 * z + 11 * y) + 0.45 * noise(46 * z, 37 * x)
    const c = new T.Color(panda ? 0xede7d6 : polar ? 0xfff9ec : 0x624331)
    if (panda) {
      const mask = Math.hypot(
        (z - 0.213 + 0.48 * (y - ey) + 0.024 * ripple) / 0.088,
        (y - ey + 0.04) / 0.128,
      )
      const front = (1 - ease(0.92, 1.07, mask)) * (1 - ease(-1.29, -1.24, x))
      const shoulder = portrait
        ? 0
        : 1 -
          ease(
            0.236,
            0.295,
            Math.abs(x + 0.581 - 0.09 * (y - 1)) + 0.02 * ripple - 0.12 * ease(0.06, 0.56, 1 - y),
          )
      const rear =
        ease(0.4, 0.51, x + 0.27 * (1 - y) + 0.03 * ripple) * ease(0.17, 0.63, 1.14 - y + 0.09 * ripple)
      const ears =
        1 - ease(0.87, 1.105, Math.hypot((x - ax) / 0.117, (z - az) / 0.157, Math.max(0, ay - y) / 0.092))
      const earBase = portrait ? ease(1.26, 1.31, y) * ease(0.266, 0.339, z) : 0
      c.lerp(ink, Math.max(front, shoulder, ear, ears, earBase, rear, 1 - ease(0.28, 0.435, y)))
    } else if (polar) {
      c.lerp(tan, 0.23 * ease(0.085, 0.65, 1.14 - y) + 0.15 * snout + 0.25 * ear)
    } else {
      c.lerp(tan, 0.47 * snout + 0.52 * bell(x + 0.51, 0.48) * ease(0.83, 1.63, y) + 0.36 * ear)
      c.lerp(ink, 0.684 * (1 - ease(0.36, 1.01, y)) + 0.26 * bell(x + 1.02, 0.2))
    }
    const lip =
      bell(y - cfg.jaw + (0.048 * d) / 0.305 - 0.018 * Math.sin((Math.PI * d) / 0.302), 0.011) *
      bell(d - 0.111, panda ? 0.062 : 0.144)
    const bowl = bell(z - az, 0.49 * r) * bell(y - ay - 0.028, 0.593 * r) * ease(0.003, 0.034, ax - x)
    c.lerp(ink, Math.min(0.91, bowl * 0.91))
    c.lerp(ink, Math.min(1, 1.14 * eye + 0.65 * lip + 0.31 * bell(d, 0.051)))
    return c.multiplyScalar(
      (0.87 + 0.22 * ripple + 0.105 * noise(x * 5, y * 5 + z)) * (0.73 + 0.27 * ease(0.08, 0.51, y)),
    )
  }
  const fur = coat(root, geo, color, false, (x, y, z, n) => {
    const area = ease(tip + 0.24, tip + 0.75, x) * ease(0.13, 0.52, y)
    return (
      0.004 +
      (polar ? 0.04 : panda ? 0.033 : 0.049) * area * (0.73 + 0.46 * Math.max(0, -n.y)) +
      (panda ? 0.011 : 0.006) * bell(x - ax, 0.142) * ease(ay - 0.06, ay + 0.08, y)
    )
  })
  return { geo, fur }
}

// Keep the same face, sockets and ears for the two postures. Close the
// neck inside the seated shoulders and flex only the lower jaw during bites.
export function feedingHead(parent) {
  const cfg = {
    ...anatomy[22],
    sections: [
      ...anatomy[22].sections.slice(0, 7),
      [-0.757, 1.31, 0.782, 0.284, 0.48],
      [-0.667, 1.12, 0.96, 0.072, 0.5],
    ],
  }
  const shape = profile(cfg.sections)
  const root = group(parent, 1.123, -1.066, 0)
  const { geo, fur } = bearSkin(root, 22, cfg, shape, true)
  const { lids } = features(root, 22, cfg, shape)
  const p = geo.attributes.position
  const jaw = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i)
    const weight = ease(1.255, 1.502, -x) * (1 - ease(0.824, 0.893, y))
    if (weight > 0) jaw.push([i, y, weight])
  }
  return {
    lids,
    chew(amount) {
      for (const [i, y, w] of jaw) p.setY(i, y - 0.028 * w * amount)
      p.needsUpdate = true
      fur()
    },
  }
}

// Solve the contact phase in the frame of the ground. Turn the head about
// the neck pivot and blend the same rigid transform into the shoulder skin.
export function bear(parent, kind, ground) {
  const cfg = anatomy[kind],
    shape = profile(cfg.sections),
    origin = kind === 23 ? 0.344 : 0.208
  const root = group(parent, origin)
  const { geo, fur } = bearSkin(root, kind, cfg, shape)
  const { head, lids } = features(root, kind, cfg, shape)
  const p = geo.attributes.position,
    rest = p.array.slice()
  const legs = []
  for (const front of [true, false])
    for (const s of [-1, 1]) {
      const x = front ? -0.725 : 0.702,
        z = s * cfg.pad
      const paw = group(root, x, 0, z)
      for (let j = -2; j <= 2; j++) {
        const claw = new T.ConeGeometry(0.015, kind === 21 ? 0.085 : 0.057, 9)
        const v = claw.attributes.position
        for (let i = 0; i < v.count; i++) v.setX(i, v.getX(i) - 0.012 * (v.getY(i) / 0.042) ** 2)
        claw.computeVertexNormals()
        const nail = mesh(
          paw,
          claw,
          kind === 21 ? 0x896a4d : 0x292422,
          -0.245 + 0.012 * j * j,
          0.045,
          j * 0.061,
        )
        nail.rotation.z = 1.89
      }
      legs.push({ front, s, paw, x, z })
    }
  const weights = new Float32Array(p.count * 5)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = Math.abs(p.getZ(i)),
      k = i * 5
    const limb =
      (1 - ease(0.495, 0.71, y) * ease(0.745, 1, -x)) *
      ease(0.19, 0.431, Math.abs(x)) *
      ease(0.035, 0.135, z) *
      (1 - ease(1.04, 1.232, Math.abs(x)))
    weights[k] = limb * (1 - ease(0.14, 1.221, y))
    weights[k + 1] = limb * (1 - ease(0.19, 0.79, y))
    weights[k + 2] = limb * bell(y - 0.438, 0.183)
    weights[k + 3] = ease(0.47, 0.714, y) * ease(-cfg.neck - 0.23, -cfg.neck + 0.054, -x)
    weights[k + 4] = 1 - ease(0.12, 0.31, y)
  }
  const pivot = V(cfg.neck, 1, 0),
    focus = V(),
    delta = V()
  let dist = 0,
    previous
  return {
    aim: 1.016,
    yaw: kind === 23 ? -1.032 : kind === 22 ? -0.882 : -0.531,
    focus,
    update(t, dt) {
      if (previous === t) return
      previous = t
      const time = t % (kind === 22 ? 13 : 10)
      const sniff = ease(2.53, 4.41, time) * (1 - ease(kind === 22 ? 8 : 6.47, 9, time))
      dist += dt * cfg.pace * (1 + 0.083 * Math.sin(1.037 * t)) * (1 - 0.98 * sniff)
      const radius = 5.25,
        a = dist / radius,
        ca = Math.cos(a),
        sa = Math.sin(a)
      const cx = -radius * sa,
        cz = radius * (1 - ca)
      parent.position.set(cx, ground(cx, cz), cz)
      parent.rotation.y = a
      const cycle = dist / cfg.stride + 0.082,
        phase = cycle * tau
      const bob = 0.019 * Math.cos(phase * 2 - 0.29),
        sway = 0.041 * Math.sin(phase + 0.48)
      for (const l of legs) {
        const ph = (cycle + (l.s > 0 ? 0.5 : 0) + (l.front ? 0 : 0.154)) % 1
        const q = clamp((ph - 0.636) / 0.364, 0, 1),
          swing = Math.sin(Math.PI * q)
        const turn = (cfg.stride * (ph - 0.318 - q * q * (3 - 2 * q))) / radius
        const fx = l.x + origin - 0.09
        const x = fx * Math.cos(turn) + (radius - l.z) * Math.sin(turn)
        const z = radius + (l.z - radius) * Math.cos(turn) + fx * Math.sin(turn)
        l.dx = x - fx
        l.dz = z - l.z
        l.lift =
          ground(cx + ca * x + sa * z, cz + ca * z - sa * x) - parent.position.y - 0.008 + 0.121 * swing
        l.bend = (l.front ? -0.099 : 0.127) * swing
        l.roll = 0.21 * Math.sin(q * tau) * swing
        l.paw.rotation.z = l.roll
        l.paw.position.set(l.x + l.dx, l.lift, l.z + l.dz)
      }
      head.rotation.set(
        0.045 * Math.sin(phase),
        (0.106 + sniff * 0.219) * Math.sin(0.73 * t) + 0.061,
        0.055 * Math.sin(phase * 2 - 0.51) +
          0.038 * Math.sin(t * 0.8) +
          0.035 +
          sniff * ((kind === 23 ? 0.304 : kind === 22 ? 0.281 : 0.431) + 0.057 * Math.sin(t * 5.2)),
      )
      head.position.copy(pivot).sub(delta.copy(pivot).applyQuaternion(head.quaternion))
      head.position.y += bob
      head.position.z += sway
      head.updateMatrix()
      focus.set(cfg.eye[0] + 0.076, cfg.eye[1] - 0.021, 0).applyMatrix4(head.matrix)
      focus.x += origin
      for (const lid of lids) lid.scale.y = 1 - 0.96 * Math.max(0, Math.cos(1.5 * t + 1)) ** 255
      const m = head.matrix.elements
      for (let i = 0; i < p.count; i++) {
        const j = i * 3,
          k = i * 5,
          x = rest[j],
          y = rest[j + 1],
          z = rest[j + 2]
        const l = legs[(x < 0 ? 0 : 2) + (z > 0 ? 1 : 0)]
        const step = weights[k],
          lift = weights[k + 1],
          neck = weights[k + 3],
          roll = weights[k + 4] * l.roll
        const bend = weights[k + 2] * l.bend
        const hx = x * m[0] + y * m[4] + z * m[8] + m[12]
        const hy = x * m[1] + y * m[5] + z * m[9] + m[13]
        const hz = x * m[2] + y * m[6] + z * m[10] + m[14]
        p.setXYZ(
          i,
          x + neck * (hx - x) + step * l.dx + bend - y * roll,
          y + neck * (hy - y) + (1 - neck) * bob + lift * (l.lift - bob) + (x - l.x) * roll,
          z + neck * (hz - z) + (1 - neck) * sway * (1 - step) + step * l.dz,
        )
      }
      p.needsUpdate = true
      geo.computeVertexNormals()
      fur()
    },
  }
}
