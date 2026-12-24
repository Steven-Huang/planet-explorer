import * as T from 'three'
import { V, group, ball, pi, tau } from './util'
import { ease, noise, profile, coat } from './dromedary-coat'
import { stroke } from './habitat-shapes'
import { sculpt } from './sculpt'
import { earShell } from './field-marks'

const rust = 0xb56c40,
  sand = 0xefd5ae,
  dark = 0x251e1c
const poll = V(-1.13, 0.425, 0),
  bindPitch = 0.38
const coatColor = (amount) => new T.Color(rust).lerp(new T.Color(sand), amount)

// Sculpt the muzzle, throat and shoulder in a single field. In the bind pose
// the face already slopes down a little, limiting the turn at either extreme.
function upperBody(torso) {
  const root = new T.Bone(),
    joint = new T.Bone()
  torso.add(root)
  root.add(joint)
  joint.position.copy(poll)
  joint.rotation.z = bindPitch
  joint.name = 'kangaroo-poll'
  const head = group(joint, -0.089, 0.042, 0)
  head.name = 'kangaroo-skull'
  head.updateMatrix()
  joint.updateMatrix()
  const bindFace = joint.matrix.clone().multiply(head.matrix)
  const faceLocal = bindFace.clone().invert()
  function face(x, y, w, h, d, a, smooth) {
    const v = V(x, y, 0).applyMatrix4(bindFace)
    return [v.x, v.y, 0, w, h, d, a + bindPitch, smooth]
  }
  const parts = group(torso)
  const point = V()
  // Shape the entire tail along the bind axis and merge the croup into it
  // before extracting the skin. Surface, fur and shading now cross the dock.
  const field = sculpt([-1.71, -0.48, -0.4], [1.86, 0.87, 0.4], 0.013)
  const tailProfile = profile([
    [0.094, 0.235],
    [0.264, 0.189],
    [0.398, 0.151],
    [0.802, 0.111],
    [1.192, 0.074],
    [1.562, 0.041],
    [1.747, 0.022],
    [1.787, 0.004],
  ])
  field.loft(0.094, 1.787, (x) => {
    const r = tailProfile(x)[1]
    return [x, r, -r, r, 0.5]
  })
  const volumes = [
    [-0.27, 0.005, 0, 0.777, 0.314, 0.269, 0.014],
    [0.02, -0.006, 0, 0.408, 0.347, 0.305, 0.09, 0.105],
    [-0.715, -0.012, 0, 0.377, 0.259, 0.226, -0.12, 0.103],
    [-0.904, 0.113, 0, 0.295, 0.187, 0.171, -0.75, 0.085],
    [-1.039, 0.285, 0, 0.268, 0.131, 0.132, -1.05, 0.074],
    [...poll.toArray(), 0.166, 0.127, 0.124, -1.04, 0.063],
    face(0.018, 0.012, 0.192, 0.16, 0.147, 0, 0.061),
    face(-0.107, -0.012, 0.141, 0.127, 0.119, 0.29, 0.048),
    face(-0.208, -0.047, 0.133, 0.084, 0.086, 0.17, 0.038),
    face(-0.17, -0.095, 0.15, 0.057, 0.085, 0.08, 0.028),
  ]
  for (const row of volumes) field.mass(...row)
  for (const sign of [-1, 1]) {
    const ridge = face(0.04 + 0.013 * sign, 0.116, 0.065, 0.052, 0.054, 0, 0.027)
    ridge[2] = sign * 0.066
    field.mass(...ridge)
  }
  coat(
    parts,
    field.surface(),
    (x, y, z) => {
      const { x: u, y: v } = point.set(x, y, z).applyMatrix4(faceLocal)
      const side = Math.abs(z)
      const throat = -x - 0.47 * y - 0.911
      const belly = ease(0.135, 0.284, -y + 0.028 * x - 0.13 * side)
      if (x > 0.16) {
        const underside = ease(0.03, 0.86, -y / tailProfile(x)[1])
        const tint = 0.36 * ease(0.19, 1.77, x) + 0.44 * underside
        return coatColor(T.MathUtils.lerp(belly, tint, ease(0.16, 0.54, x)))
      }
      const cream = Math.max(belly, ease(0.018, 0.166, throat) * ease(-0.24, 0.02, y))
      const cheek =
        ease(0.07, 0.107, side) *
        ease(0.006, 0.086, -u) *
        (1 - ease(0.195, 0.26, -u)) *
        (1 - ease(0.012, 0.036, Math.abs(v + 0.031 + 0.21 * (u + 0.1))))
      const chin = ease(0.046, 0.119, -v) * ease(-0.045, 0.116, -u)
      const pigment = coatColor(cream).lerp(
        coatColor(Math.max(chin, cheek)),
        ease(0.24, 0.368, y) * ease(0.93, 1.1, -x),
      )
      const mask = ease(0.219, 0.309, -u) * ease(0.175, 0.282, y)
      return pigment.lerp(new T.Color(0x594439), mask * 0.91)
    },
    false,
    (x, y) => (y > 0.33 ? 0.007 : 0.017 - 0.014 * ease(0.26, 1.724, x)),
  )
  // Both the coat fibres and surface follow the same continuously weighted
  // bones. The full-weight region includes the jaw, eyes, nose and ears.
  // Stations use the original tail's control points relative to the pelvis.
  const stations = [0.112, 0.382, 0.802, 1.192, 1.562, 1.772]
  const tail = stations.map((x) => {
    const bone = new T.Bone()
    root.add(bone)
    bone.position.x = x
    return bone
  })
  const skeleton = new T.Skeleton([root, joint, ...tail])
  torso.updateWorldMatrix(true, true)
  skeleton.calculateInverses()
  for (const source of [...parts.children]) {
    const geo = source.geometry,
      p = geo.attributes.position
    const ids = new Uint16Array(p.count * 4),
      weights = new Float32Array(p.count * 4)
    for (let i = 0; i < p.count; i++) {
      const along = (p.getY(i) - poll.y) * 0.81 - (p.getX(i) - poll.x) * 0.59
      const w = ease(-0.365, -0.058, along)
      ids[i * 4 + 1] = 1
      weights[i * 4] = 1 - w
      weights[i * 4 + 1] = w
      const x = p.getX(i)
      if (x <= stations[0]) continue
      let j = 0
      while (j < stations.length - 2 && x > stations[j + 1]) j++
      const u = Math.min(1, (x - stations[j]) / (stations[j + 1] - stations[j]))
      const blend = ease(0.128, 0.421, x)
      ids[i * 4 + 2] = j + 2
      ids[i * 4 + 3] = j + 3
      weights[i * 4] = 1 - blend
      weights[i * 4 + 2] = (1 - u) * blend
      weights[i * 4 + 3] = u * blend
    }
    geo.setAttribute('skinIndex', new T.BufferAttribute(ids, 4))
    geo.setAttribute('skinWeight', new T.BufferAttribute(weights, 4))
    const skin = new T.SkinnedMesh(geo, source.material)
    skin.name = source.userData.fiber ? 'kangaroo-fur' : 'kangaroo-skin'
    skin.userData = source.userData
    skin.frustumCulled = false
    if (skin.userData.fiber) skin.raycast = source.raycast
    else geo.addEventListener('dispose', () => skeleton.dispose())
    torso.add(skin)
    skin.bind(skeleton, torso.matrixWorld)
  }
  torso.remove(parts)
  ball(head, dark, -0.323, -0.033, 0, 0.039, 0.04, 0.077)
  const ears = []
  for (const sign of [-1, 1]) {
    ball(head, 0x411e0c, -0.086, 0.023, sign * 0.12, 0.036, 0.036, 0.026)
    ball(head, 0x140e0d, -0.096, 0.023, sign * 0.136, 0.026, 0.027, 0.014)
    ball(head, 0xfff8dd, -0.103, 0.034, sign * 0.149, 0.005)
    ball(head, 0x100e0f, -0.345, -0.03, sign * 0.046, 0.014, 0.009, 0.012)
    stroke(
      head,
      dark,
      [
        [-0.333, -0.085, 0.035 * sign, 0.003],
        [-0.279, -0.102, 0.07 * sign, 0.004],
        [-0.205, -0.106, 0.09 * sign, 0.0015],
      ],
      15,
      7,
    )
    const ear = group(head, 0.041 + 0.013 * sign, 0.119, 0.066 * sign)
    earShell(ear, 48, rust, true)
    ear.scale.set(0.96, 0.91, 0.81)
    ears.push({ ear, sign })
  }
  return { joint, head, ears, tail }
}

// Tint the limb from the hip down the shin, through the hock to the toes.
function limb(parent, shade, n = 40) {
  const tube = stroke(
    parent,
    rust,
    [
      [0, 0, 0, 0.1],
      [0, 1, 0, 0.03],
    ],
    n,
    24,
  )
  const g = tube.shape.geometry,
    uv = g.attributes.uv,
    colors = []
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getY(i),
      v = uv.getX(i)
    const c = shade(u, v).multiplyScalar(1 + 0.18 * noise(u * 52, v * 29))
    uv.setXY(i, v, 2 * u)
    colors.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  tube.shape.material.vertexColors = true
  tube.shape.material.color.set(0xffffff)
  return tube
}
function legs(parent, torso, s) {
  const arm = group(torso, -0.8, 0.025, s * 0.168)
  const fore = limb(arm, (u) => coatColor(0.12 + 0.73 * u).lerp(new T.Color(dark), ease(0.74, 0.99, u)), 24)
  fore.bend([
    [0, 0, 0, 0.073],
    [0.075, -0.19, s * 0.068, 0.067],
    [-0.01, -0.286, s * 0.071, 0.045],
    [-0.122, -0.345, s * 0.052, 0.031],
    [-0.129, -0.389, s * 0.052, 0.027],
  ])
  ball(arm, dark, -0.139, -0.384, s * 0.052, 0.044, 0.056, 0.037).rotation.z = -0.44
  for (let j = -1; j <= 1; j++)
    stroke(
      arm,
      dark,
      [
        [-0.142, -0.39, s * 0.052 + j * 0.019, 0.014],
        [-0.188, -0.418, s * 0.052 + j * 0.021, 0.01],
        [-0.19, -0.445, s * 0.052 + j * 0.022, 0.001],
      ],
      10,
      8,
    )
  const foot = group(parent)
  foot.name = 'kangaroo-toes'
  for (const [length, radius, z] of [
    [0.227, 0.036, 0],
    [0.163, 0.026, 0.045],
    [0.12, 0.018, -0.04],
  ]) {
    ball(foot, 0x392c25, -length * 0.32, 0, s * z, length * 0.62, radius, radius)
    stroke(
      foot,
      dark,
      [
        [-length * 0.77, 0, s * z, radius * 0.68],
        [-length, -0.004, s * z, 0.012],
        [-length - 0.022, -0.019, s * z, 0.002],
      ],
      10,
      8,
    )
  }
  const leg = limb(
    parent,
    (u) => coatColor(0.02 + 0.78 * ease(0.23, 0.62, u)).lerp(new T.Color(0x403026), ease(0.76, 1, u)),
    54,
  )
  leg.shape.name = 'kangaroo-hind-leg'
  return { arm, foot, leg, fore, s }
}

const stride = 1.84,
  support = 0.31,
  radius = 5,
  speed = 2.5
export function kangaroo(parent, ground) {
  const torso = group(parent),
    focus = V()
  torso.name = 'kangaroo-torso'
  const { joint, head, ears, tail } = upperBody(torso)
  const feet = [legs(parent, torso, -1), legs(parent, torso, 1)]
  const fleece = torso.getObjectByName('kangaroo-skin').material.map
  for (const skin of feet.flatMap(({ leg, fore }) => [leg.shape, fore.shape])) {
    skin.material.map = fleece
    skin.material.bumpMap = fleece
    skin.material.bumpScale = 0.0014
    skin.material.roughness = 0.96
  }
  const hip = V(),
    knee = V(),
    ankle = V(),
    axis = V()
  return {
    focus,
    size: 4.16,
    aim: 1.265,
    yaw: -0.352,
    update(t) {
      const distance = t * speed,
        angle = distance / radius,
        phase = (distance / stride) % 1
      const x = -radius * Math.sin(angle),
        z = radius * (1 - Math.cos(angle))
      parent.rotation.y = angle
      parent.position.set(x, ground(x, z), z)
      const stance = phase < support,
        u = stance ? 0 : (phase - support) / (1 - support)
      const f = phase / support,
        air = 4 * u * (1 - u),
        tuck = Math.sin(pi * u)
      // Match vertical velocity on either side of toe-off and touchdown.
      const lift = 0.37 * (stance ? (-4 * f * (1 - f) * support) / (1 - support) : air)
      const pitch = -0.45 + 0.39 * (0.5 - 0.5 * Math.cos(tau * (phase - 0.108)))
      torso.position.set(0.168, 0.92 + lift, 0)
      torso.rotation.z = pitch
      const nod = 0.064 + 0.031 * Math.cos(tau * phase + 0.25)
      joint.rotation.set(0, 0.104 * Math.sin(1.69 * t), nod - pitch, 'ZYX')
      for (const { ear, sign } of ears)
        ear.rotation.set(
          sign * 0.31,
          -sign * 0.45,
          -0.193 - 0.136 * sign + 0.073 * Math.cos(tau * phase - 0.71 + 0.25 * sign),
        )
      focus
        .copy(head.position)
        .applyQuaternion(joint.quaternion)
        .add(joint.position)
        .applyQuaternion(torso.quaternion)
        .add(torso.position)
      const top = torso.position.y
      const curl = 0.093 * Math.sin(tau * phase - 0.9)
      const tailPoint = (dx, dy, r) => {
        const y = ground(x + dx * Math.cos(angle), z - dx * Math.sin(angle)) - parent.position.y
        return [dx, Math.max(top + dy, y + r + 0.012), 0, r]
      }
      const path = [
        [0.28, top - 0.008, 0, 0.207],
        [0.55, top - 0.091, 0, 0.153],
        [0.97, top - 0.355 + curl, 0, 0.11],
        tailPoint(1.36, -0.558 + curl, 0.073),
        tailPoint(1.73, -0.644 - curl * 0.31, 0.04),
        tailPoint(1.94, -0.594 - curl, 0.015),
      ]
      const sn = Math.sin(pitch),
        cs = Math.cos(pitch)
      for (let i = 0; i < tail.length; i++) {
        const left = path[Math.max(0, i - 1)]
        const right = path[Math.min(path.length - 1, i + 1)]
        const dx = path[i][0] - torso.position.x,
          dy = path[i][1] - top
        tail[i].position.set(dx * cs + dy * sn, dy * cs - dx * sn, 0)
        tail[i].rotation.z = Math.atan2(right[1] - left[1], right[0] - left[0]) - pitch
      }
      for (const { arm, foot, leg, s } of feet) {
        arm.rotation.z = -0.075 - 0.063 * tuck + 0.06 * Math.cos(tau * phase)
        // Anchor the foot in world space during support, including on bends.
        // Its target advances one stride only while airborne.
        const advance = ease(0.13, 0.94, u)
        const delta = (0.248 + stride * (advance - phase)) / radius,
          r = radius - s * 0.206
        const fx = -r * Math.sin(delta),
          fz = radius - r * Math.cos(delta)
        const gx = x + fx * Math.cos(angle) + fz * Math.sin(angle),
          gz = z - fx * Math.sin(angle) + fz * Math.cos(angle)
        const kick = Math.sin(tau * u)
        const roll = stance ? 0 : tuck * (0.99 + 0.52 * kick)
        foot.rotation.set(0, delta, roll, 'YXZ')
        const extension = stance
          ? 0.34 + 0.49 * ease(0.45, 1, f) + 0.11 * (1 - ease(0, 0.54, f))
          : 0.83 - 0.38 * ease(0.28, 0.85, u) + 0.49 * tuck
        const floor = ground(gx, gz) - parent.position.y + 0.036
        // The heel trails the pelvis at first. Keep it below the knee while
        // the long foot swings through, even on the uphill part of the path.
        const heelDrop = 0.594 + 0.119 * ease(0.32, 0.94, u) - 0.149 * tuck
        const reach = top - heelDrop - 0.393 * Math.sin(extension)
        const clearance = floor + 0.36 * air
        const footY = stance ? floor : T.MathUtils.lerp(clearance, reach, ease(0, 0.64, tuck))
        foot.position.set(fx, footY, fz)
        ankle.set(0.393 * Math.cos(extension), 0.393 * Math.sin(extension), 0).add(foot.position)
        hip.set(0.168, top, s * 0.196)
        // Solve the two fixed links on the forward-bending branch of the knee.
        axis.subVectors(ankle, hip)
        axis.z = 0
        const span = axis.length()
        axis.normalize()
        const along = (span * span + 0.516 ** 2 - 0.673 ** 2) / (2 * span)
        const offset = Math.sqrt(Math.max(0, 0.516 ** 2 - along ** 2))
        knee.copy(hip).addScaledVector(axis, along)
        knee.x += axis.y * offset
        knee.y -= axis.x * offset
        knee.z = s * 0.215
        const row = (a, b, q, r) => [a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, a.z + (b.z - a.z) * q, r]
        leg.bend([
          [hip.x - 0.3 * (knee.x - hip.x), hip.y - 0.3 * (knee.y - hip.y), s * 0.112, 0.093],
          [hip.x, hip.y, s * 0.163, 0.217],
          row(hip, knee, 0.49, 0.196),
          row(hip, knee, 0.88, 0.134),
          row(knee, ankle, 0.106, 0.121),
          row(knee, ankle, 0.38, 0.093),
          row(knee, ankle, 0.86, 0.056),
          [...ankle.toArray(), 0.051],
          row(ankle, foot.position, 0.28, 0.044),
          row(ankle, foot.position, 0.86, 0.035),
          [...foot.position.toArray(), 0.033],
        ])
      }
    },
  }
}
