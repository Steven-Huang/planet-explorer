import * as T from 'three'
import { group, mesh, batch, rand, V, clamp, tau, pi, canvas, add } from './util'
import { weatherMap } from './earth-surface'
import { stone, spray, groundMaterial } from './biome'
import { marsh, shore, depth } from './marsh'
import { koala, redPanda, goldenMonkey } from './treetop'
import { browseTree } from './field-marks'
import { restingJaguar } from './jaguar'
import { feedingPanda } from './panda'
import { walker } from './wildlife'
const ease = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
function noise(x, z) {
  let u = Math.floor(x),
    v = Math.floor(z),
    a = ease(0, 1, x - u),
    b = ease(0, 1, z - v)
  const h = (i, j) => {
    let r = Math.sin(i * 127.1 + j * 311.7) * 43758.545
    return r - Math.floor(r)
  }
  return T.MathUtils.lerp(
    T.MathUtils.lerp(h(u, v), h(u + 1, v), a),
    T.MathUtils.lerp(h(u, v + 1), h(u + 1, v + 1), a),
    b,
  )
}
function fbm(x, z) {
  let f = 0
  for (let i = 0; i < 6; i++) {
    f += Math.abs(2 * noise(x, z) - 1) * 0.5 ** i
    ;[x, z] = [1.6 * x + 1.3 * z, -1.3 * x + 1.6 * z]
  }
  return f
}
export function landScene(scene, zone, subject, id, time, walking = false) {
  const seated = id === 22 && !walking
  const resting = id === 29 && !walking
  const treeDweller = resting || id === 49 || id === 36 || id === 35
  const dunes = id === 27,
    bears = [21, 22, 23].includes(id)
  const alpine = zone === 'alpine',
    tundra = zone === 'tundra',
    wet = zone === 'wetland',
    plain = zone === 'plain' || alpine || tundra || wet || zone === 'meadow',
    desert = zone === 'desert',
    ice = zone === 'arctic',
    pine = zone === 'pine',
    bamboo = zone === 'bamboo' || zone === 'canopy'
  const forest = !plain && !desert && !ice
  const snowfall = [23, 55, 61].includes(id)
  const highland = [32, 33, 34, 44, 52].includes(id)
  const woodland = [20, 21, 35, 37, 39, 43, 51, 54].includes(id)
  const steppe = id === 50 || id === 45
  const snowLine = alpine ? 8 : tundra ? 3 : ice ? 1.2 : pine ? 11 : bamboo ? 15 : 50
  const colors = wet
    ? [0x456a31, 0xb4b648, 0x5d893b]
    : alpine || tundra
      ? [0x715332, 0xceae67, 0x778248]
      : ice
        ? [0xbadaef, 0xffffff, 0x69a7c8]
        : desert
          ? dunes
            ? [0xad603c, 0xf4bb7b, 0xdb8f52]
            : [0xc68450, 0xffdb99, 0xd4945a]
          : plain
            ? [0xb8802e, 0xf4d378, 0x848436]
            : [0x685c38, 0xaaad6b, 0x999067]
  if (snowfall) colors.splice(0, 3, 0xa6bdce, 0xffffff, 0xe6eff7)
  if (highland) colors.splice(0, 3, 0x755d45, 0xc4b38e, id === 32 ? 0x76726c : 0x909348)
  if (id === 50) colors.splice(0, 3, 0x80713c, 0xe9c174, 0x889947)
  if (id === 45) colors.splice(0, 3, 0xaa7652, 0xe5ba83, 0xa58d64)
  if (id === 37) colors.splice(0, 3, 0x604736, 0xdab984, 0x957947)
  if (id === 49) colors.splice(0, 3, 0x8b6143, 0xc5b473, 0x748c50)
  function height(x, z) {
    const r = Math.hypot(x, z - 4),
      ridge = ease(13, 56, r)
    let local =
      0.127 * Math.sin(0.64 * x + 0.21 * z) * Math.cos(0.59 * z) + 0.28 * (noise(x * 0.21, z * 0.24) - 0.5)
    if (seated) local = T.MathUtils.lerp(-0.105, local, ease(1.24, 2.1, Math.hypot(x, z)))
    if (wet) local = T.MathUtils.lerp(-depth(id), 0.21 + local * 0.69, ease(5.5, 8, shore(x, z)))
    if (r < 10) return desert ? local * 0.39 : local
    if (dunes) {
      const q =
        0.158 * x + 0.196 * z + 1.17 * Math.sin(x * 0.14 - 0.075 * z + 0.4) + 0.35 * Math.sin(z * 0.13)
      const phase = q + 0.48 * Math.sin(q - 0.46) + 0.11 * noise(x * 0.19, z * 0.13)
      const ridge = Math.sqrt(0.012 + Math.sin(0.5 * phase) ** 2)
      const height =
        (1 - ridge) * (3.46 + 1.58 * Math.sin(x * 0.089 - 0.03 * z) + noise(x * 0.16, z * 0.12))
      return (
        local * 0.39 +
        ease(10, 30, r) * (height + 0.57 * Math.sin(z * 0.15 + x * 0.132) - 0.39) +
        ease(36, 79, r) * 3.2
      )
    }
    const ripple = fbm(x * 0.051 + 34, z * 0.048 + 12)
    let mountain =
      (0.27 + ripple) * ridge * (alpine ? (id === 32 ? 13 : 8.5) : forest ? 14 : plain ? 4 : ice ? 6 : 3)
    if (desert) {
      const sand = x * 0.167 + z * 0.239 + 1.64 * Math.sin(0.21 * x - 0.081 * z) + 0.4 * ripple
      const crest = 1 - Math.pow(Math.abs(Math.sin(sand * 0.57 + 0.17 * Math.sin(sand))), 0.94)
      return (
        local * 0.39 +
        ease(10, 34, r) * (crest * (2.4 + 4 * noise(0.092 * x, 0.071 * z)) + ripple * 1.27 - 0.91) +
        ridge * 2.8
      )
    }
    return local + mountain + ease(10, 22, r) * (0.83 * Math.sin(x * 0.2 + z * 0.31) + 0.7 * (ripple - 0.7))
  }
  const sky =
    ice || alpine || tundra ? 0xbce8ff : desert ? 0xf7dcb9 : wet ? 0xd4e2d7 : plain ? 0xf6d3a5 : 0xc2e6e0
  scene.background = new T.Color(sky)
  scene.fog = new T.FogExp2(
    sky,
    wet
      ? 0.033
      : treeDweller
        ? 0.062
        : bears
          ? ice
            ? 0.042
            : 0.061
          : forest
            ? 0.026
            : alpine
              ? 0.011
              : dunes
                ? 0.019
                : desert
                  ? 0.016
                  : 0.014,
  )
  scene.add(new T.HemisphereLight(0xe0f5ff, ice ? 0xb1d0ff : 0xffdaa2, bears ? 1.31 : dunes ? 1.29 : 1.14))
  const sun = add(
    scene,
    new T.DirectionalLight(dunes ? 0xffebd7 : 0xffefd0, dunes ? 3.36 : 2.76),
    -10,
    desert ? 6.1 : 11,
    dunes ? 3.4 : 5,
  )
  if (bears || treeDweller) add(scene, new T.DirectionalLight(ice ? 0xdcefff : 0xffe8c3, 1.5), 5, 5, -9)
  if (dunes) add(scene, new T.DirectionalLight(0xffdfb9, 1.77), 6, 6, -9)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, bottom: -17, top: 17, near: 0.2, far: 65 })
  sun.shadow.normalBias = dunes || bears || treeDweller ? 0.006 : 0.018
  sun.shadow.bias = -0.0003
  const dome = mesh(
    scene,
    new T.SphereGeometry(100, 40, 32),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { weather: { value: weatherMap }, time, fogColor: { value: new T.Color(sky) } },
      vertexShader: `varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 pos;uniform vec3 fogColor;uniform sampler2D weather;uniform float time;
 void main(){vec3 n=normalize(pos-cameraPosition);
 vec3 col=mix(fogColor,vec3(.083,.31,.59),smoothstep(-.04,.38,n.y));
 col+=pow(max(0.,dot(normalize(vec3(-.48,.48,-.77)),n)),23.)*.42;
 vec2 uv=n.xz/max(.1,n.y)*.061+vec2(.34-time*.003,.44);
 float front=texture2D(weather,uv).r;
 float wisps=texture2D(weather,uv*2.24+vec2(time*.002,0.)).r;
 float cover=smoothstep(.34,.89,front*.83+wisps*.33);
 col=mix(col,mix(vec3(.74,.79,.88),vec3(1.),cover),cover*.62*smoothstep(.042,.23,n.y));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  const surface = new T.PlaneGeometry(178, 178, 392, 392).rotateX(-pi / 2)
  let p = surface.attributes.position,
    c = new T.Color(),
    rgb = [],
    a = new T.Color(colors[0]),
    b = new T.Color(colors[1]),
    d = new T.Color(colors[2]),
    rock = new T.Color(0x887c72),
    snow = new T.Color(0xf2fbff)
  for (let j = 0; j < p.count; j++) {
    const x = p.getX(j),
      z = p.getZ(j),
      h = height(x, z),
      r = noise(x * 0.49, z * 0.49)
    p.setY(j, h)
    c.copy(a).lerp(b, noise(x * 0.28, z * 0.28) * 0.65 + r * 0.28)
    c.lerp(d, noise(x * 0.156 + 12, z * 0.15 + 9) ** 2)
    if (!desert) c.lerp(rock, ease(1, 6, h + r * 2))
    c.lerp(snow, ease(snowLine - 1, snowLine + 2, h + 2 * r))
    if (snowfall) c.lerp(snow, 0.82 * ease(0.12, 0.59, r))
    if (id === 37) c.lerp(snow, 0.93 * ease(0.29, 0.72, r))
    if (id === 32) c.lerp(snow, 0.69 * ease(0.54, 0.82, r))
    rgb.push(c.r, c.g, c.b)
  }
  surface.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  surface.computeVertexNormals()
  mesh(scene, surface, groundMaterial(desert, forest, snowfall, dunes)).receiveShadow = true
  let trees = [],
    leaves = [],
    rocks = [],
    grass = [],
    tall = []
  function put(arr, parent, color, x, y, z, w, h = w, d = w) {
    let o = group(parent, x, y, z)
    o.scale.set(w, h, d)
    arr.push([o, color])
    return o
  }
  const wood = 0x64452d
  for (let j = 0; j < (forest ? 280 : 440); j++) {
    let angle = j * 2.4,
      r = 13 + rand() * 45,
      x = r * Math.cos(angle),
      z = r * Math.sin(angle) + 4
    const base = group(new T.Group(), x, height(x, z) - 0.11, z),
      s = 0.67 + rand() * 0.98
    base.scale.setScalar(s)
    if ((alpine || tundra) && (j % 9 || r > 35)) continue
    if (ice || alpine || tundra || desert || j % 5 === 0) {
      if ((tundra || alpine) && r > 20) continue
      if (desert) continue
      put(
        rocks,
        base,
        ice ? 0xbad5e5 : desert ? 0xac6934 : 0x706d64,
        0,
        0,
        0,
        1 + rand(),
        rand() * 0.89 + 0.32,
        rand() + 0.78,
      )
    } else if (steppe) {
      continue
    } else if (bamboo && j % 3) {
      for (let k = 0; k < 6; k++) {
        let h = 3 + rand() * 4,
          g = group(base, rand() * 2, 0, rand() * 2)
        g.rotation.z = rand() * 0.36 - 0.18
        put(trees, g, 0x577524, 0, h / 2, 0, 0.061, h, 0.061)
        for (let y = 0.3; y < h; y += 0.56) {
          put(trees, g, 0x97a739, 0, y, 0, 0.071, 0.065, 0.071)
          if (y > 1.3)
            put(leaves, g, 0x4e8a25, rand() - 0.5, y, rand() - 0.5, 0.66, 0.075, 0.19).rotation.z =
              rand() - 0.5
        }
      }
    } else if (pine || bamboo) {
      put(trees, base, wood, 0, 1.6, 0, 0.18, 3.4)
      for (let k = 0; k < 5; k++)
        put(
          tall,
          base,
          [0x194d32, 0x225d33, 0x338242][k % 3],
          0,
          1.65 + k * 0.75,
          0,
          1.24 - k * 0.167,
          2.49 - k * 0.157,
        )
    } else if (wet) {
      put(leaves, base, 0x526827, 0, 0.3, 0, 1.86, 0.89, 1.32)
    } else if (!plain || j % 9 === 1) {
      if (id === 49) base.scale.y *= 1.76
      if (id === 48 && j % 2 === 0) continue
      put(trees, base, wood, 0, 1.39, 0, 0.122, 2.92)
      for (let k = 0; k < 7; k++) {
        let a = group(base, 0, 1.6, 0)
        a.rotation.y = k * 2.4
        put(trees, a, wood, 0.78, 0.82, 0, 0.073, 2.56).rotation.z = -0.87
        let h = plain ? 0.56 : 1.15
        put(leaves, a, plain ? 0x77802d : 0x26703a, 1.63, 1.72 + rand() * 0.55, 0, 1.59, h, 1.23)
        for (let m = 0; m < 3; m++)
          put(
            leaves,
            a,
            plain ? 0x94a135 : 0x428533,
            1.27 + rand() * 1.41,
            1.62 + rand() * 0.79,
            rand() * 1.98 - 0.99,
            0.65 + rand() * 0.4,
            h * (0.45 + rand() * 0.48),
            0.62,
          )
      }
    }
  }
  if (!ice)
    for (let j = 0; j < (desert ? 880 : 10400); j++) {
      let x = rand() * 38 - 19,
        z = rand() * 38 - 15,
        y = height(x, z)
      if (wet && y < 0.02) continue
      if (
        desert &&
        (Math.hypot(x, z - 4) < (dunes ? 13 : 5) || noise(x * 0.22, z * 0.18) < (dunes ? 0.73 : 0.64))
      )
        continue
      let h =
        (0.07 + 0.34 * noise(x * 0.73, z * 0.81)) * (0.5 + rand()) * (Math.hypot(x, z - 5) < 7 ? 0.46 : 1)
      if (bears && Math.hypot(x, z) < 3.7) h *= 0.54
      if (!dunes) {
        const density = noise(x * 0.58, z * 0.42)
        h *= 0.38 + 1.16 * density
        if (highland || woodland || id === 49 || snowfall) h *= 0.61
        if (id === 50) h *= 1.48
        if ((snowfall && density < 0.76) || (id === 32 && density < 0.52)) continue
      }
      const tallGrass = id === 28 && Math.hypot(x, z - 5.34) > 7.3 && noise(x * 0.38, z * 0.47) > 0.51
      if (tallGrass) h = Math.min(0.89, 0.32 + h * 1.61)
      const patch = group(new T.Group(), x, y, z)
      for (let k = -1; k <= 1; k++) {
        let blade = put(
          grass,
          patch,
          tallGrass
            ? [0xb28c49, 0x9f9243, 0xd4b977][k + 1]
            : desert || (plain && !wet)
              ? [0xb99d58, 0xd8b36e, 0x94964b][k + 1]
              : [0x69813b, 0x465629, 0x819a45][k + 1],
          k * 0.033,
          h * 0.42,
          0,
          0.018,
          h,
          0.018,
        )
        blade.rotation.set(rand() - 0.5, rand() * pi, k * 0.5)
      }
    }
  if (!ice)
    for (let j = 0; j < 850; j++) {
      const x = rand() * 34 - 17,
        z = rand() * 32 - 12,
        r = 0.014 + 0.13 * rand() ** 4
      if (desert && noise(x * 0.25, z * 0.23) < 0.61) continue
      put(
        rocks,
        new T.Group(),
        desert ? 0x966f50 : 0x716956,
        x,
        height(x, z),
        z,
        r,
        r * (0.3 + 0.42 * rand()),
        r * 0.83,
      ).rotation.y = rand() * tau
    }
  // Keep the walking loop clear. Scatter ledges, ice rubble, brush or
  // bamboo beyond it, close enough to see behind the animals at eye level.
  if (!dunes)
    for (let i = 0; i < 76; i++) {
      const a = i * 2.4,
        r = 10.2 + rand() * 7.5,
        x = r * Math.cos(a),
        z = 4 + r * Math.sin(a)
      const base = group(new T.Group(), x, height(x, z) - 0.097, z)
      base.rotation.y = rand() * tau
      if (highland || ice || id === 45 || id === 55) {
        const span = 0.27 + rand() ** 2 * (id === 32 ? 2.82 : ice ? 1.84 : 1.08)
        put(
          rocks,
          base,
          ice ? 0xd0edfa : i % 2 ? 0x72645b : 0x8a806b,
          0,
          0,
          0,
          span,
          span * (ice ? 0.29 : 0.63),
          span * 0.796,
        )
        if (ice || (id === 32 && i % 3 === 1))
          put(
            rocks,
            base,
            0xe4edf1,
            0,
            span * (ice ? 0.195 : 0.441),
            0,
            span * 0.864,
            span * 0.174,
            span * 0.741,
          )
      } else if (bamboo) {
        for (let k = 0; k < 3; k++) {
          const cane = group(base, rand() * 1.62, 0, rand())
          cane.rotation.z = rand() * 0.47 - 0.235
          const h = 2.36 + rand() * 4.1
          put(trees, cane, 0x698339, 0, h / 2, 0, 0.049, h, 0.049)
          for (let j = 0.39; j < h; j += 0.48) {
            put(trees, cane, 0x99ac64, 0, j, 0, 0.059, 0.041, 0.059)
            if (j > 0.8)
              put(leaves, cane, 0x5a912d, rand() - 0.5, j, 0, 0.574, 0.159, 0.175).rotation.y = rand() * pi
          }
        }
      } else if (woodland || zone === 'jungle' || id === 49) {
        const h = 3 + rand() * 5
        if (i % 3 === 0) {
          put(trees, base, id === 49 ? 0xafa28c : wood, 0, h / 2, 0, 0.173, h, 0.173).rotation.z =
            0.251 * (rand() - 0.5)
          for (let k = 0; k < 4; k++)
            put(
              leaves,
              base,
              id === 49 ? 0x808b5c : 0x395729,
              rand() - 0.5,
              h * 0.81 + rand(),
              rand() - 0.5,
              1.6,
              1.16,
              1.58,
            )
        }
        for (let k = 0; k < 6; k++)
          put(
            leaves,
            base,
            k % 2 ? 0x4b772e : 0x7a903e,
            rand() * 2,
            0.28 + rand() * 0.35,
            rand(),
            0.45,
            0.41,
            0.49,
          )
      } else if (((plain && !wet) || id === 59 || id === 56) && i % 4 === 0) {
        put(leaves, base, desert ? 0x90743c : 0x97903a, 0, 0.32, 0, 0.82, 0.44, 0.782)
      }
    }
  for (let [arr, geo] of [
    [trees, new T.CylinderGeometry(0.72, 1, 1, 8)],
    [leaves, spray(bamboo ? 'bamboo' : 'leaves')],
    [rocks, stone()],
    [grass, spray('grass')],
    [tall, spray('pine')],
  ]) {
    if (!arr.length) continue
    const obj = batch(
      scene,
      geo,
      arr,
      new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: arr !== trees, roughness: 1 }),
    )
    obj.castShadow = arr !== grass
    obj.receiveShadow = true
  }
  if (id === 24) browseTree(scene, height)
  const actor = resting
    ? restingJaguar(scene, subject)
    : seated
      ? feedingPanda(subject, height)
      : wet
        ? marsh(scene, id, subject, time)
        : id === 35
          ? goldenMonkey(scene, subject)
          : id === 49
            ? koala(scene, subject)
            : id === 36
              ? redPanda(scene, subject)
              : walker(subject, id, height)
  subject.traverse((o) => {
    if (resting && o.isMesh) o.material.fog = false
    if (o.isMesh) o.castShadow = o.receiveShadow = !o.userData.fiber
  })
  const points = [
    [zone, treeDweller ? -0.85 : 1.9, treeDweller ? -1 : -4],
    ['valley', -4, -6],
  ]
  return {
    height,
    actor,
    sun,
    landmarks: points.map(([name, x, z]) => ({
      name,
      point: V(
        x,
        treeDweller && name === zone ? 4.6 : Math.max(wet ? 0 : -Infinity, height(x, z)) + 0.59,
        z,
      ),
    })),
  }
}
