import * as T from 'three'
import { V, group, tau, pi, mesh, clamp } from './util'
import { sculpt } from './sculpt'
import { profile, ease, bell, generator } from './dromedary-coat'
import { stroke, blink } from './habitat-shapes'
import { tigerHead, zebraHead } from './stripe-head'
import { painted, bodyPaint, skinUV } from './stripe-coat'

// Withers, loin, croup and haunches. The fifth value locates the widest
// part of each elliptical section between the belly and back.
const equine = [
  [-1.584, 2.143, 2.119, 0.048, 0.45],
  [-1.395, 2.307, 1.827, 0.156, 0.46],
  [-1.193, 2.239, 1.409, 0.202, 0.44],
  [-1.086, 2.131, 1.115, 0.229, 0.424],
  [-0.963, 2.035, 0.967, 0.297, 0.475],
  [-0.789, 1.958, 0.939, 0.339, 0.502],
  [-0.584, 1.921, 0.979, 0.361, 0.478],
  [-0.298, 1.865, 0.957, 0.416, 0.443],
  [0.033, 1.835, 0.937, 0.42, 0.465],
  [0.316, 1.861, 1.011, 0.381, 0.468],
  [0.566, 1.917, 1.122, 0.383, 0.483],
  [0.813, 1.921, 1.143, 0.389, 0.5],
  [1.008, 1.853, 1.152, 0.334, 0.533],
  [1.128, 1.705, 1.298, 0.199, 0.529],
  [1.162, 1.54, 1.526, 0.012, 0.5],
]
const bengal = [
  [-1.493, 1.181, 1.163, 0.048, 0.5],
  [-1.303, 1.424, 0.938, 0.238, 0.51],
  [-1.091, 1.439, 0.787, 0.275, 0.52],
  [-0.873, 1.407, 0.601, 0.293, 0.55],
  [-0.729, 1.426, 0.557, 0.314, 0.507],
  [-0.513, 1.388, 0.576, 0.324, 0.5],
  [-0.242, 1.348, 0.584, 0.345, 0.481],
  [0.086, 1.349, 0.617, 0.317, 0.47],
  [0.385, 1.371, 0.706, 0.28, 0.49],
  [0.66, 1.396, 0.707, 0.302, 0.51],
  [0.89, 1.354, 0.673, 0.307, 0.52],
  [1.084, 1.245, 0.763, 0.207, 0.6],
  [1.176, 1.058, 1.041, 0.019, 0.5],
]
const amur = [
  [-1.495, 1.189, 1.168, 0.047, 0.49],
  [-1.264, 1.54, 0.868, 0.309, 0.51],
  [-1.077, 1.56, 0.655, 0.347, 0.49],
  [-0.893, 1.558, 0.553, 0.367, 0.493],
  [-0.667, 1.549, 0.534, 0.388, 0.495],
  [-0.451, 1.492, 0.563, 0.396, 0.5],
  [-0.167, 1.454, 0.561, 0.407, 0.47],
  [0.269, 1.467, 0.596, 0.369, 0.5],
  [0.521, 1.487, 0.635, 0.346, 0.498],
  [0.792, 1.49, 0.646, 0.372, 0.53],
  [1.043, 1.423, 0.734, 0.284, 0.537],
  [1.213, 1.246, 0.899, 0.166, 0.493],
  [1.25, 1.103, 1.089, 0.034, 0.5],
]
function horseLeg(m, front, z) {
  const x = front ? -0.774 : 0.797
  if (front) {
    m(-0.802, 1.418, z, 0.239, 0.466, 0.169, -0.195, 0.091)
    m(-0.756, 1.064, z, 0.149, 0.336, 0.127, -0.043, 0.069)
    m(-0.774, 0.841, z, 0.093, 0.293, 0.084, -0.051, 0.046)
    m(-0.795, 0.607, z, 0.081, 0.103, 0.078, 0, 0.034)
    m(-0.783, 0.418, z, 0.058, 0.231, 0.059, 0.059, 0.021)
  } else {
    m(0.762, 1.362, z, 0.32, 0.449, 0.188, -0.254, 0.097)
    m(0.73, 1.104, z, 0.242, 0.315, 0.151, -0.276, 0.064)
    m(0.808, 0.913, z, 0.124, 0.303, 0.104, 0.471, 0.063)
    m(0.92, 0.684, z, 0.087, 0.119, 0.078, 0.11, 0.041)
    m(0.867, 0.466, z, 0.059, 0.261, 0.061, -0.211, 0.027)
  }
  m(x + 0.017, 0.233, z, 0.077, 0.089, 0.067, 0, 0.019)
  m(x - 0.016, 0.152, z, 0.06, 0.088, 0.059, -0.462, 0.019)
  m(x - 0.046, 0.074, z, 0.091, 0.076, 0.071, -0.146, 0.014)
}
function catLeg(m, front, z, winter) {
  const r = winter ? 1.16 : 1,
    x = front ? -0.772 : 0.817
  if (front) {
    m(-0.751, 1.029, z, 0.211 * r, 0.351 * r, 0.145 * r, -0.258, 0.089)
    m(-0.804, 0.804, z, 0.152 * r, 0.288 * r, 0.119 * r, 0.297, 0.063)
    m(-0.711, 0.633, z, 0.126 * r, 0.182 * r, 0.104 * r, 0.316, 0.044)
    m(-0.761, 0.424, z, 0.091 * r, 0.287, 0.089 * r, -0.192, 0.043)
    m(-0.793, 0.208, z, 0.079 * r, 0.13, 0.078 * r, 0.043, 0.027)
  } else {
    m(0.805, 1.029, z, 0.282 * r, 0.354 * r, 0.153 * r, -0.274, 0.088)
    m(0.71, 0.793, z, 0.206 * r, 0.296, 0.13 * r, -0.367, 0.072)
    m(0.8, 0.587, z, 0.125 * r, 0.277, 0.097 * r, 0.543, 0.053)
    m(0.936, 0.39, z, 0.086 * r, 0.121, 0.077 * r, 0.134, 0.026)
    m(0.888, 0.257, z, 0.079 * r, 0.207, 0.084 * r, -0.391, 0.028)
  }
  m(x - 0.044, 0.101, z, 0.148 * r, 0.084 * r, 0.108 * r, 0.156, 0.036)
  for (let j = 0; j < 4; j++) {
    const k = j - 1.5
    m(
      x - 0.156 * r + 0.024 * Math.abs(k),
      0.056,
      z + 0.055 * r * k,
      0.081 * r,
      0.054,
      0.037 * r,
      0.067,
      0.012,
    )
  }
}
function crestWeight(x, y) {
  return ease(0.021, 0.785, (y - 1.46) * 0.841 - (x + 0.802) * 0.81)
}
function horseMane(parent, shape) {
  // A brush of upright hairs growing out of the curved neck crest.
  const rand = generator(621),
    vertices = [],
    colors = []
  for (let i = 0; i < 8300; i++) {
    const t = rand(),
      x = -1.377 + 0.777 * t,
      y = shape(x)[1],
      z = (rand() - 0.5) * 0.087
    const l = (0.113 + 0.039 * rand()) * (1 - ease(0.747, 1, t))
    const dx = l * (0.353 + 0.35 * rand()),
      dz = (rand() - 0.5) * 0.038
    const c = new T.Color(Math.sin(55 * x + 1.81 * y + 0.43 * rand()) > 0.714 ? 0xd5bca0 : 0x241c1a)
    const width = 0.0013 + rand() * 0.0034
    vertices.push(x - width, y - 0.062, z, x + width, y - 0.062, z, x + dx, y + l, z + dz)
    const f = 0.53 + rand() * 0.51
    for (const k of [0.48, 0.48, f]) colors.push(c.r * k, c.g * k, c.b * k)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh(parent, geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }))
  const p = geo.attributes.position
  const weights = new Float32Array(vertices.length / 9)
  for (let i = 0; i < weights.length; i++)
    weights[i] = crestWeight(vertices[i * 9], vertices[i * 9 + 1] + 0.062)
  return (pivot, c, s, reach, drop, bob, turn) => {
    for (let i = 0; i < weights.length; i++) {
      const w = weights[i]
      for (let j = 3 * i; j < 3 * i + 3; j++) {
        const px = vertices[j * 3],
          py = vertices[j * 3 + 1]
        const x = px + w * ((px - pivot.x) * (c - 1) - (py - pivot.y) * s - reach)
        const y = py + bob + w * ((px - pivot.x) * s + (py - pivot.y) * (c - 1) - drop)
        turn(p, j, x, y, vertices[j * 3 + 2], w)
      }
    }
    p.needsUpdate = true
  }
}
function tail(root, zebra, winter) {
  const base = group(root, zebra ? 1.057 : winter ? 1.134 : 1.058, zebra ? 1.712 : winter ? 1.227 : 1.128, 0)
  const dockY = base.position.y
  const plume = stroke(
    base,
    0xffffff,
    [
      [0, 0, 0, 0.06],
      [1, 0, 0, 0.01],
    ],
    85,
    24,
  )
  const geo = plume.shape.geometry,
    uv = geo.attributes.uv,
    cols = []
  for (let i = 0; i < uv.count; i++) {
    const t = uv.getY(i)
    const c = new T.Color(zebra ? 0xefe4cb : winter ? 0xe1b879 : 0xec8928)
    if (!zebra) c.lerp(new T.Color(0xffebcb), ease(0.319, 0.89, t))
    const ring = ease(
      -0.22,
      0.35,
      Math.cos(t * (winter ? 44 : 57) + 1.11 * Math.sin(11 * t) + 0.23 * Math.sin(uv.getX(i) * tau)),
    )
    const dark = zebra
      ? Math.max(1 - ease(0.087, 0.152, t), ease(0.383, 0.52, t))
      : Math.max(ring, ease(0.902, 0.959, t))
    c.lerp(new T.Color(0x231c1a), dark)
    cols.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
  plume.shape.material.vertexColors = true
  const locks = []
  if (zebra)
    for (let j = 0; j < 22; j++)
      locks.push(
        stroke(
          base,
          j % 4 ? 0x242021 : 0x493931,
          [
            [0, 0, 0, 0.01],
            [0.1, 0, 0, 0.005],
          ],
          15,
          5,
        ),
      )
  return (t, walk, bob) => {
    base.position.y = dockY + bob
    const a = Math.sin(t * 1.72),
      swish = 0.14 * a + 0.27 * (1 - walk) * Math.sin(t * 4)
    if (zebra) {
      plume.bend([
        [0, 0, 0, 0.063],
        [0.152, -0.216, swish * 0.12, 0.042],
        [0.159, -0.465, swish * 0.43, 0.031],
        [0.187, -0.792, swish * 0.75, 0.056],
        [0.209, -1.023, swish, 0.045],
        [0.284, -1.139, swish, 0.002],
      ])
      locks.forEach(({ bend }, j) => {
        const dx = 0.069 * Math.cos(j * 2.4),
          dz = 0.073 * Math.sin(j * 2.4)
        bend([
          [0.163, -0.478, swish * 0.45, 0.014],
          [0.178 + dx * 0.71, -0.737, swish * 0.7 + dz * 0.71, 0.015],
          [0.209 + dx, -1.019, swish + dz, 0.009],
          [0.287 + dx, -1.14 + 0.079 * Math.sin(j), swish + dz, 0.001],
        ])
      })
    } else {
      const r = winter ? 0.079 : 0.061
      const curl = winter ? -0.158 : 0.158 + 0.109 * walk
      plume.bend([
        [0, 0, 0, r],
        [0.226, -0.145, swish * 0.21, r * 0.899],
        [0.399, -0.455, swish, r * 0.819],
        [0.541, -0.726, 0.113 + a * 0.165, r * 0.78],
        [0.824, -0.819 + 0.098 * a + curl * 0.44, 0.177, r * 0.754],
        [1.065, -0.738 + 0.14 * a + curl * 0.826, 0.203 + 0.118 * a, r * 0.711],
        [1.163, -0.607 + 0.139 * a + curl, 0.232 + 0.166 * a, r * 0.536],
        [1.169, -0.578 + 0.138 * a + curl, 0.232 + 0.162 * a, 0.004],
      ])
    }
  }
}

export function striped(parent, id, ground) {
  const zebra = id === 26,
    winter = id === 37
  const shape = profile(zebra ? equine : winter ? amur : bengal)
  const root = group(parent, zebra ? 0.274 : -0.139)
  const scale = zebra ? 0.889 : 1
  root.scale.setScalar(scale)
  const field = sculpt([-1.66, -0.063, -0.574], [1.362, zebra ? 2.39 : 1.68, 0.574], zebra ? 0.0156 : 0.0148)
  field.loft(zebra ? -1.584 : -1.49, zebra ? 1.162 : winter ? 1.25 : 1.176, shape)
  // Continue the croup into the first tail vertebra. The mobile portion
  // starts under this fold, with the same vertical travel as the spine.
  if (zebra) field.mass(1.113, 1.657, 0, 0.106, 0.071, 0.076, -0.76, 0.053)
  else if (winter) field.mass(1.194, 1.191, 0, 0.133, 0.096, 0.099, -0.51, 0.058)
  else field.mass(1.124, 1.087, 0, 0.128, 0.076, 0.082, -0.51, 0.055)
  const legs = []
  for (const front of [true, false])
    for (const s of [-1, 1]) {
      const x = front ? -0.774 : zebra ? 0.797 : 0.817,
        z = s * (zebra ? 0.219 : winter ? 0.248 : 0.211)
      if (zebra) horseLeg(field.mass, front, z)
      else catLeg(field.mass, front, z, winter)
      legs.push({ x, z, s, front })
    }
  const geo = field.surface(),
    p = geo.attributes.position
  // Flat soles and a flared hoof wall. Keep the upper joints rounded.
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      x = p.getX(i),
      z = p.getZ(i)
    if (y < 0.105) {
      const leg = legs[(x < 0 ? 0 : 2) + (z > 0 ? 1 : 0)]
      const f = 1 - ease(0, 0.108, y)
      const distance = Math.abs(z - leg.z) / (winter ? 1.16 : 1)
      const crease = zebra
        ? 0
        : ease(0.121, 0.195, leg.x - x) * (bell(distance, 0.009) + bell(distance - 0.055, 0.009))
      p.setXYZ(
        i,
        x - (zebra ? 0.028 : 0) * f + 0.017 * crease,
        Math.max(0.002, y - 0.028 * f - 0.012 * crease),
        z + (z - leg.z) * 0.114 * f,
      )
    }
  }
  geo.computeVertexNormals()
  const { follow } = painted(
    root,
    geo,
    [-1.73, -0.13, 1.38, zebra ? 2.51 : 1.742],
    skinUV,
    (g) => bodyPaint(g, zebra, winter),
    (x, y, z) =>
      zebra
        ? 0.0015
        : (winter ? 0.017 : 0.005) * ease(0.125, 0.58, y) + bell(x + 1.1, 0.33) * (winter ? 0.027 : 0.01),
  )
  const { root: head, lids, ears } = zebra ? zebraHead(root) : tigerHead(root, winter)
  const sway = tail(root, zebra, winter)
  const mane = zebra ? horseMane(root, shape) : null
  const origin = zebra ? V(-1.391, 2.119, 0) : V(-1.293, winter ? 1.247 : 1.198, 0)
  if (winter) head.scale.set(1.048, 1.084, 1.102)
  const focus = V(),
    pivot = zebra ? V(-0.752, 1.536, 0) : V(-0.806, 1.092, 0)
  const rest = p.array.slice(),
    weights = new Float32Array(p.count * 4)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = Math.abs(p.getZ(i)),
      k = i * 4
    const leg = ease(0.241, 0.556, Math.abs(x)) * ease(0.023, 0.124, z)
    weights[k] = leg * (1 - ease(zebra ? 0.167 : 0.118, zebra ? 1.433 : 1.024, y))
    weights[k + 1] = leg * (1 - ease(0.143, zebra ? 1.088 : 0.709, y))
    weights[k + 2] = leg * bell(y - (zebra ? 0.666 : 0.409), zebra ? 0.237 : 0.182)
    weights[k + 3] = zebra ? crestWeight(x, y) : ease(0.777, 1.254, -x) * ease(0.496, 0.841, y)
  }
  const speed = zebra ? 0.719 : winter ? 0.419 : 0.589,
    stride = zebra ? 1.308 : winter ? 1.02 : 1.131
  // Turn the upper neck and mane around a point just behind the skull.
  // The weight fades into the shoulders, leaving the feet untouched.
  let axisX, turnSin, turnCos
  function turn(buffer, i, x, y, z, w) {
    const dx = x - axisX
    buffer.setXYZ(
      i,
      x + w * (dx * (turnCos - 1) + z * turnSin),
      y,
      z + w * (z * (turnCos - 1) - dx * turnSin),
    )
  }
  let dist = 0,
    last = -1
  return {
    focus,
    aim: zebra ? 1.254 : winter ? 1.009 : 0.966,
    size: zebra ? 4.172 : 4.225,
    yaw: zebra ? -0.32 : -0.523,
    pitch: 0.059,
    update(t, dt) {
      if (last === t) return
      last = t
      const cycle = t % 12,
        stop = ease(2.63, 4.11, cycle) * (1 - ease(7.78, 9.45, cycle)),
        walk = 1 - stop
      const feed = ease(3.719, 5.39, cycle) * (1 - ease(6.74, 8.34, cycle))
      dist += dt * speed * (1 + 0.127 * Math.sin(1.261 * t)) * walk
      const radius = 5.34,
        a = dist / radius,
        co = Math.cos(a),
        si = Math.sin(a)
      const x = -radius * si,
        z = radius * (1 - co)
      parent.position.set(x, ground(x, z), z)
      parent.rotation.y = a
      const phase = dist / (scale * stride) + 0.085
      const bob = 0.016 * walk * Math.sin(phase * 2 * tau) + 0.007 * Math.sin(2.533 * t)
      const nod = 0.036 * Math.sin(phase * 2 * tau) * walk + feed * (zebra ? 1.6 : winter ? -0.068 : 0.435)
      const c = Math.cos(nod),
        s = Math.sin(nod)
      for (const l of legs) {
        const u = (phase + (l.front ? 0.191 : 0) + (l.s > 0 ? 0.5 : 0)) % 1,
          contact = 0.63
        const r = clamp((u - contact) / (1 - contact), 0, 1),
          lift = Math.sin(r * pi)
        const turn = (stride * scale * (u - contact * 0.5 - r * r * (3 - 2 * r))) / radius
        const fx = l.x * scale + root.position.x,
          fz = l.z * scale
        const dx = fx * Math.cos(turn) + (radius - fz) * Math.sin(turn),
          dz = radius + (fz - radius) * Math.cos(turn) + fx * Math.sin(turn)
        l.dx = (dx - fx) / scale
        l.dz = (dz - fz) / scale
        l.dy =
          (ground(x + dx * co + dz * si, z + dz * co - dx * si) - parent.position.y) / scale -
          0.007 +
          (zebra ? 0.166 : 0.131) * lift * walk
        l.bend = (l.front ? -0.124 : 0.087) * lift * walk
      }
      // Match the ground under the grazing muzzle, which can be on a different slope than the feet.
      const reach = zebra ? feed * 0.286 : 0
      let drop = 0
      if (zebra && feed > 0) {
        const noseX = root.position.x - 1.82 * scale
        const rise = ground(x + noseX * co, z - noseX * si) - parent.position.y
        drop = feed * (0.222 - rise / scale)
      }
      const yaw = zebra ? 0.087 * Math.sin(t) : 0.351 + 0.473 * stop + 0.164 * Math.sin(t * 1.29)
      const turnAngle = yaw * (zebra ? 0.72 : 0.56)
      turnSin = Math.sin(turnAngle)
      turnCos = Math.cos(turnAngle)
      head.position
        .copy(origin)
        .sub(pivot)
        .applyAxisAngle(V(0, 0, 1), nod)
        .add(pivot)
      head.position.x -= reach
      head.position.y += bob - drop
      const lever = zebra ? 0.173 : 0.208
      axisX = head.position.x + lever
      head.position.x += lever * (1 - turnCos)
      head.position.z += lever * turnSin
      for (let i = 0; i < p.count; i++) {
        const j = i * 3,
          k = i * 4,
          px = rest[j],
          py = rest[j + 1],
          pz = rest[j + 2]
        const l = legs[(px < 0 ? 0 : 2) + (pz > 0 ? 1 : 0)]
        const w = weights[k + 3]
        turn(
          p,
          i,
          px +
            l.dx * weights[k] +
            l.bend * weights[k + 2] +
            w * ((px - pivot.x) * (c - 1) - (py - pivot.y) * s - reach),
          py +
            bob +
            (l.dy - bob) * weights[k + 1] +
            w * ((px - pivot.x) * s + (py - pivot.y) * (c - 1) - drop),
          pz + weights[k] * l.dz,
          w,
        )
      }
      p.needsUpdate = true
      geo.computeVertexNormals()
      follow()
      if (mane) mane(pivot, c, s, reach, drop, bob, turn)
      head.rotation.set(
        0.038 * Math.sin(1.62 * t),
        yaw,
        zebra
          ? 0.682 + 0.419 * feed + 0.032 * Math.sin(t * 4.31)
          : 0.083 + (winter ? -0.184 : 0.27) * feed + 0.039 * Math.sin(phase * tau),
        'YXZ',
      )
      focus
        .set(zebra ? -0.19 : -0.154, 0, 0)
        .applyQuaternion(head.quaternion)
        .add(head.position)
        .multiplyScalar(scale)
        .add(root.position)
      blink(lids, t)
      for (const [i, ear] of ears.entries())
        ear.rotation.y =
          (i ? 1 : -1) * (0.45 + 0.173 * Math.sin(3.7 * t + i) + 0.55 * bell(((t + i) % 6) - 2, 0.21))
      sway(t, walk, bob)
    },
  }
}
