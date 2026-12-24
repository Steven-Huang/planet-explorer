import * as T from 'three'
export const pi = Math.PI,
  rad = pi / 180,
  tau = pi * 2,
  V = (...a) => new T.Vector3(...a),
  clamp = T.MathUtils.clamp
let seed = 177
export const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export function add(p, o, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
export function group(p, ...a) {
  return add(p, new T.Group(), ...a)
}
export function mesh(p, g, m, ...a) {
  return add(p, new T.Mesh(g, m.isMaterial ? m : new T.MeshStandardMaterial({ color: m })), ...a)
}
// Shared by the persistent globe and every animal scene for the app's lifetime.
export const sharedBallGeometry = new T.SphereGeometry(1, 32, 20)
export function ball(p, m, x, y, z, w, h = w, d = w) {
  let o = mesh(p, sharedBallGeometry, m, x, y, z)
  o.scale.set(w, h, d)
  return o
}
export function batch(p, geo, items, mat = new T.MeshStandardMaterial()) {
  const obj = new T.InstancedMesh(geo, mat, items.length),
    c = new T.Color()
  items.forEach(([o, color], i) => {
    o.updateWorldMatrix(true, false)
    obj.setMatrixAt(i, o.matrixWorld)
    obj.setColorAt(i, c.set(color))
  })
  p.add(obj)
  return obj
}
export function canvas(w, h = w) {
  let el = document.createElement('canvas')
  el.width = w
  el.height = h
  return el.getContext('2d')
}
export function sun(p, intensity = 2.2, x = -4, y = 6, z = 4) {
  add(p, new T.DirectionalLight(0xfff9df, intensity), x, y, z)
}
