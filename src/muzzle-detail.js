import * as T from 'three'
import { V, ball, mesh } from './util'
import { stroke } from './habitat-shapes'
import { noise, bell, ease } from './dromedary-coat'

// Place folds and whisker roots against the actual sculpture. The face is
// still in local coordinates here, before its parent is posed.
export function muzzleDetail(head, face, s, end, cat, fox, hoof) {
  const cast = new T.Raycaster()
  function side(x, y) {
    cast.set(V(x, y, 1), V(0, 0, -1))
    return cast.intersectObject(face, false)[0]?.point.z ?? 0
  }
  const nx = -end,
    small = s === 62,
    rhino = s === 57,
    broad = [34, 43, 50, 51].includes(s)
  const pad = cat
    ? 0.097
    : fox
      ? s === 54
        ? 0.083
        : 0.063
      : small
        ? 0.045
        : rhino
          ? 0.176
          : broad
            ? 0.157
            : 0.131
  const hide = cat && s !== 58 ? 0xaf6255 : hoof ? (rhino ? 0x71665e : 0x493830) : 0x181516
  if (!hoof) {
    const nose = new T.SphereGeometry(1, 52, 32),
      p = nose.attributes.position,
      rgb = []
    const y0 = small ? -0.123 : cat ? -0.073 : -0.092
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const fold = bell(Math.abs(z) - 0.61, 0.224) * bell(y - 0.064, 0.27) * ease(0.18, 0.63, -x)
      const c = new T.Color(hide).lerp(
        new T.Color(0x191315),
        Math.min(1, fold + 0.39 * ease(0.57, 0.96, Math.abs(z)) + 0.4 * ease(0.42, 0.97, -y)),
      )
      c.multiplyScalar(0.94 + 0.29 * noise(36 * z, y * 43))
      rgb.push(c.r, c.g, c.b)
      p.setXYZ(
        i,
        nx - (small ? 0 : 0.016) + (0.64 * x + 0.21 * fold) * pad,
        y0 + y * pad * (cat ? 0.57 : 0.65),
        z * pad * (cat ? 0.93 + 0.38 * y : 1),
      )
    }
    nose.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    nose.computeVertexNormals()
    mesh(head, nose, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }))
  }
  const y0 = small ? -0.123 : cat ? -0.073 : -0.092
  const dark = 0x291915
  for (const sign of [-1, 1]) {
    const nostril = hoof
      ? ball(head, 0x211b1a, nx - 0.028, -0.079, sign * side(nx - 0.028, -0.079), 0.046, 0.019, 0.014)
      : ball(
          head,
          0x130f10,
          nx - 0.016 - pad * 0.464,
          y0 + 0.003,
          sign * pad * 0.613,
          pad * 0.109,
          pad * 0.154,
          pad * 0.254,
        )
    nostril.rotation.y = sign * (hoof ? 0.87 : 0.66)
    nostril.rotation.x = sign * 0.35
    if (hoof) nostril.rotation.z = 0.34
    if (small) continue
    const lip = []
    for (let i = 0; i <= 11; i++) {
      const u = i / 11,
        x = nx + (hoof ? -0.039 : cat ? -0.028 : 0.006) + u * (hoof ? 0.204 : 0.186),
        y = (cat ? -0.186 : hoof ? -0.179 : -0.181) - 0.014 * Math.sin(u * 3.6) + 0.021 * u * u
      const z = side(x, y)
      if (z > 0.007) lip.push([x, y, sign * z, 0.009 - 0.006 * u * u])
    }
    if (lip.length >= 2) stroke(head, dark, lip, 22, 7)
    if ((cat || fox) && lip.length) {
      stroke(
        head,
        dark,
        [[nx - 0.041, y0 - 0.021, 0, 0.007], [nx - 0.023, -0.15, sign * 0.014, 0.009], lip[0]],
        14,
        7,
      )
      for (let j = 0; j < 10; j++) {
        const x = nx + 0.034 + (j % 5) * 0.023,
          y = -0.121 - 0.026 * Math.floor(j / 5) - 0.011 * Math.sin(j * 0.9)
        const z = side(x, y)
        if (!z) continue
        ball(head, 0x473328, x, y, sign * z, 0.0051)
        if (j % 2 === 0 || cat)
          stroke(
            head,
            0xffedd1,
            [
              [x, y, sign * z, 0.0025],
              [x - 0.052, y + 0.012, sign * (z + 0.099), 0.0018],
              [
                x - 0.106 + 0.023 * j,
                y - 0.073 + 0.011 * j,
                sign * (z + 0.163 + 0.054 * Math.cos(j * 3)),
                0.0005,
              ],
            ],
            9,
            5,
          )
      }
    }
  }
}
