import * as T from 'three'
import { V } from './util'
import { sculpt } from './sculpt'
import { coat } from './dromedary-coat'

// Fuse skull, pinnae and torso in the rest pose. Face details still ride on
// the rigid head frame, but both sides of the collar now share vertices.
export function joinedCoat(body, head, trunk, face, influence, step) {
  const pivot = head.position.clone()
  const parts = [
    ...trunk.parts,
    ...face.parts.map(([x, y, z, ...r]) => [x + pivot.x, y + pivot.y, z + pivot.z, ...r]),
  ]
  const box = new T.Box3()
  for (const [x, y, z, a, b, c, angle = 0] of parts) {
    const s = Math.sin(angle),
      co = Math.cos(angle)
    const r = V(Math.hypot(a * co, b * s), Math.hypot(b * co, a * s), c)
    box.expandByPoint(V(x, y, z).sub(r))
    box.expandByPoint(V(x, y, z).add(r))
  }
  box.expandByScalar(0.09)
  const field = sculpt(box.min.toArray(), box.max.toArray(), step)
  for (const row of parts) field.mass(...row)
  const geo = field.surface()
  const pos = geo.attributes.position,
    rest = pos.array.slice()
  const weights = new Float32Array(pos.count)
  for (let i = 0; i < pos.count; i++) {
    weights[i] = influence(pos.getX(i) - pivot.x, pos.getY(i) - pivot.y, pos.getZ(i))
  }
  const follow = coat(
    body,
    geo,
    (x, y, z) => {
      const u = x - pivot.x,
        v = y - pivot.y
      return trunk.paint(x, y, z).lerp(face.paint(u, v, z), influence(u, v, z))
    },
    false,
    (x, y, z) => {
      const u = x - pivot.x,
        v = y - pivot.y
      return T.MathUtils.lerp(trunk.length, face.length(u, v, z), influence(u, v, z))
    },
  )
  const previous = new T.Quaternion(),
    q = new T.Quaternion(),
    point = V()
  return () => {
    const turn = head.quaternion
    if (turn.equals(previous)) return
    previous.copy(turn)
    for (let i = 0; i < pos.count; i++) {
      const w = weights[i]
      if (!w) continue
      // Normalized rotation blending preserves the volume of the nape on big turns.
      q.set(w * turn.x, w * turn.y, w * turn.z, 1 + w * (turn.w - 1)).normalize()
      point
        .fromArray(rest, 3 * i)
        .sub(pivot)
        .applyQuaternion(q)
        .add(pivot)
      pos.setXYZ(i, point.x, point.y, point.z)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
    follow()
  }
}
