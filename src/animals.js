import { seahorse, moonJelly } from './marine-softbody'
import { hull, mix, patch } from './marine-shapes'
import { reefFish } from './reef-fish'
import { turtle, penguin, manta, eel } from './swimmers'
import { stroke } from './habitat-shapes'
import { noise, ease, bell } from './dromedary-coat'
import { pelagic, isPelagic } from './pelagic'
import * as T from 'three'
import { group, ball, pi, tau } from './util'
function octopus(p, steps) {
  // Continuous mantle, nape and orbital ridge; chromatophore pigment
  // stays on the moving surface rather than floating above it.
  const body = hull(
    p,
    [
      [-0.66, 0.08, 0.065, 0.006],
      [-0.6, 0.22, -0.08, 0.22],
      [-0.49, 0.35, -0.18, 0.38],
      [-0.34, 0.385, -0.22, 0.446],
      [-0.18, 0.37, -0.21, 0.43],
      [-0.04, 0.5, -0.18, 0.47],
      [0.2, 0.7, -0.15, 0.53],
      [0.43, 0.72, -0.1, 0.48],
      [0.65, 0.59, 0.01, 0.33],
      [0.8, 0.38, 0.16, 0.13],
      [0.84, 0.28, 0.275, 0.006],
    ],
    (x, y, z, h) => {
      const broad = noise(x * 9 + z * 3, y * 8 + z * 4) + 0.49 * noise(23 * x + z * 7, 19 * y - z * 6),
        fine = noise(x * 49 + z * 19, y * 40 - z * 18)
      return mix(0x543426, 0xc39776, ease(-0.39, 0.42, broad + 0.48 * fine - 0.09 * h))
    },
    112,
    72,
  ).shape
  // Skin relief is carried by the mantle mesh, not separate beads.
  const bp = body.geometry.attributes.position
  for (let j = 0; j < bp.count; j++) {
    const x = bp.getX(j),
      y = bp.getY(j),
      z = bp.getZ(j),
      w = 0.01 * noise(47 * x + 6 * z, 42 * y + 11 * z) + 0.014 * noise(19 * x + 2 * z, 19 * y + 3 * z)
    const orbit = bell(x + 0.472, 0.13) * bell(y - 0.221, 0.134) * bell(Math.abs(z) - 0.328, 0.15)
    bp.setXYZ(
      j,
      -0.13 + (x + 0.13) * 0.89,
      0.627 * y + w * 1.238 + 0.055 * orbit,
      0.87 * z + (w + 0.04 * orbit) * Math.sign(z),
    )
  }
  body.geometry.computeVertexNormals()
  body.material.roughness = 0.73
  steps.push((t) => {
    body.scale.y = 1 + 0.028 * Math.sin(2.7 * t)
    body.scale.z = 1 - 0.013 * Math.sin(2.7 * t)
  })
  for (const s of [-1, 1]) {
    const eye = group(body, -0.439, 0.177, s * 0.311)
    eye.rotation.y = -s * 0.34
    eye.rotation.x = -s * 0.29
    ball(eye, 0x938055, 0, 0, 0, 0.079, 0.055, 0.057)
    ball(eye, 0x231a14, 0, 0, s * 0.048, 0.053, 0.01, 0.013)
  }
  const phase = (t, i, u) => t * 1.37 + i * 1.83 + u * 5
  function armPoint(i, u, t) {
    const w = phase(t, i, u),
      len = 1.62 + 0.29 * Math.sin(i * 2.29),
      x = 0.07 + len * u - 0.407 * u ** 6 + 0.087 * u ** 6 * Math.sin(14 * u + i),
      y = -0.4 * Math.sin(2.6 * u) + 0.069 * u * Math.sin(w) + (0.046 + 0.189 * Math.sin(i * 2.1)) * u ** 4,
      z =
        0.247 * u * Math.sin(0.83 * w) +
        0.334 * u ** 2 * Math.cos(i * 1.63 + u * 7.8) +
        0.138 * u ** 5 * Math.cos(w + u * 14)
    return [x, y, z, 0.213 * (1 - u) ** 1.59 + 0.006]
  }
  // Interbrachial membrane: shoulders of adjacent arms remain linked even
  // as each arm probes in a different direction. Preserve the scalloped rim.
  for (let i = 0; i < 8; i++) {
    function point(u, v, t) {
      const a = (i * tau) / 8,
        b = ((i + 1) * tau) / 8,
        k = u * (0.578 - 0.145 * Math.sin(pi * v)) + 0.017,
        l = armPoint(i, k, t),
        r = armPoint((i + 1) % 8, k, t),
        x = l[0] * Math.cos(a) + l[2] * Math.sin(a),
        z = -l[0] * Math.sin(a) + l[2] * Math.cos(a),
        xr = r[0] * Math.cos(b) + r[2] * Math.sin(b),
        zr = -r[0] * Math.sin(b) + r[2] * Math.cos(b)
      return [
        -0.107 + x + (xr - x) * v,
        -0.074 + (1 - v) * l[1] + v * r[1] + 0.058 * (1 - u),
        z + (zr - z) * v,
      ]
    }
    const web = patch(
      p,
      9,
      14,
      (u, v) => [...point(u, v, 0), mix(0x75482e, 0xd0a878, 0.49 + 0.93 * noise(11 * u + 2 * i, 14 * v))],
      false,
      { roughness: 0.74 },
    )
    const pos = web.geometry.attributes.position,
      uv = web.geometry.attributes.uv
    steps.push((t) => {
      for (let j = 0; j < pos.count; j++) pos.setXYZ(j, ...point(uv.getX(j), uv.getY(j), t))
      pos.needsUpdate = true
      web.geometry.computeVertexNormals()
    })
  }
  for (let i = 0; i < 8; i++) {
    const angle = (tau * i) / 8,
      a = group(p, -0.107, -0.085, 0)
    a.rotation.y = angle
    const arm = stroke(
      a,
      0xb75a37,
      [
        [0, 0, 0, 0.21],
        [1, 0, 0, 0.03],
      ],
      42,
    )
    // Mottling follows the same flexible arm mesh as it bends.
    const armUV = arm.shape.geometry.attributes.uv,
      pigment = []
    for (let k = 0; k < armUV.count; k++) {
      const u = armUV.getY(k),
        a = armUV.getX(k) * tau
      const c = mix(
        0x6b3e28,
        0xe0ba8a,
        ease(-0.17, 0.23, noise(19 * u + i, 3 * Math.cos(a)) + noise(53 * u, 6 * Math.sin(a)) * 0.44),
      )
      pigment.push(c.r, c.g, c.b)
    }
    arm.shape.geometry.setAttribute('color', new T.Float32BufferAttribute(pigment, 3))
    arm.shape.material.color.set(0xffffff)
    arm.shape.material.vertexColors = true
    const cups = new T.InstancedMesh(
      new T.TorusGeometry(1, 0.29, 6, 12),
      new T.MeshStandardMaterial({ color: 0xe5b69b, roughness: 0.62 }),
      18,
    )
    cups.frustumCulled = false
    a.add(cups)
    const stamp = new T.Object3D()
    steps.push((t) => {
      const rows = []
      for (let j = 0; j < 15; j++) {
        const u = j / 14,
          [x, y, z, r] = armPoint(i, u, t)
        rows.push([x, y, z, r])
        if (j >= 3 && j <= 11) {
          for (const [k, side] of [-1, 1].entries()) {
            const size = 0.011 + 0.25 * r
            stamp.position.set(x, y - 0.84 * r, z + side * 0.48 * r)
            stamp.rotation.x = Math.PI / 2 - side * 0.46
            stamp.scale.set(size, size, size * 0.68)
            stamp.updateMatrix()
            cups.setMatrixAt(2 * (j - 3) + k, stamp.matrix)
          }
        }
      }
      cups.instanceMatrix.needsUpdate = true
      arm.bend(rows)
    })
  }
}
export function animal(parent, species, small = false) {
  const id = species === 46 ? 3 : species === 47 ? 11 : species
  let p = group(parent),
    steps = []
  if ([1, 10, 17, 19].includes(id)) reefFish(p, id, steps, small)
  else if (id === 2) turtle(p, steps)
  else if (id === 5) penguin(p, steps)
  else if (id === 12) manta(p, steps)
  else if (id === 18) eel(p, steps)
  else if (isPelagic(species)) pelagic(p, species, steps)
  else if (id === 6) octopus(p, steps)
  else if (id === 7) moonJelly(p, steps)
  else if (id === 13) seahorse(p, steps)
  // Torsional springs follow a traveling muscle wave. The integrated segment
  // tangents keep the rest length of the spine constant, including on turns.
  let impulse = 0,
    last
  if ([1, 3, 4, 5, 8, 9, 10, 11, 16, 17, 18, 19].includes(id)) {
    const vert = [3, 4, 5, 8, 11].includes(id),
      eel = id === 18,
      count = 14,
      start = eel ? -1.14 : -0.37
    const length = (2 - start) / count
    const angles = new Float32Array(count + 1),
      rates = angles.slice()
    const chain = Array.from(angles, () => new T.Vector4())
    chain.forEach((joint) => joint.set(0, 0, 0, 1))
    const inv = { value: new T.Matrix4() }
    const speed = isPelagic(species)
      ? { 3: 3.67, 4: 1.48, 8: 2.11, 9: 1.76, 11: 2.25, 16: 2.81, 46: 3.17, 47: 3.65 }[species]
      : eel
        ? 3.9
        : [1, 10, 17, 19, 5].includes(id)
          ? { 1: 5.76, 5: 4.33, 10: 4.53, 17: 5.47, 19: 2.65 }[id]
          : 2.74
    const amplitude = isPelagic(species)
      ? { 3: 0.64, 4: 0.484, 8: 0.53, 9: 0.382, 11: 0.55, 16: 0.476, 46: 0.552, 47: 0.666 }[species]
      : eel
        ? 0.94
        : ({ 1: 0.47, 5: 0.142, 10: 0.365, 17: 0.52, 19: 0.25 }[id] ?? 0.61)
    const lane = vert ? 'xy' : 'xz'
    const rigged = new Set()
    // The scene advances the swimmer after computing thrust. Take the final
    // transform at draw time, including on the first paused frame.
    const syncPose = () => inv.value.copy(p.matrixWorld).invert()
    p.traverse((o) => {
      if (!o.material || o.userData.rigid) return
      o.onBeforeRender = syncPose
      if (rigged.has(o.material)) return
      rigged.add(o.material)
      const material = o.material,
        before = material.onBeforeCompile,
        key = material.customProgramCacheKey()
      material.onBeforeCompile = (shader, renderer) => {
        before.call(material, shader, renderer)
        Object.assign(shader.uniforms, { chain: { value: chain }, inv })
        shader.vertexShader =
          'uniform vec4 chain[15];uniform mat4 inv;\n' +
          shader.vertexShader
            .replace(
              '#include <color_vertex>',
              `#include <color_vertex>
        mat4 rel=inv*modelMatrix;
        mat3 toLocal=inverse(mat3(rel));
        vec3 a=(rel*vec4(position,1.)).xyz;
        float q=clamp((a.x+${-start})/${length},0.,13.9999);
        int j=int(q);
        vec4 offset=mix(chain[j],chain[j+1],fract(q));
        vec2 sc=normalize(offset.zw);`,
            )
            .replace(
              '#include <beginnormal_vertex>',
              `#include <beginnormal_vertex>
        vec3 skinNormal=transpose(toLocal)*objectNormal;
        skinNormal.${lane}=mat2(sc.y,sc.x,-sc.x,sc.y)*skinNormal.${lane};
        objectNormal=transpose(mat3(rel))*skinNormal;`,
            )
            .replace(
              '#include <begin_vertex>',
              `vec3 delta=vec3(0.);
        delta.${lane}=offset.xy+a.${vert ? 'y' : 'z'}*vec2(-sc.x,sc.y-1.);
        vec3 transformed=position+toLocal*delta;`,
            )
      }
      material.customProgramCacheKey = () => key + lane + start
    })
    steps.push((t, dt) => {
      // Alternate a few vertical strokes with a glide. Reduce the drive
      // gradually, leaving the tail springs free to settle during coasting.
      const glide =
        species === 46 || species === 47
          ? ease(0.35, 0.92, Math.sin(t * (species === 46 ? 0.82 : 1.02) - 1.05))
          : 0
      const sub = Math.ceil(dt * 120),
        h = dt / (sub || 1)
      for (let j = 0; j < sub; j++)
        for (let i = 1; i <= count; i++) {
          let u = i / count,
            drive =
              amplitude *
              (1 - 0.83 * glide) *
              u *
              Math.sin((t - dt + h * j) * speed - u * (eel ? 7.4 : 3.22))
          let torque =
            (drive - angles[i]) * 94 +
            (angles[i - 1] - angles[i]) * 17 -
            12 * rates[i] -
            rates[i] * Math.abs(rates[i]) * 1.6
          rates[i] += torque * h
          angles[i] += rates[i] * h
        }
      let x = 0,
        y = 0
      for (let i = 0; i <= count; i++) {
        const a = angles[i]
        if (i) {
          x += length * (Math.cos(a) - 1)
          y += length * Math.sin(a)
        }
        chain[i].set(x, y, Math.sin(a), Math.cos(a))
      }
      impulse = Math.min(1.25, rates[count] * rates[count] * 0.54)
    })
  }
  let pitch = 0,
    v = 0,
    roll = 0,
    rv = 0
  return (t, dt = Math.min(0.05, Math.max(0, t - (last ?? t)))) => {
    last = t
    v += dt * (57 * (0.067 * Math.sin(t * 1.73) - pitch) - 8 * v)
    rv += dt * (44 * (0.09 * Math.cos(t * 1.21) - roll) - 7 * rv)
    p.rotation.z = pitch
    p.rotation.x = roll
    steps.forEach((fn) => fn(t, dt))
    return impulse
  }
}
