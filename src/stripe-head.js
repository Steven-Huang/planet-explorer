import { catMask } from './cat-masks'
import * as T from 'three'
import { group, mesh, ball, V, pi, tau } from './util'
import { stroke } from './habitat-shapes'
import { sculpt } from './sculpt'
import { bell, ease, noise, profile, generator } from './dromedary-coat'
import { band, wash, painted, black, white } from './stripe-coat'

const dark = 0x201617
const line = (g, c, rows, n = 19) => stroke(g, c, rows, n, 8).shape
// Each landmark is attached to the finished surface, including the hair pad
// under the whiskers. Head and limbs share an axis pointing aft.
function surfaceSampler(skin) {
  const ray = new T.Raycaster()
  return (x, y, z, front = false) => {
    ray.set(front ? V(-1, y, z) : V(x, y, 1), front ? V(1, 0, 0) : V(0, 0, -1))
    return ray.intersectObject(skin, false)[0]?.point ?? V(x, y, z)
  }
}
function eye(root, pos, s, angle, r, equine, winter) {
  const g = group(root, pos.x, pos.y, s * pos.z)
  g.rotation.y = s * angle
  const lid = group(g)
  const a = group(lid)
  a.scale.set(r, r * (equine ? 1 : 0.875), r)
  const c = equine ? 0x543824 : winter ? 0xae8a4d : 0xce963c
  ball(a, 0x190e0a, 0, 0, 0, 0.57, 0.872, 1.194)
  ball(a, new T.MeshStandardMaterial({ color: c, roughness: 0.26 }), -0.33, 0.028, 0, 0.367, 0.724, 0.865)
  ball(
    a,
    new T.MeshStandardMaterial({ color: 0x0c0909, roughness: 0.21 }),
    -0.569,
    0.032,
    0,
    0.181,
    equine ? 0.382 : 0.52,
    equine ? 0.69 : 0.492,
  )
  ball(a, new T.MeshBasicMaterial({ color: 0xfff5d9 }), -0.733, 0.304, 0.217 * s, 0.069, 0.093, 0.123)
  line(a, 0x211517, [
    [-0.19, -0.369, -s * 1.482, 0.053],
    [-0.426, 0.216, -s * 0.941, 0.166],
    [-0.476, 0.697, -s * 0.07, 0.139],
    [-0.314, 0.553, s * 0.895, 0.125],
    [-0.059, 0.416, s * 1.548, 0.026],
  ])
  line(a, 0x291917, [
    [-0.111, -0.381, -s * 1.392, 0.102],
    [-0.438, -0.614, s * 0.082, 0.11],
    [-0.309, -0.271, s * 0.934, 0.087],
    [-0.086, 0.382, s * 1.307, 0.039],
  ])
  return lid
}
function pinna(root, sign, zebra, winter) {
  const ear = group(
    root,
    zebra ? 0.032 : 0.039,
    zebra ? 0.132 : 0.198,
    sign * (zebra ? 0.115 : winter ? 0.204 : 0.18),
  )
  const geo = new T.SphereGeometry(1, 48, 36),
    p = geo.attributes.position,
    rgb = []
  const h = zebra ? 0.274 : winter ? 0.158 : 0.171,
    w = zebra ? 0.087 : 0.096
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      v = (p.getY(i) + 1) * 0.5,
      z = p.getZ(i)
    const rim = bell(x, 0.27),
      cup = ease(0.12, 0.915, -x)
    const c = new T.Color(zebra ? 0x282325 : 0x171314)
    c.lerp(new T.Color(zebra ? 0x846951 : 0x684939), cup)
    c.lerp(new T.Color(0xf9eacf), zebra ? rim : 0.72 * rim * ease(0.32, 0.86, v))
    c.lerp(new T.Color(0xfff3d6), ease(0.51, 0.75, x) * bell(v - 0.576, 0.195))
    const f = 0.66 + 0.31 * v + 0.31 * noise(z * 13, v * 23)
    rgb.push(c.r * f, c.g * f, c.b * f)
    p.setXYZ(
      i,
      0.049 * x + 0.062 * cup + 0.046 * v + 0.032 * x * (1 - ease(0.02, 0.32, v)),
      h * v - 0.031,
      z * w * (zebra ? 0.85 + 0.23 * v : 1.08),
    )
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.computeVertexNormals()
  mesh(ear, geo, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
  ear.rotation.set(sign * (zebra ? 0.431 : 0.624), sign * 0.274, zebra ? -0.741 : -0.076)
  const random = generator(58)
  for (let k = 0; k < 13; k++) {
    const u = k / 12,
      f = u * 0.53 + 0.216,
      d = 0.69 * Math.sin(k * 1.71),
      z = d * w * (zebra ? 0.85 + 0.23 * f : 1.08)
    const x = -Math.sqrt(1 - (2 * f - 1) ** 2 - d * d)
    const start = 0.049 * x + 0.062 * ease(0.12, 0.915, -x) + 0.046 * f
    line(
      ear,
      k % 4 ? 0xbd9b76 : 0xf5d6ac,
      [
        [start + 0.002, h * f - 0.031, z, 0.0021],
        [start - 0.013, h * f - 0.024, z * 0.83, 0.0013],
        [start - 0.018, h * (f + 0.166 * random()) - 0.02, z * 0.42, 0.0002],
      ],
      7,
    )
  }
  return ear
}
function tigerPaint(g, winter) {
  const gold = winter ? '#cb8b4e' : '#e47922'
  g.fillStyle = gold
  g.fillRect(-1, -1, 2, 2)
  wash(g, white, 0.19, -0.189, 0.584, 0.188)
  wash(g, white, 0.328, -0.071, winter ? 0.262 : 0.168, 0.166, -0.221)
  if (winter) {
    wash(g, white, 0.224, 0.109, 0.162, 0.167)
    wash(g, '#ae7039', 0.041, 0.127, 0.098, 0.176)
    wash(g, '#fffaef', 0.422, -0.053, 0.134, 0.155)
  }
  wash(g, white, 0.147, 0.106, 0.117, 0.102, -0.134)
  wash(g, white, 0.152, 0.002, 0.081, 0.048, 0.125)
  wash(g, '#984b22', 0.073, -0.061, 0.082, 0.128, -0.351)
  wash(g, '#f9e5bd', 0.077, -0.142, 0.101, 0.072)
  wash(g, black, 0.145, 0.054, 0.067, 0.046)
  // Crown, temple and the black tear-line framing the pale cheek.
  const marks = [
    [
      [0, 0.242, 0.016],
      [0.062, 0.258, 0.018],
      [0.137, 0.231, 0.023],
      [0.19, 0.223, 0],
    ],
    [
      [0.005, 0.193, 0.003],
      [0.048, 0.201, 0.016],
      [0.087, 0.19, 0.01],
      [0.145, 0.21, 0.015],
      [0.196, 0.184, 0],
    ],
    [
      [0, 0.164, 0.007],
      [0.042, 0.149, 0.011],
      [0.075, 0.158, 0],
    ],
    [
      [0.087, 0.074, 0],
      [0.08, 0.123, 0.009],
      [0.111, 0.17, 0.011],
      [0.172, 0.149, 0.009],
      [0.203, 0.141, 0],
    ],
    [
      [0.107, 0.092, 0],
      [0.149, 0.116, 0.009],
      [0.207, 0.105, 0.016],
      [0.236, 0.092, 0],
    ],
    [
      [0.157, 0.075, 0],
      [0.206, 0.068, 0.017],
      [0.25, 0.104, 0.022],
      [0.273, 0.146, 0],
    ],
    [
      [0.085, -0.056, 0],
      [0.101, 0.018, 0.012],
      [0.132, 0.041, 0.016],
      [0.177, 0.046, 0.009],
      [0.205, 0.079, 0],
    ],
    [
      [0.123, -0.017, 0],
      [0.165, -0.009, 0.01],
      [0.225, 0.031, 0.014],
      [0.265, 0.063, 0],
    ],
    [
      [0.129, -0.072, 0],
      [0.172, -0.061, 0.007],
      [0.21, -0.043, 0.011],
      [0.256, 0.013, 0.018],
      [0.307, 0.039, 0],
    ],
    [
      [0.176, -0.119, 0],
      [0.227, -0.091, 0.012],
      [0.285, -0.036, 0.021],
      [0.303, 0.036, 0.01],
      [0.363, 0.084, 0],
    ],
    [
      [0.199, -0.178, 0],
      [0.281, -0.121, 0.014],
      [0.351, -0.057, 0.019],
      [0.383, 0.028, 0.023],
      [0.444, 0.149, 0],
    ],
    [
      [0.271, -0.224, 0],
      [0.36, -0.149, 0.021],
      [0.414, -0.066, 0.019],
      [0.458, 0.1, 0.023],
      [0.53, 0.176, 0],
    ],
  ]
  if (winter) {
    marks.splice(
      0,
      5,
      [
        [0.005, 0.243, 0],
        [0.071, 0.215, 0.013],
        [0.138, 0.222, 0.016],
        [0.21, 0.209, 0],
      ],
      [
        [0, 0.148, 0.002],
        [0.016, 0.181, 0.009],
        [0.07, 0.198, 0.007],
        [0.132, 0.167, 0],
      ],
      [
        [0.066, 0.094, 0.001],
        [0.076, 0.133, 0.013],
        [0.107, 0.162, 0.009],
        [0.201, 0.185, 0],
      ],
      [
        [0.112, 0.112, 0.002],
        [0.154, 0.144, 0.01],
        [0.201, 0.129, 0.02],
        [0.241, 0.097, 0.002],
      ],
      [
        [0.085, 0.074, 0],
        [0.141, 0.093, 0.005],
        [0.213, 0.079, 0.013],
        [0.227, 0.11, 0],
      ],
    )
    marks.splice(
      8,
      2,
      [
        [0.254, -0.146, 0],
        [0.292, -0.081, 0.019],
        [0.277, -0.027, 0.015],
        [0.256, 0.053, 0.006],
        [0.302, 0.138, 0],
      ],
      [
        [0.277, -0.187, 0],
        [0.356, -0.064, 0.016],
        [0.347, 0.022, 0.019],
        [0.353, 0.101, 0.007],
        [0.39, 0.182, 0],
      ],
    )
  }
  for (const [i, row] of marks.entries())
    band(
      g,
      winter ? '#29201b' : black,
      row.map(([x, y, w]) => [x, y, w * (i === 0 ? 0.563 : winter ? 0.876 : 0.807)]),
    )
  if (winter) {
    wash(g, '#a36b42', 0.205, 0.006, 0.083, 0.082)
    wash(g, '#b07b4d', 0.093, 0.039, 0.061, 0.111)
    band(g, black, [
      [0.133, -0.049, 0],
      [0.104, 0.012, 0.009],
      [0.141, 0.052, 0.011],
      [0.179, 0.058, 0],
    ])
  }
  const rand = generator(winter ? 201 : 44)
  for (let i = 0; i < 35; i++) {
    const x = rand() * 0.1,
      y = 0.118 + rand() * 0.163
    wash(g, black, x, y, 0.002 + rand() * 0.006, 0.005 + rand() * 0.013)
  }
}
export function tigerHead(parent, winter) {
  return felineHead(parent, winter ? 37 : 28)
}
export function felineHead(parent, id) {
  const winter = id === 37,
    snow = id === 32,
    broad = snow || id === 29 || winter

  const root = group(parent)
  const field = sculpt([-0.494, -0.378, -0.455], [0.426, 0.39, 0.455], 0.0068)
  const m = field.mass
  // Wide zygomatic arches, a sloping bridge, two cheek pads and chin.
  m(0.026, 0.017, 0, 0.295, 0.279, broad ? 0.318 : 0.288)
  m(-0.125, 0.034, 0, 0.174, 0.168, 0.217, 0.323, 0.053)
  m(-0.234, -0.027, 0, 0.173, 0.099, 0.121, 0.503, 0.043)
  m(-0.094, -0.129, 0, 0.214, 0.128, 0.223, 0.037, 0.058)
  for (const s of [-1, 1]) {
    m(-0.065, -0.031, 0.193 * s, 0.192, 0.203, broad ? 0.148 : 0.116, 0.198, 0.055)
    m(-0.194, 0.11, 0.119 * s, 0.112, 0.061, 0.108, 0.324, 0.029)
    m(-0.299, -0.133, 0.078 * s, 0.118, 0.078, 0.104, 0.147, 0.024)
    m(-0.19, -0.12, 0.128 * s, 0.146, 0.085, 0.092, 0.116, 0.028)
    // The ear turns inside a fold of the textured scalp, above the cheek.
    m(0.056, 0.169, (broad ? 0.2 : 0.18) * s, 0.094, 0.073, 0.084, -0.22, 0.044)
    if (winter || snow) m(0.003, -0.091, s * 0.237, 0.187, 0.186, 0.116, 0.331, 0.061)
  }
  m(-0.245, -0.218, 0, 0.137, 0.064, 0.139, 0.047, 0.015)
  const geo = field.surface(),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const recess = bell(Math.abs(z) - 0.135, 0.049) * bell(y - 0.052, 0.036) * ease(0.12, 0.23, -x)
    p.setX(i, x + 0.026 * recess)
  }
  geo.computeVertexNormals()
  const { skin } = painted(
    root,
    geo,
    [-0.022, -0.349, 0.698, 0.37],
    (x, y, z) => {
      const a = Math.abs(z),
        u = a + ease(0.083, 0.279, a) * 0.72 * Math.max(0, x + 0.246)
      const crown = ease(0.13, 0.27, y) * Math.max(0, x + 0.217)
      return [
        u + 0.006 * noise(y * 92, x * 32) + 0.008 * noise(a * 31, y * 40),
        y + 0.006 * noise(72 * a, 41 * y) + 0.71 * crown,
      ]
    },
    (g) => (winter || id === 28 ? tigerPaint(g, winter) : catMask(g, id)),
    (x, y, z) => {
      const ruff = ease(0.17, 0.302, Math.abs(z)) * ease(-0.188, 0.023, x) * (1 - ease(0.052, 0.196, y))
      return (
        0.003 +
        ruff * (snow ? 0.057 : winter ? 0.071 : id === 58 ? 0.007 : 0.031) +
        bell(y + 0.232, 0.062) * (winter ? 0.029 : 0.012)
      )
    },
    true,
  )
  const locate = surfaceSampler(skin),
    lids = [],
    ears = []
  // Nose leather has a broad top, central cleft and recessed alae.
  const nose = new T.SphereGeometry(1, 52, 32),
    v = nose.attributes.position,
    rgb = []
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i)
    const d = bell(Math.abs(z) - 0.659, 0.187) * bell(y + 0.131, 0.27)
    const c = new T.Color(id === 58 || id === 30 ? 0x2e2320 : winter ? 0x955a53 : 0xaf6259).lerp(
      new T.Color(0x271717),
      Math.min(1, 0.94 * d + 0.42 * bell(z, 0.054) + 0.61 * ease(0.734, 0.96, -y)),
    )
    c.multiplyScalar(0.89 + 0.34 * noise(z * 29, y * 23))
    rgb.push(c.r, c.g, c.b)
    v.setXYZ(
      i,
      -0.389 + 0.046 * x + 0.009 * d,
      -0.087 + 0.052 * y + 0.025 * z * z,
      z * (winter ? 0.081 : 0.078) * (1 + 0.365 * y),
    )
  }
  nose.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  nose.computeVertexNormals()
  mesh(root, nose, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }))
  line(root, dark, [
    [-0.431, -0.101, 0, 0.008],
    [-0.409, -0.157, 0, 0.006],
    [-0.386, -0.188, 0, 0.009],
  ])
  for (const s of [-1, 1]) {
    const hit = locate(0, 0.053, 0.136, true)
    hit.x += 0.003
    lids.push(eye(root, hit, s, 0.508, winter ? 0.034 : 0.036, false, winter))
    const shell = pinna(root, s, false, broad)
    if (snow) shell.scale.setScalar(0.84)
    if (id === 58) shell.scale.set(0.81, 0.84, 0.93)
    ears.push(shell)
    line(root, 0x221718, [
      [-0.421, -0.092, s * 0.034, 0.003],
      [-0.418, -0.087, s * 0.05, 0.01],
      [-0.407, -0.071, s * 0.07, 0.004],
    ])
    const lip = []
    for (let j = 0; j <= 19; j++) {
      const a = (j * pi) / 38
      const y = -0.182 - 0.024 * Math.sin(2 * a) + 0.007 * Math.sin(a)
      const x = -0.391 + 0.22 * (1 - Math.cos(a))
      const pos = j < 9 ? locate(x, y, 0.163 * Math.sin(a), true) : locate(x, y, 0)
      lip.push([pos.x - 0.002, y, s * (pos.z + 0.002), 0.011 - 0.008 * (j / 19) ** 3])
    }
    line(root, dark, lip, 34)
    const rand = generator(29)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 6; k++) {
        const x = -0.393 + 0.021 * k + 0.008 * j,
          y = -0.109 - 0.025 * j - 0.006 * Math.cos(k)
        const hit = locate(x, y, 0)
        if (!hit.z) continue
        const z = hit.z * s
        ball(root, 0x402721, x, y, z, 0.0051, 0.004, 0.004)
        if ((k + j) % 3 === 1) continue
        const len = 0.131 + 0.151 * rand()
        line(
          root,
          0xfff3d9,
          [
            [x, y, z, 0.00125],
            [x - 0.056, y + 0.037 * rand(), z + s * len * 0.471, 0.0009],
            [x - 0.056 + 0.115 * rand(), y - 0.014 - 0.026 * j + 0.049 * rand(), z + s * len, 0.00031],
          ],
          14,
        )
      }
  }
  const dimensions = {
    29: [0.997, 1.042, 1.102],
    30: [1.159, 1.085, 1.12],
    32: [0.829, 0.98, 0.977],
    58: [0.807, 0.842, 0.742],
  }
  if (dimensions[id]) root.scale.set(...dimensions[id])
  return { root, lids, ears }
}
function zebraMask(g) {
  g.fillStyle = '#f7f3e7'
  g.fillRect(-1, -1, 2, 2)
  const ink = '#191819'
  for (let i = 0; i < 11; i++) {
    const x = -0.469 + i * 0.069
    band(g, ink, [
      [x - 0.108, 0.37, 0.017],
      [x - 0.06, 0.209, 0.018],
      [x, 0.093, 0.021],
      [x + 0.046, 0.012, 0.021],
      [x + 0.109, -0.126, 0.021],
      [x + 0.164, -0.333, 0.014],
    ])
  }
  wash(g, '#332822', -0.107, 0.029, 0.098, 0.057)
  wash(g, '#977e62', -0.529, -0.076, 0.193, 0.291)
  wash(g, '#302829', -0.642, -0.094, 0.211, 0.302)
}
export function zebraHead(parent) {
  const root = group(parent)
  const skull = profile([
    [-0.677, -0.079, -0.081, 0.006, 0.49],
    [-0.652, -0.015, -0.156, 0.088, 0.51],
    [-0.574, 0.016, -0.19, 0.135, 0.56],
    [-0.498, 0.013, -0.17, 0.121, 0.54],
    [-0.416, 0.044, -0.15, 0.107, 0.54],
    [-0.271, 0.109, -0.161, 0.121, 0.48],
    [-0.116, 0.186, -0.206, 0.155, 0.41],
    [0.037, 0.187, -0.19, 0.168, 0.45],
    [0.177, 0.103, -0.143, 0.121, 0.54],
    [0.236, 0.011, 0.004, 0.004, 0.51],
  ])
  const f = sculpt([-0.712, -0.282, -0.254], [0.285, 0.248, 0.254], 0.0063)
  f.loft(-0.677, 0.236, skull)
  for (const s of [-1, 1]) {
    f.mass(0.036, 0.107, s * 0.106, 0.072, 0.063, 0.052, -0.38, 0.029)
    f.mass(-0.051, -0.083, s * 0.107, 0.145, 0.121, 0.078, 0.11, 0.029)
    f.mass(-0.129, 0.086, s * 0.119, 0.089, 0.044, 0.046, 0.28, 0.019)
  }
  f.mass(-0.548, -0.17, 0, 0.105, 0.051, 0.105, 0.114, 0.017)
  const geo = f.surface(),
    p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const d = Math.hypot((x + 0.584) / 0.058, (y + 0.041 - 0.31 * (x + 0.584)) / 0.028)
    const relief =
      0.009 * bell(d - 1, 0.36) -
      0.021 * bell(d, 0.69) -
      0.009 * bell(x + 0.114, 0.049) * bell(y - 0.043, 0.031)
    p.setZ(i, z + Math.sign(z) * relief)
  }
  geo.computeVertexNormals()
  const { skin } = painted(
    root,
    geo,
    [-0.911, -0.323, 0.35, 0.353],
    (x, y, z) => {
      const bridge = ease(0.002, 0.153, y + 0.032) * ease(0.002, 0.175, -x)
      return [
        x - 0.184 * bridge * (1 - ease(0.004, 0.126, Math.abs(z))) + 0.012 * Math.sin(y * 22 + x * 8),
        y + 0.002 * noise(67 * x, 79 * y),
      ]
    },
    zebraMask,
    () => 0.002,
    true,
  )
  const lids = [],
    ears = [],
    locate = surfaceSampler(skin)
  for (const s of [-1, 1]) {
    const pt = locate(-0.119, 0.044, 0)
    pt.z += 0.004
    lids.push(eye(root, pt, s, 1.288, 0.033, true))
    ears.push(pinna(root, s, true))
    const nostril = [],
      lip = []
    for (let j = 0; j <= 15; j++) {
      const t = j / 15,
        x = -0.63 + 0.091 * t,
        y = -0.06 + 0.033 * t + 0.007 * Math.sin(pi * t)
      nostril.push([x, y, s * locate(x, y, 0).z, 0.003 + 0.013 * Math.sin(pi * t)])
      const u = -0.653 + 0.169 * t,
        v = -0.146 + 0.015 * t - 0.015 * Math.sin(pi * t)
      lip.push([u, v, s * locate(u, v, 0).z, 0.002 + 0.005 * Math.sin(pi * t)])
    }
    line(root, 0x0d0a09, nostril)
    line(root, 0x211517, lip)
  }
  return { root, lids, ears }
}
