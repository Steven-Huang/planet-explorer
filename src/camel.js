import { coat as fibers, noise } from './dromedary-coat'
import * as T from 'three'
import { group, mesh, V, ball, tau, rand, canvas } from './util'
import { sculpt } from './sculpt'

const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const bell = (d, w) => Math.exp(-(d * d) / (w * w))
function coat(geo, face = false) {
  const p = geo.attributes.position,
    colors = [],
    uv = []
  const base = new T.Color(0x94603b)
  const brown = new T.Color(0x412614),
    cream = new T.Color(0xecd8ad)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = Math.abs(p.getZ(i))
    const c = base.clone()
    const ripple =
      0.035 * Math.sin(28 * x + 6 * Math.sin(13 * y)) + 0.042 * Math.cos(y * 22 + z * 12) + rand() * 0.063
    if (face) {
      c.lerp(
        cream,
        0.14 * bell(y - 0.018, 0.074) * bell(x + 0.29, 0.19) +
          0.54 * ease(0.04, 0.18, -y) +
          0.36 * bell(y - 0.115, 0.037) * bell(x + 0.14, 0.095),
      )
      c.lerp(brown, 0.68 * ease(0.33, 0.565, -x) + 0.54 * bell(x + 0.14, 0.09) * bell(y - 0.033, 0.056))
    } else {
      c.lerp(
        cream,
        0.52 * bell(y - 1.02, 0.28) * bell(x, 0.59) + 0.39 * bell(y - 1.82, 0.42) * bell(x + 1.43, 0.14),
      )
      c.lerp(
        brown,
        0.55 * ease(1.95, 2.49, y) * ease(-1.09, -0.65, x) +
          0.65 * bell(y - 0.66, 0.077) +
          0.75 * ease(0.1, 0.24, 0.28 - y) +
          0.26 * bell(y - 1.17, 0.12),
      )
      c.multiplyScalar(0.89 + 0.079 * Math.sin(8 * y + x * 3) + 0.12 * ease(0.06, 0.34, z))
    }
    c.multiplyScalar(0.96 + ripple)
    colors.push(c.r, c.g, c.b)
    uv.push(x * 0.97 + z * 0.37, y * 0.93 + 0.38 * z)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const g = canvas(512)
  g.fillStyle = '#dbdbdb'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 52000; i++) {
    const x = rand() * 512,
      y = rand() * 512
    g.strokeStyle = rand() > 0.48 ? '#ffffff60' : '#30200e44'
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + rand() * 5 + Math.sin(y * 0.1) * 2, y + rand() * 7 + 2)
    g.stroke()
  }
  const map = new T.CanvasTexture(g.canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.0024,
    roughness: 0.97,
    vertexColors: true,
  })
}
function line(parent, color, points, r) {
  return mesh(parent, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), 22, r, 7), color)
}
// A cupped pinna with an embedded base and a lighter folded rim.
function pinna(ear) {
  const geo = new T.SphereGeometry(1, 36, 28)
  const p = geo.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      u = (1 + p.getY(i)) / 2
    const cup = ease(0.11, 0.97, -x)
    const c = new T.Color(0x906041).lerp(new T.Color(0x482821), cup)
    c.lerp(new T.Color(0xe6c18c), bell(x, 0.24) * ease(0.17, 0.52, u))
    c.multiplyScalar(0.89 + 0.54 * noise(27 * z, 36 * u))
    colors.push(c.r, c.g, c.b)
    p.setXYZ(i, 0.044 * x + 0.051 * cup + 0.012 * u, 0.206 * u - 0.04, z * (0.053 + 0.01 * u))
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  mesh(ear, geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 }))
}
function faceModel(body) {
  const head = group(body, -1.5, 2.37, 0)
  const { mass: m, surface } = sculpt([-0.64, -0.32, -0.24], [0.24, 0.27, 0.24], 0.008)
  m(-0.024, 0, 0, 0.194, 0.18, 0.161)
  m(-0.178, -0.02, 0, 0.21, 0.159, 0.142, 0.32, 0.062)
  m(-0.323, -0.073, 0, 0.193, 0.118, 0.108, 0.315, 0.058)
  m(-0.454, -0.093, 0, 0.132, 0.099, 0.124, 0.18, 0.048)
  m(-0.332, -0.174, 0, 0.212, 0.057, 0.091, 0.126, 0.027)
  m(-0.089, -0.124, 0, 0.162, 0.083, 0.135, 0, 0.035)
  for (const s of [-1, 1]) {
    m(-0.518, -0.137, s * 0.047, 0.085, 0.061, 0.082, 0.14, 0.016)
    m(-0.14, 0.078, s * 0.125, 0.098, 0.042, 0.048, 0.115, 0.032)
    m(0.066, 0.104, s * 0.082, 0.074, 0.068, 0.065, -0.35, 0.042)
  }
  const geo = surface()
  mesh(head, geo, coat(geo, true))
  const lids = [],
    ears = []
  for (const s of [-1, 1]) {
    const ear = group(head, 0.076, 0.116, 0.083 * s)
    ear.rotation.set(s * 0.45, 0, -0.42)
    ears.push(ear)
    ear.rotation.y = 0.57 * s
    pinna(ear)
    const eye = group(head, -0.151, 0.045, 0.149 * s)
    eye.rotation.y = -s * 0.38
    lids.push(eye)
    ball(eye, 0x61432d, 0, 0, 0, 0.047, 0.033, 0.021)
    ball(
      eye,
      new T.MeshStandardMaterial({ color: 0x2b160d, roughness: 0.19 }),
      -0.003,
      0,
      0.008 * s,
      0.032,
      0.024,
      0.019,
    )
    ball(eye, 0x120d0a, -0.007, 0.002, 0.023 * s, 0.021, 0.012, 0.006)
    ball(eye, new T.MeshBasicMaterial({ color: 0xf0f8fc }), -0.019, 0.008, 0.027 * s, 0.0041)
    line(
      eye,
      0x392118,
      [
        [-0.048, 0, 0.003 * s],
        [-0.006, 0.025, 0.02 * s],
        [0.04, 0.005, 0.004 * s],
      ],
      0.005,
    )
    for (let i = -4; i <= 4; i++) {
      const x = i * 0.008,
        y = 0.02 - i * i * 0.00096
      line(
        eye,
        0x281812,
        [
          [x, y, 0.016 * s],
          [x - 0.006, y + 0.008, 0.031 * s],
          [x - 0.011, y + 0.016 + rand() * 0.006, 0.033 * s],
        ],
        0.0012,
      )
    }
    ball(head, 0x79513b, -0.526, -0.071, 0.094 * s, 0.051, 0.018, 0.015).rotation.z = 0.42
    ball(head, 0x362118, -0.53, -0.073, 0.103 * s, 0.035, 0.007, 0.009).rotation.z = 0.48
    line(
      head,
      0x41281a,
      [
        [-0.58, -0.179, 0.051 * s],
        [-0.542, -0.185, 0.102 * s],
        [-0.461, -0.174, 0.109 * s],
        [-0.382, -0.155, 0.091 * s],
        [-0.321, -0.134, 0.093 * s],
      ],
      0.005,
    )
    for (let j = 0; j < 14; j++) {
      const x = -0.54 + rand() * 0.066,
        y = -0.154 + rand() * 0.038
      const length = 0.013 + rand() * 0.035
      line(
        head,
        j % 2 ? 0x917050 : 0xc79e75,
        [
          [x, y, 0.111 * s],
          [x - length * 0.5, y - 0.014, 0.131 * s],
          [x - length, y - rand() * 0.036 - 0.015, (0.136 + rand() * 0.02) * s],
        ],
        0.00076,
      )
    }
  }
  head.userData.animate = (t) => {
    const blink = Math.pow(Math.max(0, Math.cos(1.77 * t + 1.8)), 280)
    for (const eye of lids) eye.scale.y = 1 - 0.9 * blink
    ears.forEach(
      (ear, j) => (ear.rotation.z = -0.42 + 0.28 * Math.pow(Math.max(0, Math.sin(t * 2.12 + j * 0.51)), 12)),
    )
  }
  return head
}
export function bactrianModel(parent, ground) {
  const { mass: m, surface } = sculpt([-1.86, -0.08, -0.56], [1.26, 2.68, 0.56], 0.018)
  // Barrel, withers, neck and the dorsal fat pads.
  m(-0.19, 1.485, 0, 0.87, 0.49, 0.374, -0.05)
  m(0.54, 1.52, 0, 0.503, 0.417, 0.338, 0.14, 0.155)
  m(-0.66, 1.55, 0, 0.421, 0.398, 0.314, -0.18, 0.12)
  m(-0.384, 1.984, 0, 0.32, 0.441, 0.234, -0.26, 0.12)
  m(0.397, 1.986, 0, 0.295, 0.485, 0.221, 0.12, 0.125)
  m(-1.024, 1.581, 0, 0.461, 0.243, 0.215, -0.23, 0.14)
  m(-1.307, 1.85, 0, 0.407, 0.174, 0.149, -1.201, 0.104)
  m(-1.417, 2.182, 0, 0.268, 0.144, 0.117, -1.417, 0.067)
  m(-1.472, 2.33, 0, 0.158, 0.132, 0.123, -0.47, 0.048)
  m(0.968, 1.692, 0, 0.105, 0.054, 0.061, -0.77, 0.045)
  // Broad upper muscles narrow into the knees, tendons and split foot pads.
  for (const s of [-1, 1])
    for (const front of [true, false]) {
      const z = s * 0.236
      if (front) {
        m(-0.74, 1.446, z, 0.178, 0.393, 0.138, -0.237, 0.109)
        m(-0.694, 1.128, z, 0.115, 0.236, 0.094, 0.294, 0.066)
        m(-0.737, 0.88, z, 0.073, 0.302, 0.067, -0.156, 0.051)
      } else {
        m(0.702, 1.471, z, 0.262, 0.403, 0.167, -0.26, 0.097)
        m(0.611, 1.193, z, 0.165, 0.276, 0.124, -0.41, 0.069)
        m(0.716, 0.928, z, 0.088, 0.351, 0.082, 0.439, 0.059)
      }
      const knee = front ? -0.779 : 0.849,
        ankle = front ? -0.752 : 0.774
      m(knee, 0.637, z, 0.084, 0.109, 0.076, 0.014, 0.038)
      m((knee + ankle) * 0.5, 0.405, z, 0.049, 0.257, 0.046, front ? 0.061 : -0.156, 0.032)
      m(ankle, 0.173, z, 0.061, 0.091, 0.054, 0.08, 0.032)
      m(ankle - 0.038, 0.111, z, 0.059, 0.084, 0.062, -0.72, 0.023)
      for (const side of [-1, 1]) m(ankle - 0.071, 0.052, z + side * 0.039, 0.13, 0.051, 0.052, 0.05, 0.017)
    }
  const geo = surface()
  const root = group(parent)
  root.scale.setScalar(0.965)
  root.position.x = 0.278
  const groom = fibers(
    root,
    geo,
    (x, y, z) => {
      const patch = noise(x * 9, y * 8 + z * 2) + noise(26 * x, 21 * y) * 0.45
      return new T.Color(0xa96c3c)
        .lerp(
          new T.Color(0x42281d),
          (0.65 * ease(1.907, 2.47, y) + 0.37 * bell(y - 0.65, 0.17) + 0.53 * ease(0.94, 1.26, -x)) *
            (1 - 0.79 * ease(2.12, 2.39, y) * ease(1.12, 1.36, -x)),
        )
        .lerp(new T.Color(0xd2a375), 0.56 * bell(y - 1.073, 0.232))
        .multiplyScalar(0.94 + 0.46 * patch)
    },
    false,
    (x, y) =>
      0.014 +
      ease(0.716, 1.42, y) *
        (1 - 0.89 * ease(2.09, 2.36, y) * ease(1.12, 1.36, -x)) *
        (0.031 +
          0.065 * ease(0.67, 1.18, -x) * (1 - ease(2.15, 2.4, y)) +
          0.027 * ease(1.873, 2.39, y) +
          0.034 * bell(y - 1.145, 0.162)),
  )
  const head = faceModel(root)
  const tail = group(root, 0.937, 1.731, 0)
  line(
    tail,
    0x875836,
    [
      [0, 0, 0],
      [0.064, -0.068, 0],
      [0.13, -0.19, 0],
      [0.15, -0.472, 0.016],
      [0.133, -0.704, 0.012],
    ],
    0.027,
  )
  for (let i = 0; i < 32; i++) {
    const z = (rand() - 0.5) * 0.077
    line(
      tail,
      i % 3 ? 0x412c22 : 0x68472a,
      [
        [0.139, -0.536, z * 0.24],
        [0.133 + rand() * 0.023, -0.69, z],
        [0.126 + rand() * 0.051, -0.751 - rand() * 0.113, z],
      ],
      0.004,
    )
  }
  // Attachment weights blend the traveling hoof into the shoulder, keeping
  // the skin continuous across the wrist and hock throughout each stride.
  const p = geo.attributes.position,
    bind = p.array.slice(),
    weights = new Float32Array(p.count * 4)
  const legs = []
  for (const front of [true, false]) for (const s of [-1, 1]) legs.push({ front, s, dx: 0, lift: 0 })
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = Math.abs(p.getZ(i))
    const thigh = ease(0.34, 0.67, Math.abs(x)) * (1 - ease(0.88, 1.28, Math.abs(x))) * ease(0.054, 0.183, z)
    weights[i * 4] = (1 - ease(0.12, 1.68, y)) * thigh
    weights[i * 4 + 1] = (1 - ease(0.54, 1.39, y)) * thigh
    weights[i * 4 + 2] = bell(y - 0.64, 0.248) * thigh
    weights[i * 4 + 3] = ease(0.95, 1.36, -x) * ease(1.49, 2.31, y)
  }
  let dist = 0
  const focus = V()
  return {
    focus,
    size: 4.36,
    yaw: -0.385,
    aim: 1.407,
    update(t, dt) {
      dist += dt * (0.655 + 0.069 * Math.cos(t * 0.83))
      const a = dist / 5.1,
        x = -5.1 * Math.sin(a),
        z = 5.1 * (1 - Math.cos(a))
      parent.position.set(x, ground(x, z), z)
      parent.rotation.y = a
      const step = dist / 1.31,
        bob = 0.017 * Math.sin(step * tau * 2),
        nod = 0.039 * Math.sin(step * tau + 0.34)
      for (const l of legs) {
        const phase = (step + (l.front ? 0.093 : 0) + (l.s > 0 ? 0.5 : 0)) % 1
        const u = Math.max(0, (phase - 0.644) / 0.356)
        l.dx = 1.31 * (phase - 0.322 - u * u * (3 - 2 * u))
        const fx = ((l.front ? -0.81 : 0.709) + l.dx) * 0.965 + 0.278,
          fz = l.s * 0.236 * 0.965
        l.lift =
          -0.008 +
          0.13 * Math.sin(u * Math.PI) +
          (ground(x + fx * Math.cos(a) + fz * Math.sin(a), z + fz * Math.cos(a) - fx * Math.sin(a)) -
            parent.position.y) /
            0.965
        l.bend = (l.front ? -0.148 : 0.126) * Math.sin(u * Math.PI)
      }
      head.position.y = 2.37 + bob + nod
      head.rotation.y = 0.176 * Math.sin(0.91 * t)
      head.rotation.z = nod + 0.032
      const yawSin = Math.sin(head.rotation.y),
        yawCos = Math.cos(head.rotation.y)
      focus
        .set(-0.239, 0, 0)
        .applyQuaternion(head.quaternion)
        .add(head.position)
        .multiply(root.scale)
        .add(root.position)
      tail.position.y = 1.731 + bob
      tail.rotation.x = 0.46 * Math.sin(t * 1.63)
      tail.rotation.z = 0.12 + 0.13 * Math.sin(t * 1.8)
      for (let i = 0; i < p.count; i++) {
        const j = 3 * i,
          k = 4 * i,
          leg = legs[(bind[j] < 0 ? 0 : 2) + (bind[j + 2] > 0 ? 1 : 0)]
        const neck = weights[k + 3],
          dx = bind[j] + 1.5,
          dz = bind[j + 2]
        p.setXYZ(
          i,
          bind[j] +
            leg.dx * weights[k] +
            leg.bend * weights[k + 2] +
            neck * (dx * (yawCos - 1) + dz * yawSin),
          bind[j + 1] + bob + (leg.lift - bob) * weights[k + 1] + nod * neck,
          dz + neck * (dz * (yawCos - 1) - dx * yawSin),
        )
      }
      p.needsUpdate = true
      geo.computeVertexNormals()
      groom()
      head.userData.animate(t)
    },
  }
}
