import { kangaroo } from './kangaroo'
import { felineHead } from './stripe-head'
import { striped } from './striped'
import { muzzleDetail } from './muzzle-detail'
import { mane, elephantHead, earShell, plume } from './field-marks'
import { stroke, blink, fur as furry } from './habitat-shapes'
import { ease, coat } from './dromedary-coat'
import { sculpt } from './sculpt'
import * as T from 'three'
import { bear as walkingBear } from './bears'
import { dromedary } from './dromedary'
import { bactrianModel } from './camel'
import { mammal } from './mammal'
import { mesh, ball, group, V, pi, tau, clamp, rand } from './util'

const dark = 0x241b19,
  white = 0xffefcd
// Tapered curved forms with parallel transported frames for horns, noses and tails.
function sweep(parent, mat, keys, segments = 32) {
  const curve = new T.CatmullRomCurve3(keys.map((k) => V(...k.slice(0, 3))))
  const frames = curve.computeFrenetFrames(segments, false)
  const pts = [],
    indices = [],
    uv = [],
    sides = 14
  for (let i = 0; i <= segments; i++) {
    const t = i / segments,
      pos = curve.getPointAt(t),
      f = t * (keys.length - 1),
      j = Math.min(keys.length - 2, Math.floor(f))
    let r = T.MathUtils.lerp(keys[j][3], keys[j + 1][3], f - j)
    for (let k = 0; k <= sides; k++) {
      let a = (tau * k) / sides,
        v = pos
          .clone()
          .addScaledVector(frames.normals[i], Math.cos(a) * r)
          .addScaledVector(frames.binormals[i], Math.sin(a) * r),
        n = pts.length / 3
      pts.push(...v.toArray())
      uv.push(t, k / sides)
      if (i * k) indices.push(n - sides - 2, n - 1, n, n - sides - 2, n, n - sides - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return mesh(parent, geo, mat)
}
function connect(parent, m, r1, r2) {
  let o = mesh(parent, new T.CylinderGeometry(r1, r2, 1, 22), m)
  const down = V(0, -1, 0),
    delta = V()
  return (a, b) => {
    delta.subVectors(b, a)
    o.scale.y = delta.length()
    o.position.lerpVectors(a, b, 0.5)
    o.quaternion.setFromUnitVectors(down, delta.normalize())
  }
}
// Scatter short, tapered fibers in the local frame so they follow the mesh.
// The UV at each root samples the same markings as the underlying coat.
function groom(part, count, len) {
  const { position: P, normal: N, uv: UV } = part.geometry.attributes,
    idx = part.geometry.index
  const vertices = [],
    colors = [],
    st = [],
    normals = []
  const p = V(),
    n = V(),
    temp = V(),
    u = new T.Vector2(),
    a = V(),
    b = V(),
    strand = V(),
    w = V(),
    root = V()
  for (let i = 0; i < count; i++) {
    let tri = Math.floor((rand() * idx.count) / 3) * 3,
      r = rand(),
      q = rand()
    if (r + q > 1) {
      q = 1 - q
      r = 1 - r
    }
    p.setScalar(0)
    n.setScalar(0)
    u.setScalar(0)
    for (let j = 0; j < 3; j++) {
      const k = idx.getX(tri + j),
        f = j === 0 ? r : j === 1 ? q : 1 - r - q
      p.addScaledVector(temp.fromBufferAttribute(P, k), f)
      n.addScaledVector(temp.fromBufferAttribute(N, k), f)
      u.x += f * UV.getX(k)
      u.y += f * UV.getY(k)
    }
    n.normalize()
    const l = len * (0.35 + rand() * 0.77)
    strand
      .set(0.63, -0.66, rand() * 0.37 - 0.185)
      .projectOnPlane(n)
      .addScaledVector(n, 0.52 + rand() * 0.37)
      .normalize()
    w.crossVectors(n, strand)
      .normalize()
      .multiplyScalar(l * 0.15)
    root.copy(p).addScaledVector(n, -l * 0.05)
    a.copy(root).add(w)
    b.copy(root).sub(w)
    vertices.push(...a.toArray(), ...b.toArray(), ...p.addScaledVector(strand, l).toArray())
    for (let j of [0.78, 0.78, 1.09]) {
      let v = j * (0.8 + 0.28 * rand())
      colors.push(v, v, v)
      normals.push(...n.toArray())
      st.push(u.x, u.y)
    }
  }
  const geo = new T.BufferGeometry()
  for (let [key, arr, size] of [
    ['position', vertices, 3],
    ['normal', normals, 3],
    ['uv', st, 2],
    ['color', colors, 3],
  ])
    geo.setAttribute(key, new T.Float32BufferAttribute(arr, size))
  const coat = mesh(
    part,
    geo,
    new T.MeshStandardMaterial({
      color: part.material.color,
      map: part.material.map,
      vertexColors: true,
      side: T.DoubleSide,
    }),
  )
  coat.raycast = () => {}
}

// Rig, coat colour, shoulder height, half-depth, neck rise and pattern.
const breeds = {
  32: [29, 0xcccac1, 0.949, 0.441, 0.29, 29],
  33: [26, 0xe3b479, 1.39, 0.35, 0.61],
  34: [26, 0x3e3027, 1.17, 0.59, 0.24],

  37: [28, 0xd48a44, 1.078, 0.445, 0.27, 28],
  38: [25, 0x837878, 1.22, 0.63, 0.22],
  39: [26, 0xb86228, 1.4, 0.38, 0.7],
  43: [26, 0xe6ae57, 1.12, 0.54, 0.41],
  44: [26, 0xb36035, 1.36, 0.43, 0.61],

  50: [26, 0x67432e, 1.18, 0.59, 0.13],
  51: [26, 0x593e32, 1.5, 0.47, 0.56],
  52: [26, 0xebdcc3, 1.31, 0.398, 1.01],
  54: [20, 0x736553, 1.117, 0.405, 0.354],
  55: [20, 0xf1f4f6, 0.748, 0.39, 0.316],
  56: [20, 0xf2cc8a, 0.86, 0.31, 0.33],
  57: [26, 0x968c79, 1.082, 0.615, -0.062],
  58: [29, 0xe7a741, 1.208, 0.326, 0.24],
  59: [26, 0xfff6de, 1.31, 0.39, 0.52],
  61: [26, 0xad8b68, 1.37, 0.44, 0.69],
  62: [21, 0x776b62, 0.759, 0.38, -0.105],
  63: [21, 0x26232a, 1, 0.51, 0.16],
}
export function walker(parent, species, ground) {
  if ([26, 28, 37].includes(species)) return striped(parent, species, ground)
  if ([21, 22, 23].includes(species)) return walkingBear(parent, species, ground)
  if (species === 27) return dromedary(parent, ground)
  if (species === 45) return bactrianModel(parent, ground)
  if (species === 48) return kangaroo(parent, ground)
  if (species === 42) return pheasant(parent, ground)
  const breed = breeds[species]
  const [id, shade, level, depth, rise] = breed || [species]
  const bovine = [34, 43, 50].includes(species)
  const fox = id === 20,
    bear = id >= 21 && id <= 23,
    panda = id === 22,
    giraffe = id === 24,
    elephant = id === 25,
    zebra = id === 26,
    hoof = giraffe || zebra,
    cat = id >= 28,
    lion = id === 30
  const base =
    shade ??
    [
      0xc75a19, 0x764325, 0xf7f3df, 0xefe7d0, 0xe6a650, 0x898588, 0xfff8e8, 0xc78c50, 0xd58b41, 0xc99856,
      0xd8a152,
    ][id - 20]
  const height =
    level ??
    (species === 29
      ? 0.932
      : species === 30
        ? 1.043
        : giraffe
          ? 1.73
          : hoof
            ? 1.34
            : elephant
              ? 1.24
              : bear
                ? 0.94
                : cat
                  ? 1.022
                  : 0.87)
  const thick =
    depth ??
    (species === 29
      ? 0.432
      : species === 30
        ? 0.418
        : species === 28
          ? 0.41
          : elephant
            ? 0.66
            : bear
              ? 0.56
              : hoof
                ? 0.43
                : 0.357)
  const root = group(parent),
    body = group(root),
    joint = group(body, -0.72, 0.086, 0)
  root.scale.setScalar([51, 61, 59].includes(species) ? 0.84 : giraffe ? 0.69 : elephant ? 0.89 : 1)
  const scale = root.scale.x
  const neckH = rise ?? (giraffe ? 1.61 : zebra ? 0.65 : elephant ? 0.22 : bear ? 0.196 : cat ? 0.205 : 0.304)
  const neckL =
    { 24: 0.64, 33: 0.595, 39: 0.57, 51: 0.612, 52: 0.417, 57: 0.436, 58: 0.461, 62: 0.453 }[species] ??
    (hoof ? 0.53 : elephant ? 0.33 : bear ? 0.37 : cat ? 0.348 : 0.42)
  if (giraffe || species === 26 || species === 44)
    for (let j = 0; j < 28; j++)
      ball(joint, dark, 0.12 - (neckL * j) / 28, (neckH * j) / 28, 0, 0.076, 0.136, 0.047).rotation.z = -0.49
  const head = group(joint, -neckL, neckH, 0)
  const h =
    {
      56: 0.253,
      58: 0.232,
      28: 0.304,
      29: 0.315,
      30: 0.333,
      32: 0.289,
      37: 0.327,
      20: 0.252,
      54: 0.285,
      51: 0.305,
      52: 0.219,
      55: 0.267,
      33: 0.215,
      59: 0.217,
      63: 0.346,
    }[species] ??
    (species === 62
      ? 0.25
      : bovine || species === 57
        ? 0.328
        : elephant
          ? 0.485
          : bear
            ? 0.382
            : hoof
              ? 0.241
              : 0.292)
  const snout =
    {
      28: 0.221,
      29: 0.188,
      30: 0.238,
      32: 0.173,
      37: 0.224,
      58: 0.159,
      33: 0.304,
      39: 0.298,
      43: 0.388,
      59: 0.345,
      61: 0.417,
      54: 0.332,
      63: 0.21,
    }[species] ??
    (species === 62
      ? 0.68
      : species === 52
        ? 0.31
        : species === 56
          ? 0.222
          : species === 55
            ? 0.25
            : species === 51
              ? 0.555
              : species === 57
                ? 0.438
                : species === 63
                  ? 0.137
                  : bovine
                    ? 0.356
                    : hoof
                      ? 0.48
                      : fox
                        ? 0.316
                        : bear && !panda
                          ? 0.29
                          : 0.21)
  const short = [33, 39, 43, 51, 52, 61].includes(species)
  const tail = group(body, 0.901, 0.127 + 0.143 * thick, 0)
  tail.name = 'walker-tail'
  head.name = 'walker-head'
  const hide = mammal(body, {
    height,
    thick,
    neckH,
    neckL,
    base,
    species,
    id,
    hoof,
    cat,
    bear,
    elephant,
    bovine,
    fox,
    h,
    snout,
    tail,
    short,
  })
  const skull = cat ? felineHead(head, species) : null
  const { face } = hide
  if (lion) mane(body)
  if (!cat && !elephant && species !== 63)
    muzzleDetail(head, face, species, h * 0.56 + snout * 1.02, cat, fox, hoof)
  const flex = elephant ? elephantHead(head, species === 25, base) : null
  const ears = skull?.ears ?? [],
    eyes = skull?.lids ?? []
  if (!cat)
    for (let s of [-1, 1]) {
      let x = -h * (cat ? 0.932 : 0.773),
        y = 0.043,
        z = h * (cat ? 0.498 : 0.667)
      if (elephant) {
        x = -0.397
        z = 0.313
        y = 0.016
      }
      if (hoof) {
        x = -h * 0.49
        z = h * 0.84
      }

      const eye = group(head, x, y, s * z)
      {
        const dir = V(-0.69, 0, 0.724 * s),
          origin = eye.position.clone().addScaledVector(dir, 0.3)
        const hit = new T.Raycaster(origin, dir.negate()).intersectObject(face, false)[0]
        if (hit) eye.position.copy(hit.point).addScaledVector(dir, 0.008)
      }
      eyes.push(eye)
      if (fox) {
        eye.rotation.z = 0.15
        eye.scale.x = 1.05
        stroke(
          eye,
          0x241915,
          [
            [-0.062, -0.016, 0.009 * s, 0.001],
            [-0.039, 0.015, 0.027 * s, 0.009],
            [0.003, 0.033, 0.035 * s, 0.009],
            [0.041, 0.021, 0.024 * s, 0.007],
            [0.072, 0.028, 0, 0.001],
          ],
          18,
          7,
        )
        stroke(
          eye,
          0x3e2418,
          [
            [-0.049, -0.012, 0.014 * s, 0.005],
            [-0.009, -0.03, 0.03 * s, 0.006],
            [0.034, -0.016, 0.025 * s, 0.004],
            [0.064, 0.012, 0, 0.001],
          ],
          18,
          7,
        )
      }
      eye.rotation.y = -s * (hoof ? 0.41 : 0.77)
      let r = elephant ? 0.034 : bear ? 0.039 : species === 56 ? 0.041 : 0.033
      ball(eye, 0x271813, 0, 0, 0, r * 1.25, r, r * 0.82)
      ball(eye, 0x673a19, 0, 0, s * r * 0.44, r * 0.85, r * 0.83, r * 0.51)
      ball(eye, 0x100e11, 0, 0, s * r * 0.77, r * (hoof ? 0.72 : 0.55), r * (hoof ? 0.41 : 0.62), r * 0.32)
      ball(eye, new T.MeshBasicMaterial({ color: 0xffffff }), -0.009, 0.014, s * r, 0.005)
      sweep(
        eye,
        dark,
        [
          [-1.22 * r, 0, 0.31 * r * s, 0.002],
          [0, 0.91 * r, 0.56 * r * s, 0.006],
          [1.27 * r, 0, 0.31 * r * s, 0.002],
        ],
        9,
      )
      if (elephant) continue
      const ear = group(head, h * 0.238, h * 0.633, s * h * 0.453)
      ear.name = 'walker-ear'
      ears.push(ear)
      ear.rotation.z = -0.22
      if (fox || hoof) {
        ear.rotation.x = s * (fox ? 0.37 : 0.91)
        earShell(ear, species, base, fox)
        if (giraffe) {
          ear.scale.set(0.893, 1.21, 1.07)
          ball(head, 0x573112, 0, 0.41, s * 0.092, 0.052)
          mesh(head, new T.CylinderGeometry(0.03, 0.049, 0.193, 14), base, 0, 0.302, s * 0.092)
        }
      } else {
        const r = panda ? 0.133 : bear ? 0.088 : 0.083
        ball(ear, panda ? dark : base, 0, 0.039, 0, r * 0.65, r * 1.13, r)
        ball(ear, panda ? 0x342b2b : 0x9e634d, -r * 0.41, 0.041, 0, r * 0.32, r * 0.76, r * 0.65)
      }
    }
  if (fox || (cat && !lion)) plume(tail, species, base)
  else if (!short && !bear) {
    // A tapered switch with a continuous brush instead of a ball at the tip.
    const brush = hoof || lion
    const tuft = [34, 50, 44].includes(species)
    const length = giraffe ? 1.24 : elephant ? 1.02 : 0.91
    const rows = lion
      ? [
          [0, 0, 0, 0.081],
          [0.205, -0.077, 0, 0.065],
          [0.474, -0.345, 0, 0.049],
          [0.808, -0.572, 0, 0.045],
          [1.037, -0.587, 0, 0.043],
          [1.142, -0.536, 0, 0.077],
          [1.262, -0.415, 0, 0.002],
        ]
      : [
          [0, 0, 0, 0.073],
          [0.209, -0.084, 0, 0.053],
          [0.315, -0.228, 0, 0.037],
          [0.361, -length * 0.58, 0, 0.029],
          [0.414, -length * 0.78, 0, 0.028],
          [0.435, -length * 0.87, 0, brush ? 0.051 : 0.026],
          [0.5, -length, 0, 0.002],
        ]
    const { shape } = stroke(tail, 0xffffff, rows, 52, 18)
    const uv = shape.geometry.attributes.uv,
      colors = []
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getY(i)
      const color = new T.Color(base).lerp(new T.Color(dark), ease(tuft ? 0.22 : 0.68, tuft ? 0.46 : 0.83, u))
      colors.push(color.r, color.g, color.b)
    }
    shape.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    shape.material.vertexColors = true
    if (tuft || giraffe || elephant) {
      for (let j = 0; j < 21; j++) {
        const z = 0.05 * Math.cos(j * 2.4),
          dx = 0.046 * Math.sin(j * 2.4)
        const r = tuft ? 0.023 : 0.009
        stroke(
          tail,
          j % 4 ? 0x30221b : 0x57402f,
          [
            tuft ? [0.308, -0.226, z * 0.35, r] : [0.415, -length * 0.79, z * 0.24, r],
            [0.434 + dx, -length * 0.88, z, r * 1.14],
            [0.511 + 1.48 * dx, -length - 0.115 - 0.099 * Math.cos(j), z * 1.28, 0.001],
          ],
          13,
          6,
        )
      }
    }
  }
  if (breed) features(species, body, head, ears, tail, base, h)
  const { legs } = hide
  const focus = V()
  const grazer = [26, 33, 34, 39, 43, 44, 50, 52, 57, 59, 61].includes(species)
  const sniff = [20, 54, 55, 56, 62, 63].includes(species)
  const stride = elephant ? 0.931 : species === 58 ? 1.086 : hoof ? 1.122 : species === 55 ? 0.691 : 0.846
  const pace =
    {
      20: 0.74,
      25: 0.42,
      29: 0.435,
      32: 0.437,
      33: 0.875,
      34: 0.39,
      37: 0.457,
      38: 0.46,
      39: 0.724,
      50: 0.38,
      54: 0.934,
      56: 0.69,
      57: 0.411,
      58: 1.19,
      62: 0.37,
      63: 0.45,
    }[species] ?? 0.596
  const browseTongue = giraffe
    ? stroke(head, 0x473347, [
        [-0.64, -0.14, 0, 0.034],
        [-0.842, -0.14, 0, 0.016],
      ])
    : null
  const tongue =
    species === 62
      ? stroke(head, 0xb56c66, [
          [-0.81, -0.143, 0, 0.015],
          [-1.06, -0.14, 0, 0.001],
        ])
      : null
  if (species === 51)
    stroke(head, 0x453025, [
      [-0.085, -0.187, 0, 0.101],
      [-0.164, -0.416, 0, 0.073],
      [-0.123, -0.553, 0, 0.002],
    ])
  let speed = 0,
    dist = 0,
    bob = 0,
    v = 0,
    swing = 0,
    sv = 0
  const radius = 5.1
  return {
    focus,
    yaw: fox
      ? species === 56
        ? -0.928
        : -0.674
      : giraffe
        ? -0.31
        : elephant
          ? -0.634
          : cat
            ? -0.478
            : [34, 43, 50, 51, 59].includes(species)
              ? -0.88
              : -0.491,
    size: giraffe
      ? 4.44
      : [33, 39, 51, 59, 61].includes(species)
        ? species === 33
          ? 5.36
          : 5.03
        : hoof
          ? 4.49
          : species === 62
            ? 4.81
            : 4.27,
    aim:
      height * scale +
      (giraffe
        ? 0.38
        : [33, 39, 51, 59, 61].includes(species)
          ? species === 33
            ? 0.617
            : 0.49
          : hoof
            ? 0.116
            : 0.018),
    update(t, dt) {
      // Drive along a level loop, integrate speed and suspended body mass.
      const cycle = t % (cat ? 13 : elephant ? 15 : 11)
      const rest = ease(2.2, 3.77, cycle) * (1 - ease(7.62, 9.04, cycle))
      const activity = ease(3.71, 5.36, cycle) * (1 - ease(6.31, 7.68, cycle))
      this.lead =
        (cat ? -0.128 : 0) + activity * ([33, 39, 59, 61].includes(species) ? 0.44 : grazer ? 0.163 : 0)
      const run = species === 58 ? 1 + 1.63 * ease(0.17, 0.94, Math.sin(0.829 * t)) : 1
      speed = giraffe ? 0 : pace * (1 + 0.176 * Math.sin(t * 1.13)) * (1 - rest) * run
      dist += speed * dt
      const a = dist / radius,
        x = -radius * Math.sin(a),
        z = radius * (1 - Math.cos(a))
      parent.position.set(x, ground(x, z), z)
      parent.rotation.y = a
      const step = dist / scale / stride
      const walking = giraffe ? 0 : 1 - rest
      v += dt * (140 * (0.026 * Math.cos(step * 2 * tau) - bob) - 14 * v)
      bob += dt * v
      const stalk = cat && !lion ? 0.079 * activity : 0
      body.position.y = height + bob - stalk
      body.scale.y = 1 + 0.016 * Math.sin(t * 2.85)
      const browse = giraffe ? (1 + Math.sin(t * 1.5)) * 0.5 : 0
      const dip = grazer
        ? Math.atan2(neckH, neckL) +
          {
            26: 0.659,
            33: 0.747,
            34: 0.517,
            39: 0.648,
            43: 0.496,
            44: 0.628,
            50: 0.515,
            52: 0.518,
            57: 0.498,
            59: 0.746,
            61: 0.551,
          }[species]
        : sniff
          ? species === 62
            ? 0.059
            : 0.37
          : 0
      joint.rotation.z =
        0.041 * Math.sin(step * tau + 0.9) * (1 - rest) +
        activity * (dip + (cat ? 0.259 : elephant ? 0.119 : 0)) -
        0.146 * browse
      head.rotation.z =
        (species === 62 ? 0.34 : 0) + (grazer ? 0.152 : sniff ? 0.26 : 0) * activity - 0.14 * browse
      head.rotation.y =
        (cat ? 0.367 : fox ? 0.213 : 0) +
        (0.124 + 0.43 * rest * (grazer || sniff ? 0 : 1)) * Math.sin(t * 0.87)
      if (browseTongue)
        browseTongue.bend([
          [-0.64, -0.149, 0, 0.037],
          [-0.725 - 0.114 * browse, -0.147, 0, 0.028],
          [-0.754 - 0.188 * browse, -0.126 + 0.065 * browse, 0, 0.012],
        ])
      if (tongue)
        tongue.bend([
          [-0.863, -0.143, 0, 0.014],
          [-0.914 - 0.075 * activity, -0.151, 0, 0.012],
          [-0.939 - 0.153 * activity, -0.172 - 0.074 * activity * Math.sin(t * 11), 0, 0.002],
        ])
      flex?.(t)
      blink(eyes, t)
      focus
        .set(-0.18, 0, 0)
        .applyQuaternion(head.quaternion)
        .add(head.position)
        .applyQuaternion(joint.quaternion)
        .add(joint.position)
        .multiply(body.scale)
        .add(body.position)
        .multiplyScalar(scale)
      sv += dt * (12 * (0.46 * Math.sin(step * tau) - swing) - 4.2 * sv)
      swing += dt * sv
      tail.rotation.y = (cat ? 0.165 : 0.62) * swing + (0.1 + 0.27 * rest) * Math.sin(t * (cat ? 1.46 : 2.27))
      tail.rotation.z = 0.126 * Math.sin(t * 1.92) + rest * 0.114
      ears.forEach(
        (ear, j) => (ear.rotation.y = (j ? 1 : -1) * ((cat ? 0.457 : 0.14) + 0.142 * Math.sin(t * 2.47 + j))),
      )
      for (const leg of legs) {
        const { front, sign } = leg
        let phase =
            (step + (front ? (species === 58 ? 0.067 : elephant ? 0.291 : 0.21) : 0) + (sign > 0 ? 0.5 : 0)) %
            1,
          stance = species === 58 ? 0.65 - 0.104 * (run - 1) : elephant ? 0.713 : cat ? 0.602 : 0.63,
          u = clamp((phase - stance) / (1 - stance), 0, 1)
        let offset = (giraffe ? 0.23 : 1) * stride * (phase - stance * 0.5 - u * u * (3 - 2 * u))
        const fx = leg.x + offset,
          fz = leg.z
        const fy =
          (ground(
            x + scale * (fx * Math.cos(a) + fz * Math.sin(a)),
            z + scale * (fz * Math.cos(a) - fx * Math.sin(a)),
          ) -
            parent.position.y) /
            scale +
          (elephant ? 0.084 : cat ? 0.099 : 0.154) * walking * Math.sin(u * pi)
        leg.dx = offset
        leg.dy = (fy - bob + stalk + height * (body.scale.y - 1)) / body.scale.y
        leg.bend = (front ? -0.118 : 0.126) * Math.sin(u * pi) * walking
      }
      hide.pose(joint.rotation.z, head)
    },
  }
}

function features(id, body, head, ears, tail, base, h) {
  const paired = (mat, ...pts) => {
    for (const sign of [-1, 1])
      sweep(
        head,
        mat,
        pts.map(([x, y, z, r]) => [x, y, sign * z, r]),
      )
  }
  const size = (x, y, z) => ears.forEach((e) => e.scale.set(x, y, z))
  if (id === 33 || id === 59) {
    paired(
      dark,
      [0, 0.15, 0.084, 0.036],
      [0.095, 0.43, 0.139, 0.031],
      [id === 33 ? 0.09 : 0.29, 0.81, id === 33 ? 0.244 : 0.185, 0.017],
      [id === 33 ? 0.051 : 0.46, 1.11, id === 33 ? 0.341 : 0.218, 0.002],
    )
  }
  if ([34, 43, 50].includes(id)) {
    const wool = id === 43 ? 0xefa950 : id === 50 ? 0x452e22 : base

    furry(
      head,
      [
        [-0.017, 0.21, 0, 0.277, 0.156, 0.223],
        [-0.121, 0.146, 0, 0.165, 0.134, 0.235],
      ],
      wool,
      id === 43 ? 0.016 : 0.058,
      0.015,
    )
    if (id === 50)
      furry(
        head,
        [
          [-0.289, -0.203, 0, 0.173, 0.218, 0.13],
          [-0.31, -0.352, 0, 0.096, 0.132, 0.072],
        ],
        0x362117,
        0.074,
      )
    const horn = id === 50 ? 0.464 : id === 43 ? 0.545 : 0.789
    paired(
      id === 43 ? dark : id === 34 ? 0x75624a : 0xd3ba94,
      [0, 0.217, 0.112, 0.101],
      [0, 0.24, horn * 0.66, 0.071],
      [0, 0.34, horn, 0.046],
      [
        id === 43 ? 0.223 : -0.083,
        id === 50 ? 0.462 : id === 43 ? 0.39 : 0.636,
        horn * (id === 43 ? 0.74 : 0.925),
        0.002,
      ],
    )
    if (id === 34)
      for (const side of [-1, 1])
        for (let j = 0; j < 18; j++) {
          const x = j * 0.086 - 0.72
          sweep(
            body,
            base,
            [
              [x, -0.1, side * 0.436, 0.074],
              [x, -0.51, side * 0.4, 0.078],
              [x + 0.11, -0.76 - rand() * 0.18, side * 0.327, 0.002],
            ],
            9,
          )
        }
  }
  if ([39, 61].includes(id)) {
    const bone = id === 39 ? 0x704526 : 0xc29761
    paired(
      bone,
      [0, 0.167, 0.11, 0.048],
      [0.02, 0.43, 0.199, 0.04],
      [0.18, 0.62, 0.34, 0.034],
      [0.29, 0.959, 0.385, 0.002],
    )
    for (let i = 0; i < 3; i++) {
      let t = i / 3
      paired(
        bone,
        [0.018 + 0.18 * t, 0.42 + 0.24 * t, 0.2 + 0.15 * t, 0.032],
        [-0.01 + 0.129 * t, 0.52 + 0.23 * t, 0.21 + 0.18 * t, 0.021],
        [-0.16 + 0.22 * t, 0.65 + 0.42 * t, 0.22 + 0.21 * t, 0.002],
      )
    }
    if (id === 61)
      paired(
        bone,
        [0.006, 0.306, 0.157, 0.035],
        [-0.089, 0.297, 0.203, 0.025],
        [-0.34, 0.418, 0.23, 0.017],
        [-0.389, 0.524, 0.221, 0.001],
      )
  }
  if (id === 51) {
    const bone = 0x846039
    paired(
      bone,
      [0, 0.16, 0.139, 0.064],
      [0.02, 0.265, 0.364, 0.053],
      [0.086, 0.387, 0.623, 0.083],
      [0.154, 0.57, 0.786, 0.056],
    )
    for (const sign of [-1, 1]) {
      const palm = group(head, 0.094, 0.472, sign * 0.662)
      palm.rotation.x = sign * 0.754
      const blade = ball(palm, bone, 0, 0, 0, 0.343, 0.286, 0.044)
      blade.rotation.z = -0.263
      for (let j = -3; j <= 3; j++) {
        const x = j * 0.088,
          y = 0.183 - 0.009 * j * j
        sweep(palm, bone, [
          [x * 0.93, y * 0.73, 0, 0.06],
          [x * 1.22, y + 0.114, 0, 0.033],
          [x * 1.46, y + 0.248 + 0.06 * Math.cos(j * 2.5), -0.059 * sign, 0.003],
        ])
      }
    }
  }
  if (id === 44 || id === 52) {
    size(1, 1.48, 1)
    ears.forEach((e) => (e.rotation.x *= 0.48))
  }
  if (id === 54 || id === 55)
    furry(head, [[0.095, -0.124, 0, 0.212, 0.174, 0.236]], id === 55 ? white : 0x99897a, 0.039)
  if (id === 55) size(0.94, 0.79, 0.963)
  if (id === 56) size(1.4, 1.31, 1.73)
  if (id === 56) ears.forEach((e, i) => (e.rotation.x = (i ? 1 : -1) * 0.613))
  if (id === 52) furry(head, [[0.016, 0.183, 0, 0.192, 0.078, 0.149]], 0xe6d8c1, 0.038, 0.015)
  if (id === 57) {
    size(1, 1.241, 1.284)
    for (const x of [-0.54, -0.337]) {
      const y = x < -0.4 ? 0.582 : 0.315
      sweep(head, 0xddc5a4, [
        [x, x < -0.4 ? -0.06 : 0.071, 0, 0.106],
        [x - 0.031, y * 0.411, 0, x < -0.4 ? 0.077 : 0.051],
        [x - 0.065, y * 0.681, 0, 0.039],
        [x - (x < -0.4 ? 0.158 : 0.083), y, 0, 0.004],
      ])
    }
  }
  if (id === 62) {
    size(0.53, 0.51, 0.54)
    furry(
      tail,
      [
        [0.265, -0.071, 0, 0.414, 0.205, 0.17, -0.16],
        [0.722, -0.214, 0, 0.57, 0.326, 0.184, -0.32, 0.127],
        [1.064, -0.356, 0, 0.421, 0.265, 0.146, -0.478, 0.114],
      ],
      (x, y) => new T.Color(0x372921).lerp(new T.Color(0x665148), ease(-0.32, 0.15, y)),
      0.119,
      0.018,
    )
    head.rotation.z = 0.34
  }
  if (id === 63) {
    sweep(head, base, [
      [-0.23, 0.065, 0, 0.182],
      [-0.433, -0.038, 0, 0.159],
      [-0.545, -0.158, 0, 0.103],
      [-0.564, -0.241, 0, 0.065],
    ])
    for (const side of [-1, 1]) ball(head, 0x090812, -0.593, -0.249, side * 0.026, 0.012, 0.022, 0.014)
    for (const e of ears) ball(e, white, 0, 0.121, 0, 0.052, 0.028, 0.068)
  }
}

function pheasant(parent, ground) {
  const feather = 0xcf2313,
    leg = 0xe49623,
    height = 0.74
  const body = group(parent),
    neck = group(body, -0.44, 0.145, 0)
  const tail = group(body, 0.39, 0.012, 0),
    head = group(neck)
  const feet = []
  const rise = 0.475
  head.position.set(-0.383, rise, 0)
  // The ruff is plumage on the throat, not a stack of rigid feather rings.
  const { mass, surface } = sculpt([-1.15, -0.48, -0.45], [0.83, 0.92, 0.45], 0.013)
  mass(0, 0, 0, 0.696, 0.326, 0.318, -0.124)
  mass(-0.318, 0.065, 0, 0.323, 0.344, 0.281, -0.13, 0.071)
  mass(-0.551, 0.255, 0, 0.215, 0.258, 0.202, 0.33, 0.067)
  mass(-0.621, 0.426, 0, 0.169, 0.226, 0.172, 0.316, 0.065)
  mass(-0.701, 0.548, 0, 0.184, 0.136, 0.141, -0.514, 0.054)
  mass(-0.823, 0.62, 0, 0.209, 0.143, 0.148, 0, 0.043)
  const plumage = surface(),
    p = plumage.attributes.position,
    bind = p.array.slice()
  const follow = coat(
    body,
    plumage,
    (x, y, z) => {
      const along = (y - 0.145) * 0.78 - (x + 0.44) * 0.63
      const band = Math.cos(79 * (y + 0.36 * (x + 0.62) - 0.12 * Math.abs(z)))
      const ruff = new T.Color(0xffa625).lerp(new T.Color(0x281d18), ease(0.05, 0.55, band))
      const crown = ease(0.413, 0.505, along - 0.16 * (x + 0.63))
      return new T.Color(feather).lerp(ruff, ease(0.12, 0.207, along)).lerp(new T.Color(0xffc829), crown)
    },
    false,
    () => 0.006,
  )
  const neckWeights = new Float32Array(p.count),
    skullWeights = new Float32Array(p.count)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 0.44,
      y = p.getY(i) - 0.145
    const along = y * 0.78 - x * 0.63
    neckWeights[i] = ease(-0.16, 0.363, along) * ease(-0.244, 0.108, -x)
    skullWeights[i] = ease(0.32, 0.48, along)
  }
  const v = V(),
    local = V()
  function preen() {
    for (let i = 0; i < p.count; i++) {
      if (!neckWeights[i]) continue
      v.fromArray(bind, i * 3).sub(neck.position)
      local.copy(v).sub(head.position).applyQuaternion(head.quaternion).add(head.position)
      v.lerp(local, skullWeights[i])
      const a = neckWeights[i] * neck.rotation.z,
        sn = Math.sin(a),
        cs = Math.cos(a)
      p.setXYZ(i, neck.position.x + cs * v.x - sn * v.y, neck.position.y + sn * v.x + cs * v.y, v.z)
    }
    p.needsUpdate = true
    plumage.computeVertexNormals()
    follow()
  }
  for (let j = -4; j <= 4; j++)
    ball(
      head,
      j % 2 ? 0xffb617 : 0xe99314,
      0.118,
      0.123,
      j * 0.024,
      0.237 - 0.009 * Math.abs(j),
      0.038,
      0.028,
    ).rotation.z = -0.22
  sweep(head, 0xdba144, [
    [-0.116, -0.016, 0, 0.064],
    [-0.243, -0.038, 0, 0.041],
    [-0.333, -0.066, 0, 0.003],
  ])
  for (let j = -6; j <= 6; j++) {
    const length = 2.04 - 0.151 * Math.abs(j)
    const quill = stroke(
      tail,
      0xffffff,
      [
        [0, 0, 0, 0.029],
        [0.48 * length, 0.061 - 0.014 * Math.abs(j), 0.028 * j, 0.066],
        [length, -0.181 + 0.017 * j, 0.047 * j, 0.003],
      ],
      86,
      14,
    ).shape
    quill.scale.z = 0.8
    const uv = quill.geometry.attributes.uv,
      rgb = []
    for (let k = 0; k < uv.count; k++) {
      const u = uv.getY(k),
        v = uv.getX(k)
      const fleck = Math.cos(103 * u * length + Math.sin(v * tau) * 2 + j * 4)
      const color = new T.Color(0x41251d).lerp(new T.Color(0xc39253), ease(0.14, 0.94, fleck))
      rgb.push(color.r, color.g, color.b)
    }
    quill.geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    quill.material.vertexColors = true
  }
  for (const s of [-1, 1]) {
    ball(head, 0xf0bf48, -0.093, 0.033, s * 0.143, 0.041, 0.042, 0.027)
    ball(head, 0x191014, -0.105, 0.035, s * 0.16, 0.029, 0.029, 0.018)
    ball(head, 0xffffff, -0.109, 0.046, s * 0.177, 0.005)
    const wing = group(body, 0.026, 0.019, s * 0.197)
    ball(wing, 0x177552, 0.03, 0, 0, 0.56, 0.255, 0.163)
    for (let i = 0; i < 12; i++) {
      const color = i < 5 ? 0x294577 : i < 9 ? 0x125d4b : 0xe78e1b
      ball(
        wing,
        color,
        0.256 - i * 0.029,
        -0.14 + i * 0.027,
        s * (0.086 + 0.049 * Math.sin(i * 0.27)),
        0.31 + i * 0.004,
        0.038,
        0.036,
      ).rotation.z = -0.216
    }
    const paw = group(parent)
    for (let j = -1; j <= 1; j++)
      ball(paw, leg, -0.093, 0.032, j * 0.041, 0.132, 0.017, 0.024).rotation.y = j * 0.24
    const r = 0.026
    feet.push({
      s,
      paw,
      knee: ball(parent, leg, 0, 0, 0, r * 1.24),
      upper: connect(parent, leg, r * 1.5, r),
      lower: connect(parent, leg, r, r * 0.78),
    })
  }
  let distance = 0
  const focus = V()
  return {
    focus,
    size: 4.43,
    yaw: -0.316,
    aim: height + 0.146,
    update(t, dt) {
      const cycle = t % 8,
        peck = ease(3, 3.6, cycle) * (1 - ease(5.25, 5.92, cycle))
      distance += dt * 0.493 * (1 - ease(2.51, 3, cycle) * (1 - ease(5.94, 6.56, cycle)))
      const a = distance / 5,
        x = -5 * Math.sin(a),
        z = 5 * (1 - Math.cos(a))
      parent.rotation.y = a
      parent.position.set(x, ground(x, z), z)
      const phase = distance / 0.81
      body.position.y = height + 0.032 * Math.sin(phase * tau * 2) - 0.117 * peck
      tail.rotation.z = 0.09 * Math.sin(phase * tau) - 0.12 * peck
      neck.rotation.z = 0.09 * Math.cos(phase * tau) + peck * (1.928 + 0.169 * Math.sin(t * 8.6))
      head.rotation.z = -0.614 * peck
      head.rotation.y = 0.18 * Math.sin(t * 1.68)
      preen()
      focus.copy(head.position).applyQuaternion(neck.quaternion).add(neck.position).add(body.position)
      for (const { s, knee, paw, upper, lower } of feet) {
        const f = (phase + (s > 0 ? 0.5 : 0)) % 1,
          u = Math.max(0, (f - 0.59) / 0.41)
        const dx = 0.81 * (f - u * u * (3 - 2 * u) - 0.295),
          dz = s * 0.13
        const dy =
          ground(x + dx * Math.cos(a) + dz * Math.sin(a), z + dz * Math.cos(a) - dx * Math.sin(a)) -
          parent.position.y
        paw.position.set(dx, dy + 0.151 * Math.sin(u * pi) * (1 - peck), dz)
        const hip = V(0, -0.178, dz).add(body.position),
          foot = paw.position.clone()
        foot.y += 0.039
        const k = knee.position.lerpVectors(hip, foot, 0.5)
        k.x += Math.sqrt(Math.max(0.006, (height * 0.477) ** 2 - hip.distanceToSquared(foot) * 0.25))
        upper(hip, k)
        lower(k, foot)
      }
    },
  }
}
