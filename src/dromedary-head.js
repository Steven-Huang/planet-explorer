import * as T from 'three'
import { mesh, group, V } from './util'
import { bell, ease, profile, coat, noise, generator } from './dromedary-coat'

// Coordinates in the lateral study of the skull. Depth is the half breadth
// at each station, with separate sections for the mobile lower lip and jaw.
const scale = 1 / 745
const skull = profile([
  [117, 760, 760.1, 0.1],
  [120, 750, 772, 23],
  [130, 735, 780, 48],
  [143, 710, 782, 63],
  [159, 693, 781, 76],
  [185, 682, 775, 84],
  [214, 669, 765, 83],
  [236, 664, 764, 79],
  [264, 661, 778, 75],
  [303, 662, 794, 81],
  [341, 662, 817, 96],
  [386, 650, 842, 107],
  [450, 625, 857, 115],
  [496, 628, 844, 104],
  [532, 639, 815, 85],
  [561, 667, 775, 58],
  [585, 713, 713.1, 0.1],
])
const jaw = profile([
  [130, 799, 799.1, 0.1],
  [135, 789, 807, 30],
  [148, 781, 811, 50],
  [173, 772, 810, 60],
  [202, 755, 806, 64],
  [226, 750, 799, 63],
  [273, 755, 817, 56],
  [319, 766, 830, 58],
  [390, 765, 830, 54],
  [450, 782, 821, 38],
  [492, 805, 805.5, 0.1],
])
const seam = (x) => 762 + 20 * bell(x - 143, 55) + 0.43 * Math.max(0, x - 229)
const nostril = (x) => 713 - 0.16 * (x - 139) - 0.003 * (x - 166) ** 2
const crease = (x) => seam(x) - 22 - 2 * Math.sin(x * 0.1)
function width(x, y, row, lower = false) {
  const [, top, bottom, z] = row
  const h = (y - top) / (bottom - top)
  let r = z * Math.pow(Math.max(0, 4 * h * (1 - h)), lower ? 0.51 : 0.39)
  if (lower) return r
  const socket = bell(x - 351, 44) * bell(y - 720, 28)
  const bridge = bell(x - 176, 31),
    dy = y - nostril(x)
  const relief =
    12 * bell(x - 358, 52) * bell(y - 697, 12) -
    17 * socket +
    6 * bell(x - 366, 47) * bell(y - 739, 11) +
    9 * bell(x - 432, 60) * bell(y - 765, 44) +
    bridge * (9 * bell(dy + 8, 6) + 6 * bell(dy - 8, 5) - 15 * bell(dy, 4.4)) -
    6 * bell(y - crease(x), 5) * bell(x - 236, 52) +
    7 * bell(y - seam(x) + 10, 9) * bell(x - 205, 70) -
    1.2 * bell(x - 350 - (y - 746) * 0.13 + 2 * Math.sin(0.17 * y), 2.3) * bell(y - 760, 30)
  return r + (relief + 0.78 * noise(x * 0.09, y * 0.08)) * ease(0, 0.12, Math.min(h, 1 - h))
}
const toWorld = (x, y, z) => [(x - 485) * scale, (721 - y) * scale, z * scale]
function headGeometry() {
  const pts = [],
    indices = []
  function section(from, to, shape, lower) {
    const n = 144
    for (let x = from; x <= to; x += 2) {
      const row = shape(x)
      for (let j = 0; j < n; j++) {
        const t = (2 * Math.PI * j) / n
        const y = row[1] + (row[2] - row[1]) * (0.5 - 0.5 * Math.cos(t))
        const z = Math.sign(Math.sin(t)) * width(x, y, row, lower)
        const split = lower ? 0 : 9 * bell(z, 5) * bell(x - 125, 21) * bell(y - 764, 33)
        const k = pts.length / 3,
          l = j === n - 1 ? k - n + 1 : k + 1
        pts.push(...toWorld(x + split, y, z))
        if (x > from) indices.push(k - n, l - n, k, k, l - n, l)
      }
    }
  }
  section(117, 585, skull, false)
  section(130, 492, jaw, true)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
const beige = new T.Color(0xf6cea0),
  umber = new T.Color(0x422318),
  black = new T.Color(0x1c0e0b)
function pigment(u, v, w) {
  const x = u / scale + 485,
    y = 721 - v / scale,
    z = Math.abs(w / scale)
  const c = new T.Color(0xbd7f53)
  const fold = bell(x - 352 - 0.12 * (y - 740) + 2 * Math.sin(y * 0.17), 2.7) * bell(y - 752, 28)
  const socket = bell(x - 349, 52) * bell(y - 720, 31)
  const lip = bell(y - seam(x), 6) * bell(x - 186, 86)
  const nose = bell(y - nostril(x), 4.5) * bell(x - 172, 26)
  c.lerp(
    beige,
    0.42 * bell(y - 788, 41) * bell(x - 342, 123) +
      0.32 * bell(y - 696, 16) * bell(x - 390, 60) +
      0.27 * bell(y - 811, 21) * bell(x - 205, 76),
  )
  c.lerp(
    umber,
    Math.min(
      0.96,
      0.37 * bell(x - 150, 84) +
        0.38 * bell(y - 650, 46) +
        1.13 * socket +
        0.35 * bell(y - crease(x), 5) * bell(x - 229, 39) +
        0.26 * fold,
    ),
  )
  c.lerp(
    black,
    Math.min(
      1,
      1.64 * nose * ease(30, 65, z) + 1.07 * lip + 0.18 * fold + 0.43 * bell(z, 7) * bell(x - 125, 20),
    ),
  )
  c.lerp(umber, 0.36 * ease(468, 566, x) * ease(674, 811, y))
  c.multiplyScalar(1 - 0.36 * bell(y - 844, 22))
  return c
}

// Tapered eyelashes, whiskers and ear down share one draw call per group.
function filaments(parent, paths) {
  const pts = [],
    idx = [],
    rgb = []
  for (const [a, b, c, r, col] of paths) {
    const color = new T.Color(col),
      dir = c.clone().sub(a).normalize()
    const axis = V(0, 1, 0).cross(dir).normalize(),
      other = V().crossVectors(axis, dir)
    for (let i = 0; i <= 4; i++) {
      const t = i / 4
      const p = a
        .clone()
        .multiplyScalar((1 - t) ** 2)
        .addScaledVector(b, 2 * (1 - t) * t)
        .addScaledVector(c, t * t)
      for (let j = 0; j < 4; j++) {
        const angle = (j * Math.PI) / 2,
          k = pts.length / 3,
          l = j === 3 ? k - 3 : k + 1
        pts.push(
          ...p
            .clone()
            .addScaledVector(axis, r * (1 - t) * Math.cos(angle))
            .addScaledVector(other, r * (1 - t) * Math.sin(angle))
            .toArray(),
        )
        rgb.push(color.r, color.g, color.b)
        if (i) idx.push(k - 4, l - 4, k, k, l - 4, l)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(
    parent,
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
  ).userData.fiber = true
}
function eye(parent, s, random) {
  const n = 56,
    m = 32,
    geo = new T.BufferGeometry(),
    pts = [],
    colors = [],
    idx = [],
    lashes = []
  const groupEye = group(parent, ...toWorld(351, 720, 0))
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1,
      x = 351 + 25 * u
    const arc = Math.pow(Math.max(0, 1 - u * u), 0.72)
    for (let j = 0; j <= m; j++) {
      const t = j / m,
        v = 2 * t - 1
      const y = 720 + 3 * u + arc * (v * 11.4 + 2)
      const depth = width(x, 720, skull(x)) + arc * (12 + 7 * (1 - v * v)) + 3 * bell(v + 1, 0.33)
      const edge = Math.max(0, 1 - 7 * Math.min(t, 1 - t))
      const iris = new T.Color(0x462616).lerp(
        black,
        0.68 * ease(12, 21, Math.abs(29 * u)) + 0.3 * (1 - t),
      )
      iris.lerp(new T.Color(0x0d0909), bell(v, 0.43) * bell(u, 0.55))
      iris.lerp(umber, edge)
      iris.lerp(new T.Color(0xfff7e9), 0.73 * bell(u + 0.26, 0.081) * bell(v + 0.16, 0.119))
      const k = pts.length / 3
      pts.push((x - 351) * scale, (720 - y) * scale, s * depth * scale)
      colors.push(iris.r, iris.g, iris.b)
      if (i && j) idx.push(k - m - 2, k - m - 1, k, k - m - 2, k, k - 1)
    }
    if (i % 2 === 0 && i > 0 && i < n) {
      const p = V().fromArray(pts, i * (m + 1) * 3)
      const len = (0.021 + random() * 0.016) * arc
      lashes.push([
        p,
        p.clone().add(V(-0.003, -0.005, s * 0.016)),
        p.clone().add(V((u - 0.5) * 0.023, len * 0.38, s * len)),
        0.00138,
        0x27150f,
      ])
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(
    groupEye,
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide }),
  )
  for (const top of [-1, 1]) {
    const rim = [],
      faces = [],
      tints = []
    for (let i = 0; i <= n; i++) {
      const u = (2 * i) / n - 1
      const arc = Math.pow(Math.max(0, 1 - u * u), 0.72)
      const k = (i * (m + 1) + (top === -1 ? 0 : m)) * 3
      const x = pts[k] / scale + 351
      for (let j = 0; j <= 6; j++) {
        const v = j / 6
        const y = 720 - pts[k + 1] / scale + top * v * (5 + 7 * arc)
        const z =
          T.MathUtils.lerp((s * pts[k + 2]) / scale, width(x, y, skull(x)) - 1, v) +
          3 * arc * Math.sin(v * Math.PI)
        const id = rim.length / 3
        rim.push(pts[k], (720 - y) * scale, s * z * scale)
        const c = black.clone().lerp(top === -1 ? umber : new T.Color(0x956144), v)
        tints.push(c.r, c.g, c.b)
        if (i && j) faces.push(id - 8, id - 7, id, id - 8, id, id - 1)
      }
    }
    const lid = new T.BufferGeometry()
    lid.setAttribute('position', new T.Float32BufferAttribute(rim, 3))
    lid.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    lid.setIndex(faces)
    lid.computeVertexNormals()
    mesh(groupEye, lid, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }))
  }
  filaments(groupEye, lashes)
  return groupEye
}
function auricle(parent, s, random) {
  const ear = group(parent, ...toWorld(487, 690, 94 * s))
  const pts = [],
    rgb = [],
    idx = [],
    tufts = []
  const n = 48
  for (let i = 0; i <= 26; i++) {
    const r = i / 26
    for (let j = 0; j < n; j++) {
      const t = (Math.PI * 2 * j) / n
      const x = 0.048 * r * Math.cos(t),
        y = 0.063 * r * Math.sin(t)
      const z =
        s *
        (0.015 + 0.036 * bell(r - 0.81, 0.19) + 0.013 * bell(x + 0.012, 0.01) * bell(y - 0.017, 0.027))
      const k = pts.length / 3,
        l = j === n - 1 ? k - n + 1 : k + 1
      pts.push(x + 0.32 * y, y, z)
      const c = umber
        .clone()
        .lerp(new T.Color(0xd59a67), ease(0.28, 0.94, r))
        .multiplyScalar(0.6 + random() * 0.62)
      rgb.push(c.r, c.g, c.b)
      if (i) idx.push(k - n, l - n, k, k, l - n, l)
      if (random() < 0.47) {
        const p = V(x + 0.32 * y, y, z)
        tufts.push([
          p,
          p.clone().add(V(0.003, 0.004, s * 0.007)),
          p.clone().add(V(0.011 * random(), random() * 0.021, s * 0.01)),
          0.0019,
          r > 0.77 ? 0xbd7d4d : 0x764427,
        ])
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  mesh(ear, geo, new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true }))
  filaments(ear, tufts)
  return ear
}
export function dromedaryHead(root) {
  const head = group(root),
    random = generator(64)
  coat(head, headGeometry(), pigment, true)
  const lids = [],
    ears = [],
    whiskers = []
  for (const s of [-1, 1]) {
    lids.push(eye(head, s, random))
    ears.push(auricle(head, s, random))
    for (let i = 0; i < 39; i++) {
      const x = 129 + random() * 72,
        y = 737 + random() * 34
      const start = V(...toWorld(x, y, s * width(x, y, skull(x))))
      whiskers.push([
        start,
        start.clone().add(V(-0.011, -0.001, s * 0.009)),
        start.clone().add(V(-0.037 * random(), -0.017 * random(), s * 0.023)),
        0.00065,
        i % 3 ? 0x69442d : 0xe7b789,
      ])
    }
  }
  filaments(head, whiskers)
  head.userData.animate = (t) => {
    const blink = Math.pow(Math.max(0, Math.cos(t * 1.73 + 0.37)), 196)
    for (const lid of lids) lid.scale.y = 1 - 0.97 * blink
    ears.forEach((ear, i) => {
      ear.rotation.y = (i ? 1 : -1) * (-0.5 + 0.27 * Math.max(0, Math.sin(t * 2.33 + i)) ** 10)
      ear.rotation.x = (i ? 1 : -1) * 0.27
    })
  }
  return head
}
