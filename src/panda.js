import * as T from 'three'
import { group, ball, mesh, V, pi } from './util'
import { blink, fur, stroke } from './habitat-shapes'
import { feedingHead } from './bears'
import { ease, noise } from './dromedary-coat'

const black = 0x19191c
const up = V(0, 1, 0)

function sprig(parent) {
  const cane = group(parent)
  // The origin of the bamboo is the bite point. Nodes and foliage share
  // the stalk frame so that the animal can turn the cane in its paws.
  stroke(cane, 0x85963a, [
    [0, -1.02, 0, 0.024],
    [0, -0.44, 0, 0.022],
    [0, 0, 0, 0.019],
    [0, 0.58, 0, 0.011],
  ])
  for (let j = -4; j <= 2; j++) {
    const r = 0.022 - j * 0.002
    mesh(cane, new T.CylinderGeometry(r * 1.12, r, 0.018, 16), 0xb5b65a, 0, j * 0.234, 0)
  }
  const blade = new T.PlaneGeometry(1, 1, 2, 12)
  const p = blade.attributes.position
  for (let j = 0; j < p.count; j++) {
    const u = 0.5 + p.getY(j)
    p.setXYZ(
      j,
      p.getX(j) * Math.sin(pi * u),
      u,
      -0.33 * u * u + (j % 3 === 1 ? 0.062 : 0) * Math.sin(pi * u),
    )
  }
  blade.computeVertexNormals()
  for (let k = 0; k < 4; k++) {
    const s = k % 2 ? 1 : -1,
      y = k === 3 ? -0.89 : 0.401 + k * 0.085
    const twig = group(cane, 0, y, 0)
    twig.rotation.z = s * (0.72 + 0.12 * k)
    twig.rotation.y = k * 0.81
    stroke(
      twig,
      0x658531,
      [
        [0, 0, 0, 0.008],
        [0, 0.19, 0, 0.005],
        [0, 0.4, 0, 0.001],
      ],
      12,
      7,
    )
    for (let j = 0; j < 6; j++) {
      const leaf = mesh(
        twig,
        blade,
        new T.MeshStandardMaterial({ color: [0x689330, 0x8aaa40, 0x416f21][j % 3], side: T.DoubleSide }),
        0,
        0.087 + j * 0.052,
        0,
      )
      leaf.scale.set(0.045, 0.242 + 0.075 * Math.sin(j + k), 0.22)
      leaf.rotation.set(0.52 * Math.cos(4 * j), 0.5 * j, (j % 2 ? 1 : -1) * (0.98 - 0.15 * j))
    }
  }
  return cane
}

function arm(parent, s) {
  const upper = group(parent),
    lower = group(parent),
    paw = group(parent)
  fur(upper, [[0, 0.217, 0, 0.188, 0.318, 0.166]], black, 0.026, 0.013)
  fur(lower, [[0, 0.187, 0, 0.143, 0.312, 0.14, 0.035]], black, 0.026, 0.013)
  const digits = [
    [0, 0, 0, 0.124, 0.148, 0.112],
    [0.083, 0.04, -s * 0.076, 0.067, 0.079, 0.055],
  ]
  for (let j = -2; j <= 2; j++) {
    const y = j * 0.046,
      x = -0.083 + j * j * 0.006
    digits.push([x, y, -s * 0.043, 0.061, 0.039, 0.072, 0, 0.015])
    stroke(
      paw,
      0x786046,
      [
        [x - 0.039, y, -s * 0.079, 0.014],
        [x - 0.05, y, -s * 0.094, 0.009],
        [x - 0.034, y, -s * 0.113, 0.001],
      ],
      8,
      6,
    )
  }
  fur(paw, digits, black, 0.013, 0.009)
  const shoulder = V(-0.033, 1.13, s * 0.378),
    elbow = V(),
    fore = V(),
    axis = V(),
    out = V()
  function place(link, from, to, length) {
    axis.subVectors(to, from)
    link.position.copy(from)
    link.scale.y = axis.length() / length
    link.quaternion.setFromUnitVectors(up, axis.normalize())
  }
  return (cane, breath) => {
    shoulder.y = 1.13 + breath
    paw.rotation.copy(cane.rotation)
    paw.position
      .set(0.022, s === 1 ? -0.39 : 0.233, s * 0.104)
      .applyQuaternion(cane.quaternion)
      .add(cane.position)
    fore.subVectors(paw.position, shoulder)
    const d = fore.length()
    fore.normalize()
    out.set(0.09, -1, s * 0.69)
    out.addScaledVector(fore, -out.dot(fore)).normalize()
    const along = (d * d + 0.48 ** 2 - 0.453 ** 2) / (2 * d)
    elbow
      .copy(shoulder)
      .addScaledVector(fore, along)
      .addScaledVector(out, Math.sqrt(Math.max(0.001, 0.48 ** 2 - along ** 2)))
    place(upper, shoulder, elbow, 0.48)
    place(lower, elbow, paw.position, 0.453)
  }
}

export function feedingPanda(parent, ground) {
  parent.position.y = ground(0, 0)
  const chest = group(parent),
    head = group(parent)
  const ivory = 0xeee7d7,
    ink = new T.Color(black)
  fur(
    chest,
    [
      [0.101, 0.552, 0, 0.587, 0.571, 0.575],
      [0.1, 0.976, 0, 0.46, 0.586, 0.483, -0.23, 0.16],
      [0.534, 0.181, 0, 0.148, 0.141, 0.116, 0.39, 0.045],
    ],
    (x, y, z) => {
      const seam = y + 0.079 * x + 0.11 * Math.abs(z) + 0.047 * noise(10 * x + z, y * 19)
      return new T.Color(ivory).lerp(ink, ease(0.964, 1.008, seam) * (1 - ease(1.348, 1.409, seam)))
    },
    0.038,
    0.016,
  )
  const arms = []
  for (const s of [-1, 1]) {
    const leg = group(parent, 0, 0, s * 0.37)
    leg.rotation.y = s * 0.249
    const parts = [
      [0, 0.305, 0, 0.443, 0.322, 0.232, -0.097],
      [-0.427, 0.236, 0, 0.391, 0.212, 0.193, 0.27, 0.127],
      [-0.744, 0.184, 0, 0.176, 0.214, 0.178, -0.28, 0.071],
    ]
    for (let j = -2; j <= 2; j++)
      parts.push([-0.817, 0.324 - 0.014 * j * j, 0.073 * j, 0.118, 0.111, 0.061, -0.49, 0.035])
    fur(leg, parts, black, 0.03, 0.013)
    ball(leg, 0x362b2a, -0.907, 0.21, 0, 0.028, 0.095, 0.12).rotation.z = -0.18
    for (let j = -2; j <= 2; j++) {
      const y = 0.339 - 0.014 * j * j
      ball(leg, 0x493a35, -0.923, y, j * 0.073, 0.015, 0.044, 0.031)
      stroke(
        leg,
        0x5c4936,
        [
          [-0.861, y + 0.056, j * 0.073, 0.017],
          [-0.912, y + 0.071, j * 0.073, 0.012],
          [-0.954, y + 0.059, j * 0.073, 0.002],
        ],
        9,
        7,
      )
    }
    arms.push(arm(parent, s))
  }
  const face = feedingHead(head)
  const cane = sprig(parent),
    focus = V()
  return {
    focus,
    aim: 1.01,
    size: 3.18,
    yaw: -1.215,
    pitch: 0.115,
    lead: 0.103,
    update(t) {
      const phase = (t + 1.39) % 7.7
      const bite = ease(0.32, 1.57, phase) * (1 - ease(5.02, 6.21, phase))
      const chew = bite * (0.5 + 0.5 * Math.sin(11.6 * t))
      const breath = 0.012 * Math.sin(2.37 * t)
      chest.scale.y = 1 + breath
      head.position.set(-0.137, 1.578 + breath - 0.066 * bite + 0.012 * chew, 0)
      head.rotation.set(
        0.076 * Math.sin(t * 1.42),
        0.104 + 0.193 * Math.sin(0.91 * t),
        0.031 + 0.103 * bite + 0.022 * chew,
        'YXZ',
      )
      face.chew(chew)
      blink(face.lids, t)
      focus.set(-0.225, -0.058, 0).applyQuaternion(head.quaternion).add(head.position)
      cane.position.set(-0.398, -0.19, 0.012).applyQuaternion(head.quaternion).add(head.position)
      cane.position.y -= 0.323 * (1 - bite)
      cane.position.x -= 0.109 * (1 - bite)
      cane.rotation.set(
        -0.953 - 0.406 * bite + 0.093 * Math.sin(t * 1.43),
        0.055 * Math.sin(t),
        -0.121 + 0.071 * Math.cos(1.43 * t),
        'ZXY',
      )
      for (const pose of arms) pose(cane, breath)
    },
  }
}
