import * as T from 'three'
import { mesh, V, canvas } from './util'

export const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
export const bell = (d, w) => Math.exp((-d * d) / (w * w))

// Independent seed so coat density is stable across visits and camera changes.
export function generator(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const rng = generator(852)
const values = Float32Array.from({ length: 65536 }, () => rng() - 0.5)
export function noise(x, y) {
  const a = Math.floor(x),
    b = Math.floor(y)
  const i = a & 255,
    j = (a + 1) & 255,
    k = (b & 255) << 8,
    l = ((b + 1) & 255) << 8
  const u = ease(0, 1, x - a),
    v = ease(0, 1, y - b)
  return (
    (1 - v) * ((1 - u) * values[k + i] + u * values[k + j]) +
    v * ((1 - u) * values[l + i] + u * values[l + j])
  )
}

// Shape-preserving cubic interpolation of sections measured along a profile.
export function profile(rows) {
  const slopes = rows.map((r, i) =>
    r.map((v, k) => {
      const prev = rows[i - 1],
        next = rows[i + 1]
      const a = prev ? (v - prev[k]) / (r[0] - prev[0]) : 0
      const b = next ? (next[k] - v) / (next[0] - r[0]) : 0
      return !prev ? b : !next ? a : a * b > 0 ? (2 * a * b) / (a + b) : 0
    }),
  )
  return (x) => {
    let i = 0
    while (i < rows.length - 2 && rows[i + 1][0] < x) i++
    const a = rows[i],
      b = rows[i + 1],
      span = b[0] - a[0]
    const t = T.MathUtils.clamp((x - a[0]) / span, 0, 1)
    return a.map(
      (v, k) =>
        v +
        (b[k] - v) * t * t * (3 - 2 * t) +
        span * t * (1 - t) * ((1 - t) * slopes[i][k] - t * slopes[i + 1][k]),
    )
  }
}

function fleece() {
  const ctx = canvas(768),
    random = generator(24)
  ctx.fillStyle = '#d7cfc5'
  ctx.fillRect(0, 0, 768, 768)
  for (let i = 0; i < 87000; i++) {
    const x = random() * 768,
      y = random() * 768,
      a = 0.84 + 2 * noise(x / 64, y / 64) + random() * 0.5,
      len = 2 + random() * 8
    ctx.strokeStyle = random() < 0.55 ? '#fff7ed73' : '#3919054c'
    ctx.lineWidth = 0.5 + random() * 1.4
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len * Math.cos(a), y + len * Math.sin(a))
    ctx.stroke()
  }
  const map = new T.CanvasTexture(ctx.canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}

// Fibres rooted in the moving skin. Use local length masks instead of a uniform fuzz.
export function coat(parent, geo, pigment, face = false, groom) {
  const { position: p, normal } = geo.attributes
  const rgb = [],
    uv = [],
    roots = [],
    offsets = [],
    colors = [],
    normals = []
  const random = generator(face ? 431 : 13),
    n = V(),
    fiber = V(),
    side = V()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      u = x + 0.53 * Math.abs(z),
      v = y + 0.28 * z
    const color = pigment(x, y, z)
    const patch = noise(u * 7, v * 7) + 0.67 * noise(u * 21, v * 25) + 0.46 * noise(57 * u, 51 * v)
    const grain = noise(130 * u, 124 * v) + random() - 0.5
    color.multiplyScalar((face ? 1.24 : 1.16) + 0.36 * patch + 0.28 * grain)
    rgb.push(color.r, color.g, color.b)
    const warp = noise(5 * u, 5 * v) * 0.072
    uv.push((u + warp) * 1.49, (v + warp * 0.3) * 1.49)
    n.fromBufferAttribute(normal, i)
    const crown = face ? ease(0.072, 0.139, y) * ease(-0.22, -0.04, x) : ease(2.08, 2.39, y)
    const throat = face
      ? ease(0.115, 0.17, -y) * bell(x + 0.124, 0.092)
      : bell(x + 1.41, 0.25) * bell(y - 1.51, 0.29) * Math.max(0, -n.y)
    const mane = face
      ? bell(x - 0.064, 0.064) * ease(0.01, 0.104, -y + 0.08) * 0.65
      : bell(x + 1.35, 0.32) * bell(y - 1.91, 0.26) * bell(z, 0.071) * Math.max(0, n.y)
    const tufts = Math.max(0, 0.82 + noise(31 * u, 31 * v) * 1.3 + 0.6 * noise(81 * u, 83 * v))
    const long = (groom ? groom(x, y, z, n) : crown * 0.027 + throat * 0.033 + mane * 0.05) * tufts
    const density = groom ? 0.58 + long * 48 : (face ? 0.23 : y < 1.05 ? 0 : 0.48) + long * 102
    const count = Math.floor(density + random())
    for (let j = 0; j < count; j++) {
      const len = ((face ? 0.004 : 0.009) + long) * (0.56 + random() * 0.64)
      fiber
        .set(
          (groom ? 0.12 + 0.58 * ease(0.32, 1.2, y) + 0.4 * patch : 0.86) + random() * 0.32,
          -0.89 + random() * 0.58,
          random() * 0.78 - 0.39,
        )
        .projectOnPlane(n)
        .addScaledVector(n, 0.31 + random() * 0.7)
        .normalize()
        .multiplyScalar(len)
      side
        .crossVectors(n, fiber)
        .normalize()
        .multiplyScalar(face ? 0.00068 : 0.0016 + 0.022 * long)
      const shade = 0.64 + random() * 0.65 - (groom ? 0 : 0.17 * crown)
      const jitter = face ? 0.003 : 0.012,
        dx = jitter * (random() - 0.5),
        dy = jitter * (random() - 0.5),
        dz = jitter * (random() - 0.5)
      roots.push(i)
      for (const t of [-1, 1, 0]) {
        const under = t ? -0.0015 : 0
        offsets.push(
          dx + n.x * under + (t ? t * side.x : fiber.x),
          dy + n.y * under + (t ? t * side.y : fiber.y),
          dz + n.z * under + (t ? t * side.z : fiber.z),
        )
        const f = shade * (t ? 0.84 : 1.2)
        colors.push(f * color.r, f * color.g, f * color.b)
        normals.push(n.x, n.y, n.z)
      }
    }
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const map = fleece()
  const skin = mesh(
    parent,
    geo,
    new T.MeshStandardMaterial({
      map,
      bumpMap: map,
      bumpScale: face ? 0.0011 : 0.0021,
      vertexColors: true,
      roughness: 0.96,
    }),
  )
  skin.frustumCulled = false
  const g = new T.BufferGeometry()
  const hairXYZ = new T.BufferAttribute(new Float32Array(offsets.length), 3)
  g.setAttribute('position', hairXYZ)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  // Both sides of a fibre take the skin normal. Flipping the back side
  // toward the sun would turn fine hairs on the shaded flank into sparkles.
  const hairMaterial = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  hairMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal *= faceDirection;',
    )
  }
  const hair = mesh(parent, g, hairMaterial)
  hair.userData.fiber = true
  hair.frustumCulled = false
  hair.raycast = () => {}
  function follow() {
    const dst = hairXYZ.array
    for (let i = 0; i < roots.length; i++) {
      const k = 3 * roots[i]
      for (let j = i * 9; j < i * 9 + 9; j += 3) {
        dst[j] = p.array[k] + offsets[j]
        dst[j + 1] = p.array[k + 1] + offsets[j + 1]
        dst[j + 2] = p.array[k + 2] + offsets[j + 2]
      }
    }
    hairXYZ.needsUpdate = true
  }
  follow()
  return follow
}
