import * as T from 'three'
import { batch, group, tau } from './util'
import { generator, noise, ease } from './dromedary-coat'
import { mix } from './marine-shapes'

export function outcrop(seed) {
  const g = new T.SphereGeometry(1, 60, 42),
    p = g.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = x + 0.48 * z,
      b = y - 0.72 * z
    const cracks = noise(a * 11 + seed, b * 14) + noise(a * 34, b * 33 + seed) * 0.58
    const relief = noise(a * 3 + seed, b * 3.4)
    const r = 1 + 0.188 * relief + 0.081 * cracks
    p.setXYZ(i, x * r, y * r, z * r)
    const c = mix(0x392c2a, 0x99816e, 0.52 + 0.62 * cracks + 0.4 * relief)
    c.lerp(new T.Color(0x893d49), 0.67 * ease(0.11, 0.33, noise(a * 6, b * 8) + cracks * 0.23))
    c.lerp(new T.Color(0x62734c), ease(0.05, 0.6, y * 0.36 + noise(a * 7 + seed, b * 5)))
    colors.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  return g
}

// Flared tentacles bend from fixed roots. Group the polyps into colonies,
// leaving rock hollows in the centre of the shelter.
export function anemone(scene, time) {
  const random = generator(183),
    instances = []
  const geo = new T.SphereGeometry(1, 9, 18),
    p = geo.attributes.position,
    colors = []
  for (let i = 0; i < p.count; i++) {
    const u = (1 + p.getY(i)) * 0.5,
      r = 0.85 + 0.42 * ease(0.7, 0.97, u)
    p.setXYZ(i, p.getX(i) * r + 0.82 * Math.sin(u * 5) * u, u, p.getZ(i) * r)
    const c = mix(0x52342c, 0xd5ea9b, 0.16 + 0.58 * u + 0.23 * ease(0.82, 0.96, u))
    colors.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.computeVertexNormals()
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4,
      d = 0.45 * Math.sqrt(k),
      cx = d * Math.cos(a),
      cz = d * Math.sin(a) - 0.51
    for (let i = 0; i < 82; i++) {
      const b = i * 2.4,
        r = Math.sqrt(random()) * 0.69,
        x = r * Math.cos(b),
        z = r * Math.sin(b)
      const stem = group(new T.Group(), cx + x, -3.1, cz + z)
      stem.rotation.set(z * 0.44, random() * 0.52, -x * 0.44)
      const width = 0.041 + random() * 0.029
      stem.scale.set(
        width,
        1.7 - 0.36 * d - 0.21 * r + 0.27 * random() + 0.15 * Math.sin(2 * cx + cz),
        width,
      )
      instances.push([stem, k % 3 === 0 ? 0xffce98 : k % 3 === 1 ? 0xb1e0ae : 0xbbc79b])
    }
  }
  const mat = new T.MeshStandardMaterial({ vertexColors: true })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.tide = time
    shader.vertexShader =
      'uniform float tide;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
  vec3 transformed=position;
  float phase=1.43*tide+instanceMatrix[3].x*2.+instanceMatrix[3].z+position.y*1.5;
  transformed.x+=position.y*position.y*(2.4*sin(phase)+1.8);
  transformed.z+=position.y*position.y*1.3*cos(phase);
  `,
      )
  }
  batch(scene, geo, instances, mat)
}
