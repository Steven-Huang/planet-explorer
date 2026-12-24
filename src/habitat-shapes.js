import * as T from 'three'
import { mesh, ball, V, tau } from './util'
import { sculpt } from './sculpt'
import { coat } from './dromedary-coat'

// Tapered sections along a moving centreline. Keep topology and UVs across poses.
export function stroke(parent, material, keys, steps = 28, sides = 16) {
  const geo = new T.BufferGeometry(),
    uv = [],
    idx = []
  const p = new T.BufferAttribute(new Float32Array((steps + 1) * (sides + 1) * 3), 3)
  for (let i = 0; i <= steps; i++)
    for (let j = 0; j <= sides; j++) {
      const v = i * (sides + 1) + j
      uv.push(j / sides, i / steps)
      if (i * j) idx.push(v - sides - 2, v - sides - 1, v, v - sides - 2, v, v - 1)
    }
  geo.setAttribute('position', p)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const shape = mesh(parent, geo, material)
  const center = V(),
    tangent = V(),
    a = V(),
    b = V(),
    last = V()
  function bend(rows) {
    const path = new T.CatmullRomCurve3(rows.map((r) => V(...r)))
    last.set(0, 0, 1)
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        h = u * (rows.length - 1),
        k = Math.min(rows.length - 2, Math.floor(h))
      const r = T.MathUtils.lerp(rows[k][3], rows[k + 1][3], h - k)
      path.getPoint(u, center)
      path.getTangent(u, tangent)
      if (Math.abs(last.dot(tangent)) > 0.999) last.set(1, 0, 0)
      a.crossVectors(last, tangent).normalize()
      b.crossVectors(tangent, a).normalize()
      last.copy(b)
      for (let j = 0; j <= sides; j++) {
        const s = (j * tau) / sides,
          x = r * Math.cos(s),
          y = r * Math.sin(s)
        p.setXYZ(
          i * (sides + 1) + j,
          center.x + x * a.x + y * b.x,
          center.y + x * a.y + y * b.y,
          center.z + x * a.z + y * b.z,
        )
      }
    }
    p.needsUpdate = true
    geo.computeVertexNormals()
    geo.boundingSphere = null
    const n = geo.attributes.normal
    for (let i = 0; i <= steps; i++) {
      const k = i * (sides + 1)
      a.fromBufferAttribute(n, k)
        .add(b.fromBufferAttribute(n, k + sides))
        .normalize()
      n.setXYZ(k, a.x, a.y, a.z)
      n.setXYZ(k + sides, a.x, a.y, a.z)
    }
  }
  bend(keys)
  return { shape, bend }
}
export function fur(parent, parts, color, length = 0.02, step = 0.014) {
  const bounds = new T.Box3()
  for (const [x, y, z, w, h, d, angle = 0] of parts) {
    const r = V(
      Math.hypot(w * Math.cos(angle), h * Math.sin(angle)),
      Math.hypot(w * Math.sin(angle), h * Math.cos(angle)),
      d,
    )
    bounds.expandByPoint(V(x, y, z).add(r))
    bounds.expandByPoint(V(x, y, z).sub(r))
  }
  bounds.expandByScalar(0.11)
  const field = sculpt(bounds.min.toArray(), bounds.max.toArray(), step)
  parts.forEach((row) => field.mass(...row))
  const geo = field.surface()
  coat(
    parent,
    geo,
    typeof color === 'function' ? color : () => new T.Color(color),
    step < 0.012,
    typeof length === 'function' ? length : () => length,
  )
}
export function eye(parent, x, y, z, r, yaw, iris = 0x67422b) {
  const socket = new T.Group()
  parent.add(socket)
  socket.position.set(x, y, z)
  socket.rotation.y = yaw
  ball(socket, 0x281e19, 0, 0, 0, r * 0.65, r * 0.96, r * 1.19)
  ball(
    socket,
    new T.MeshStandardMaterial({ color: iris, roughness: 0.23 }),
    -r * 0.2,
    0,
    0,
    r * 0.58,
    r * 0.81,
    r,
  )
  ball(socket, 0x090807, -r * 0.68, 0, 0, r * 0.19, r * 0.63, r * 0.69)
  ball(socket, new T.MeshBasicMaterial({ color: 0xffffff }), -r * 0.84, r * 0.37, r * 0.2, r * 0.155)
  return socket
}
export function blink(eyes, t) {
  for (const e of eyes) e.scale.y = 1 - 0.94 * Math.exp(-1 * (((t % 4.7) - 3.2) / 0.098) ** 2)
}
