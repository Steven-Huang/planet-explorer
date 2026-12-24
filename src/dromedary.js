import * as T from 'three'
import { mesh, group, canvas, tau } from './util'
import { sculpt } from './sculpt'
import { dromedaryHead } from './dromedary-head'
import { profile, ease, bell, noise, coat, generator } from './dromedary-coat'

// Shoulder to hip, head and foot stations use the same rest space.
// [longitudinal position, top, underside, half breadth, height of max girth]
const trunk = profile([
  [-1.709, 2.03, 1.96, 0.04, 0.5],
  [-1.64, 2.128, 1.844, 0.11, 0.53],
  [-1.565, 2.143, 1.71, 0.138, 0.49],
  [-1.48, 2.069, 1.59, 0.15, 0.49],
  [-1.36, 1.852, 1.45, 0.154, 0.48],
  [-1.23, 1.714, 1.356, 0.16, 0.5],
  [-1.097, 1.68, 1.32, 0.17, 0.49],
  [-0.942, 1.739, 1.33, 0.191, 0.5],
  [-0.784, 1.861, 1.364, 0.23, 0.45],
  [-0.617, 2.046, 1.245, 0.282, 0.5],
  [-0.484, 2.122, 1.159, 0.31, 0.48],
  [-0.23, 2.19, 1.178, 0.369, 0.39],
  [-0.081, 2.244, 1.19, 0.39, 0.43],
  [0.016, 2.332, 1.201, 0.402, 0.419],
  [0.107, 2.336, 1.211, 0.406, 0.414],
  [0.207, 2.31, 1.236, 0.4, 0.419],
  [0.395, 2.173, 1.321, 0.35, 0.46],
  [0.582, 2.082, 1.466, 0.278, 0.46],
  [0.731, 1.986, 1.519, 0.263, 0.51],
  [0.868, 1.846, 1.577, 0.187, 0.52],
  [0.967, 1.73, 1.687, 0.044, 0.5],
])
const dark = new T.Color(0x422317),
  light = new T.Color(0xffd4a3)
function pigment(x, y, z) {
  const c = new T.Color(0xb6774d)
  const patch = noise(4 * x + z, 6 * y) + noise(19 * z + 3 * x, 15 * y) * 0.42
  const knee = bell(y - 0.67, 0.09),
    hip = bell(x - 0.74, 0.22)
  const leg = ease(0.3, 0.6, Math.abs(x)) * (1 - ease(1.07, 1.38, y))
  c.lerp(
    light,
    0.66 * leg +
      0.34 * bell(y - 1.2, 0.108) * bell(x, 0.47) +
      0.17 * bell(y - 1.84, 0.33) * bell(x - 0.197, 0.32),
  )
  c.lerp(
    dark,
    Math.min(
      0.96,
      0.52 * ease(1.7, 2.37, y) +
        0.39 * bell(y - 2.26, 0.21) * bell(x - 0.07, 0.33) +
        0.26 * hip +
        0.21 * bell(x + 1.3, 0.54) +
        0.34 * knee +
        0.65 * (1 - ease(0.036, 0.106, y)) +
        0.23 * ease(0.04, 0.36, -patch),
    ),
  )
  c.multiplyScalar(
    (1 + 0.39 * patch) * (0.58 + 0.42 * ease(0.02, 0.24, Math.abs(z)) + 0.37 * ease(1.67, 2.15, y)),
  )
  return c
}
const fore = { upper: [-0.465, 1.235], knee: [-0.563, 0.658], ankle: [-0.539, 0.149], dir: -1 }
const hind = { upper: [0.615, 1.245], knee: [0.927, 0.694], ankle: [0.861, 0.149], dir: 1 }
const spread = 0.219
function bodyGeometry() {
  const { mass: m, loft, surface } = sculpt([-1.8, -0.08, -0.52], [1.12, 2.52, 0.52], 0.0145)
  loft(-1.709, 0.967, trunk)
  for (const s of [-1, 1]) {
    const z = spread * s
    m(-0.525, 1.507, z, 0.177, 0.363, 0.129, -0.19, 0.119)
    m(-0.443, 1.332, z, 0.113, 0.235, 0.101, 0.236, 0.06)
    m(0.727, 1.598, z, 0.21, 0.36, 0.14, -0.293, 0.13)
    m(0.613, 1.337, z, 0.138, 0.261, 0.119, -0.279, 0.059)
    for (const leg of [fore, hind]) {
      const { upper, knee, ankle } = leg
      const bone = (a, b, w, d, smooth, pad) => {
        const dx = b[0] - a[0],
          dy = b[1] - a[1]
        m(
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          z,
          w,
          Math.hypot(dx, dy) / 2 + pad,
          d,
          Math.atan2(dx, -dy),
          smooth,
        )
      }
      bone(upper, knee, 0.071, 0.061, 0.043, 0.082)
      bone(upper, [(upper[0] + knee[0]) * 0.5, 1.005], 0.085, 0.081, 0.039, 0.094)
      m(...knee, z, 0.076, 0.094, 0.064, 0.09, 0.031)
      bone(knee, ankle, 0.042, 0.039, 0.031, 0.065)
      m(...ankle, z, 0.052, 0.073, 0.047, 0.06, 0.024)
      const x = ankle[0]
      m(x - 0.035, 0.095, z, 0.045, 0.079, 0.056, -0.62, 0.02)
      for (const side of [-1, 1]) {
        m(x - 0.064, 0.045, z + side * 0.037, 0.117, 0.042, 0.045, 0.028, 0.011)
        m(x - 0.158, 0.042, z + side * 0.039, 0.033, 0.032, 0.033, 0.04, 0.008)
      }
    }
  }
  const geo = surface(),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const shoulder = bell(x + 0.5 - 0.21 * (y - 1.42), 0.14) * bell(y - 1.43, 0.354)
    const crease = bell(x + 0.34 + 0.14 * (y - 1.4), 0.024) * bell(y - 1.425, 0.186)
    const haunch = bell(x - 0.661 - 0.46 * (y - 1.32), 0.089) * bell(y - 1.522, 0.292)
    const ribs = Math.sin(59 * x - 11 * y) * 0.0016 * bell(y - 1.62, 0.22) * bell(x, 0.29)
    const ripple = 0.007 * noise(14 * x, 13 * y) + 0.003 * noise(44 * x, 45 * y)
    const detail =
      (0.018 * shoulder - 0.016 * crease + 0.026 * haunch + ribs + ripple) * ease(0.07, 0.29, Math.abs(z))
    p.setZ(i, z + Math.sign(z) * detail)
    p.setY(i, Math.max(0.004, y + ripple * ease(1.85, 2.291, y)))
  }
  geo.computeVertexNormals()
  return geo
}

function tailModel(root) {
  // Keep the visible swing unchanged and bury the open first ring in the rump.
  const tail = group(root, 0.93, 1.777, 0)
  const random = generator(76)
  const verts = [],
    idx = [],
    colors = []
  for (let strand = 0; strand < 167; strand++) {
    const t0 = strand === 0 ? 0 : random() * 0.31 + 0.25
    const t1 = strand === 0 ? 0.69 : 0.77 + random() * 0.32
    const s = random() - 0.5,
      k = random() - 0.5
    const color = new T.Color(strand === 0 ? 0x764633 : strand % 3 ? 0x392016 : 0x603825).multiplyScalar(
      0.75 + random() * 0.63,
    )
    for (let j = 0; j <= 16; j++) {
      const t = t0 + ((t1 - t0) * j) / 16
      const r = (strand === 0 ? 0.038 : 0.0056) * (1 - 0.95 * (j / 16) ** 2)
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5,
          b = verts.length / 3,
          c = i === 4 ? b - 4 : b + 1
        verts.push(
          0.251 * t + 0.193 * t ** 4 + r * Math.cos(a) + k * 0.062 * t - (t === 0 ? 0.061 : 0),
          -1.12 * t + 0.424 * t ** 4 + s * 0.161 * t * t + r * Math.cos(a) * t * t - (t === 0 ? 0.022 : 0),
          r * Math.sin(a) + k * 0.109 * t,
        )
        colors.push(color.r, color.g, color.b)
        if (j) idx.push(b - 5, c - 5, b, b, c - 5, c)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(tail, geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
  return tail
}

const radius = 7.8,
  offset = 0.42,
  stride = 1.58,
  stance = 0.645
function length(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}
// Fix each support point to the ground on a curved track. Swing follows a
// smooth arc. Solve the two links by circle intersection in the sagittal plane.
function solve(leg, step, angle, body, ground, bob) {
  const {
    joint: { upper, knee, ankle, dir },
    s,
  } = leg
  const phase = (step + (s === 1 ? 0.5 : 0) + (dir < 0 ? 0 : 0.104)) % 1
  const u = Math.max(0, (phase - stance) / (1 - stance))
  const cycle = phase - stance / 2 - u * u * (3 - 2 * u)
  const swing = Math.sin(Math.PI * u)
  const turn = (cycle * stride) / radius
  const footX = ankle[0] + offset - 0.065,
    footZ = s * spread
  const x = footX * Math.cos(turn) + (radius - footZ) * Math.sin(turn)
  const z = radius + (footZ - radius) * Math.cos(turn) + footX * Math.sin(turn)
  const gx = body.x + x * Math.cos(angle) + z * Math.sin(angle)
  const gz = body.z - x * Math.sin(angle) + z * Math.cos(angle)
  leg.touchdown = leg.swinging && u === 0
  leg.swinging = u > 0
  leg.contact.set(gx, ground(gx, gz), gz)
  leg.pressure = 1 - ease(0, 0.13, swing * 0.176)
  leg.dx = x - footX
  leg.dz = z - footZ
  leg.lift = leg.contact.y - body.y - 0.008 + swing * (0.164 + 0.026 * Math.cos(u * Math.PI))
  leg.roll = swing * (0.33 + 0.175 * Math.cos(u * Math.PI))
  leg.hip = 0.32 * leg.dx
  const dx = ankle[0] + leg.dx - upper[0] - leg.hip,
    dy = ankle[1] + leg.lift - upper[1] - bob
  const distance = Math.hypot(dx, dy)
  const a = length(upper, knee),
    b = length(knee, ankle)
  const ratio = 0.5 + (a * a - b * b) / (2 * distance * distance)
  const bend = (dir * Math.sqrt(Math.max(0, a * a - (distance * ratio) ** 2))) / distance
  leg.kx = upper[0] + leg.hip + ratio * dx - bend * dy - knee[0]
  leg.ky = upper[1] + bob + ratio * dy + bend * dx - knee[1]
}
// A short trail of two-toed impressions on the sand. The four live shadow
// instances follow the same contact solution as the skin, even around bends.
function sandTracks(scene, ground) {
  const ctx = canvas(128)
  const grad = ctx.createRadialGradient(64, 64, 5, 64, 64, 63)
  grad.addColorStop(0, '#32180aee')
  grad.addColorStop(0.54, '#46201470')
  grad.addColorStop(1, '#59230f00')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  function layers(texture, count, opacity) {
    const mat = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(texture.canvas),
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
    const inst = new T.InstancedMesh(plane, mat, count)
    inst.frustumCulled = false
    inst.count = 0
    scene.add(inst)
    return inst
  }
  const shadows = layers(ctx, 4, 0.78)
  const stamps = canvas(128)
  stamps.filter = 'blur(3px)'
  for (const sign of [-1, 1]) {
    stamps.beginPath()
    stamps.ellipse(63, 64 + sign * 19, 52, 20, sign * 0.08, 0, tau)
    stamps.fillStyle = '#63351aba'
    stamps.fill()
    stamps.strokeStyle = '#ecc07b65'
    stamps.lineWidth = 4
    stamps.stroke()
  }
  const prints = layers(stamps, 28, 0.61),
    transform = new T.Object3D()
  let next = 0
  function place(batch, index, leg, a, w, d) {
    const { x, y, z } = leg.contact
    transform.position.set(x, y + 0.004, z)
    transform.rotation.set(
      Math.atan((y - ground(x, z + 0.09)) / 0.09),
      a,
      Math.atan((ground(x + 0.09, z) - y) / 0.09),
      'ZXY',
    )
    transform.scale.set(w, 1, d)
    transform.updateMatrix()
    batch.setMatrixAt(index, transform.matrix)
    batch.instanceMatrix.needsUpdate = true
    batch.count = Math.max(batch.count, index + 1)
  }
  return (legs, a) =>
    legs.forEach((leg, i) => {
      const r = Math.sqrt(leg.pressure)
      place(shadows, i, leg, a, 0.46 * r, 0.28 * r)
      if (leg.touchdown) {
        place(prints, next, leg, a, 0.315, 0.242)
        next = (next + 1) % 28
      }
    })
}
export function dromedary(parent, ground) {
  const root = group(parent, offset, 0, 0),
    geometry = bodyGeometry()
  const fur = coat(root, geometry, pigment)
  const head = dromedaryHead(root),
    tail = tailModel(root)
  const p = geometry.attributes.position,
    rest = p.array.slice()
  const weights = new Float32Array(p.count * 5)
  const legs = [fore, hind].flatMap((joint) => [-1, 1].map((s) => ({ joint, s, contact: new T.Vector3() })))
  const footprints = sandTracks(parent.parent, ground)
  const limb = (i) => (rest[i] < 0 ? 0 : 2) + (rest[i + 2] > 0 ? 1 : 0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = Math.abs(p.getZ(i)),
      k = 5 * i
    const { upper, knee, ankle } = legs[limb(i * 3)].joint
    const leg =
      (1 - ease(1.24, 1.86, y)) *
      ease(0.218, 0.397, Math.abs(x)) *
      ease(0.04, 0.152, z) *
      (1 - ease(1.015, 1.28, Math.abs(x)))
    const foot = T.MathUtils.clamp((knee[1] - y) / (knee[1] - ankle[1]), 0, 1)
    const hip = T.MathUtils.clamp((y - knee[1]) / (upper[1] - knee[1]), 0, 1)
    weights[k] = leg * foot
    weights[k + 1] = leg * (1 - hip - foot)
    weights[k + 2] = leg * hip
    weights[k + 3] = 1 - ease(0.1, 0.22, y)
    weights[k + 4] = ease(0.88, 1.59, -x)
  }
  let dist = 0,
    previousTime = -1
  return {
    aim: 1.35,
    head,
    offset,
    update(t, dt) {
      if (previousTime === t) return
      previousTime = t
      dist += dt * (0.847 + 0.046 * Math.cos(t * 0.71))
      const a = dist / radius,
        x = -radius * Math.sin(a),
        z = radius * (1 - Math.cos(a))
      parent.position.set(x, ground(x, z), z)
      parent.rotation.y = a
      const step = dist / stride,
        bob = 0.021 * Math.sin(tau * step * 2 + 0.8)
      const nod = 0.041 * Math.sin(tau * step * 2 - 0.37) + 0.026 * Math.cos(0.97 * t)
      const reach = 0.021 * Math.cos(step * tau * 2)
      for (const leg of legs) solve(leg, step, a, parent.position, ground, bob)
      footprints(legs, a)
      head.position.set(-1.57 + reach, 2.038 + bob + nod, 0)
      head.rotation.set(
        0.022 * Math.sin(t),
        0.068 * Math.sin(0.84 * t),
        0.015 + 0.061 * Math.cos(step * tau * 2),
      )
      tail.rotation.x = 0.38 * Math.sin(2.59 * t) + 0.16 * Math.sin(4.3 * t)
      tail.rotation.z = -0.11 + 0.137 * Math.sin(3 * t)
      tail.position.y = 1.777 + bob
      for (let i = 0; i < p.count; i++) {
        const j = i * 3,
          k = i * 5,
          l = legs[limb(j)]
        const foot = weights[k],
          knee = weights[k + 1],
          hip = weights[k + 2],
          neck = weights[k + 4]
        const roll = l.roll * weights[k + 3]
        const ax = rest[j] - l.joint.ankle[0],
          ay = rest[j + 1] - 0.149
        const rx = roll ? ax * (Math.cos(roll) - 1) - ay * Math.sin(roll) : 0
        const ry = roll ? ax * Math.sin(roll) + ay * (Math.cos(roll) - 1) : 0
        p.setXYZ(
          i,
          rest[j] + foot * l.dx + knee * l.kx + hip * l.hip + reach * neck + rx,
          rest[j + 1] + bob + (l.lift - bob) * foot + (l.ky - bob) * knee + nod * neck + ry,
          rest[j + 2] + l.dz * (foot + 0.52 * knee),
        )
      }
      p.needsUpdate = true
      geometry.computeVertexNormals()
      fur()
      head.userData.animate(t)
    },
  }
}
