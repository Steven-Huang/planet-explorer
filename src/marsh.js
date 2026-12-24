import { joinedCoat } from './joined-coat'
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { group, mesh, ball, V, pi, tau, batch } from './util'
import { generator, bell, ease, noise } from './dromedary-coat'
import { eye, stroke, blink } from './habitat-shapes'
import { sculpt } from './sculpt'

// The channel floor stays level along the entire feeding route.
export const depth = (id) => (id === 53 ? 1.32 : id === 41 ? 0.157 : id === 60 ? 0.31 : 0.247)
export const shore = (x, z) =>
  Math.hypot(x, z - 3) + 0.47 * Math.sin(0.91 * x + 0.7 * z) + 0.29 * Math.cos(1.29 * z - x * 0.8)
export function marsh(scene, id, parent, time) {
  const water = new Reflector(new T.CircleGeometry(11, 96), {
    textureWidth: 512,
    textureHeight: 384,
    multisample: 0,
  })
  water.rotation.x = -pi / 2
  water.position.z = 3
  scene.add(water)
  const material = water.material
  material.transparent = true
  material.uniforms.clock = time
  const contact = V(0, 10, 0)
  material.uniforms.probe = { value: contact }
  material.uniforms.center = { value: parent.position }
  material.vertexShader =
    'varying vec3 world;\n' +
    material.vertexShader.replace('vUv =', 'world=(modelMatrix*vec4(position,1.)).xyz; vUv =')
  material.fragmentShader = `
 varying vec3 world;
 varying vec4 vUv;
 uniform sampler2D tDiffuse;
 uniform vec3 center;uniform vec3 probe;
 uniform float clock;
 void main(){
  vec2 q=world.xz;
  float t=clock;
  float d=length(q-center.xz);
  float ring=sin(32.*d-5.*t)*exp(-1.7*d);
  float radial=length(q-probe.xz);
  ring+=1.74*sin(54.*radial-9.*t)*exp(-3.8*radial)*(1.-smoothstep(.01,.158,probe.y));
  float small=sin(q.y*56.+4.*sin(q.x*5.+t)+2.*t)+.42*sin(97.*q.y+32.*q.x-3.*t);
  float wave=.42*sin(q.x*4.+q.y*12.-2.*t)+.32*small+0.55*ring;
  float f=abs(normalize(cameraPosition-world).y);
  vec2 uv=vUv.xy/vUv.w+vec2(.003*small,.012*wave);
  vec3 reflection=texture2D(tDiffuse,uv).rgb;
  vec3 color=mix(vec3(.064,.174,.167),reflection,.25+.49*pow(1.-f,3.));
  color+=.026*wave+.038*ring+.056*smoothstep(1.24,1.43,small);
  gl_FragColor=vec4(color,.91-.28*f);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
  const reeds = [],
    seeds = [],
    rng = generator(580)
  for (let j = 0; j < 90; j++) {
    const a = rng() * tau,
      r = 6.4 + rng() * 1.95
    const x = r * Math.cos(a),
      z = 3 + r * Math.sin(a),
      h = 0.43 + rng() * 0.9
    for (let k = 0; k < 23; k++) {
      const g = group(new T.Group(), x + rng() * 0.56, -0.25, z + rng() * 0.52)
      g.rotation.set(0.56 * (rng() - 0.5), rng() * tau, 0.68 * (rng() - 0.5))
      const len = h * (0.67 + rng() * 0.61)
      const reed = group(g, 0, len * 0.5, 0)
      reed.scale.set(0.018, len, 0.018)
      reeds.push([reed, k % 2 ? 0x7d852e : 0xb1a043])
      if (k % 6 === 0) {
        const tip = group(g, 0, len, 0)
        tip.scale.set(0.029, 0.217, 0.029)
        seeds.push([tip, 0x76462a])
      }
    }
  }
  batch(scene, new T.CylinderGeometry(0.17, 1, 1, 5), reeds)
  batch(scene, new T.CylinderGeometry(1, 1, 1, 7), seeds)
  if (id === 53 || id === 41) {
    const pads = []
    for (let j = 0; j < 56; j++) {
      const a = j * 2.4,
        r = 4.51 + 1.002 * rng(),
        pad = group(new T.Group(), r * Math.cos(a), 0.009, 3 + r * Math.sin(a))
      pad.rotation.set(-pi / 2, 0, a)
      pad.scale.setScalar(0.063 + 0.149 * rng())
      pads.push([pad, rng() > 0.5 ? 0x6e953f : 0x58753a])
    }
    batch(scene, new T.CircleGeometry(1, 19, 0.15, tau - 0.32), pads)
  }
  return id === 53 ? capybara(parent) : wader(parent, id, contact)
}

function capybara(parent) {
  const body = group(parent),
    head = group(body, -0.729, 0.205, 0),
    eyes = [],
    feet = []
  const brown = 0x664433
  const paint = (x, y, z) =>
    new T.Color(brown).lerp(new T.Color(0x886047), ease(-0.04, 0.32, y + 0.093 * noise(11 * x, 14 * z)))
  const flex = joinedCoat(
    body,
    head,
    {
      parts: [
        [0.132, 0, 0, 0.984, 0.488, 0.453],
        [0.582, 0.042, 0, 0.584, 0.517, 0.469, 0, 0.132],
        [-0.472, 0.071, 0, 0.525, 0.432, 0.426, 0, 0.14],
      ],
      paint,
      length: 0.035,
    },
    {
      parts: [
        [0, 0, 0, 0.42, 0.411, 0.367, 0.09],
        [-0.287, -0.033, 0, 0.428, 0.304, 0.31, 0.153, 0.089],
        [-0.55, -0.057, 0, 0.221, 0.277, 0.294, 0.08, 0.086],
        [-0.47, -0.197, 0, 0.265, 0.148, 0.247, 0, 0.071],
        ...[-1, 1].flatMap((s) => [
          [0.083, 0.334, s * 0.207, 0.061, 0.108, 0.101, 0, 0.027],
          [0.083, 0.382, s * 0.241, 0.051, 0.068, 0.086, 0, 0.027],
        ]),
      ],
      paint: (x, y, z) => {
        const ear = ease(0.34, 0.405, y + 0.36 * (Math.abs(z) - 0.15)) * bell(x - 0.083, 0.104)
        const pinna = new T.Color(x < 0.045 ? 0x39231b : 0x70452d)

        const c = paint(x, y, z)
        c.lerp(new T.Color(0x98765d), ease(0.26, 0.63, -x))
        c.lerp(
          new T.Color(0x49342a),
          ease(0.671, 0.766, -x) + 0.62 * bell(x + 0.241, 0.129) * bell(y - 0.171, 0.055),
        )
        return c.lerp(pinna, ear)
      },
      length: (x, y) => 0.011 + 0.031 * ease(-0.48, 0.11, x) * (1 - ease(0.27, 0.36, y)),
    },
    (x, y) => 1 - ease(-0.065, 0.645, x - 0.63 * y),
    0.014,
  )
  for (const s of [-1, 1]) {
    eyes.push(eye(head, -0.229, 0.167, s * 0.297, 0.042, s * 1.02))
    ball(head, 0x261a15, -0.709, 0.082, s * 0.122, 0.031, 0.017, 0.037).rotation.z = -0.49
    for (let i = 0; i < 9; i++)
      stroke(
        head,
        0xdbc6a1,
        [
          [-0.63, -0.068 - 0.012 * i, 0.215 * s, 0.0019],
          [-0.737, -0.072 - 0.014 * i, 0.293 * s, 0.0013],
          [-0.84, -0.103 - 0.019 * i, 0.354 * s, 0.0004],
        ],
        9,
        4,
      )
    for (const front of [true, false]) {
      const leg = group(body, front ? -0.46 : 0.68, -0.18, 0.27 * s)
      ball(leg, brown, 0, -0.16, 0, 0.144, 0.36, 0.118)
      ball(leg, 0x5d3b29, 0.12, -0.481, 0, 0.193, 0.065, 0.087)
      feet.push({ leg, side: front ? s : -s })
    }
  }
  const focus = V()
  return {
    focus,
    aim: 0.316,
    size: 3.84,
    yaw: -0.48,
    pitch: 0.153,
    update(t) {
      const a = t * 0.169
      parent.position.set(
        -3 * Math.sin(a),
        -0.18 + 0.021 * Math.sin(3.3 * t) + 0.147 * ease(-0.31, 0.84, Math.sin(0.817 * t - 3.15)),
        3 - 3 * Math.cos(a),
      )
      parent.rotation.y = a
      head.rotation.z = -0.06 + 0.042 * Math.cos(1.8 * t)
      head.rotation.y = 0.075 + 0.176 * Math.sin(1.42 * t)
      for (const { leg, side } of feet) leg.rotation.z = 0.48 + side * 0.45 * Math.sin(t * 4.1)
      flex()
      focus.copy(head.position)
      focus.x -= 0.18
      focus.y += 0.121
      blink(eyes, t)
    },
  }
}

function wader(parent, id, contact) {
  const flamingo = id === 60,
    crane = id === 40,
    ibis = id === 41
  const pale = flamingo ? 0xffeee6 : ibis ? 0xe6dacf : 0xfaf8f0,
    black = 0x242029
  const legs = crane ? 0x262226 : flamingo ? 0xde6863 : 0x9b5142
  const h = flamingo ? 1.31 : ibis ? 0.585 : 1.098
  const body = group(parent, 0, h, 0),
    head = group(parent),
    feet = [],
    eyes = []
  const shell = sculpt([-0.92, -0.48, -0.48], [1.12, 0.58, 0.48], 0.018)
  shell.mass(0, 0.014, 0, 0.691, 0.34, 0.314, -0.056)
  shell.mass(-0.331, 0.023, 0, 0.332, 0.319, 0.29, -0.06, 0.06)
  shell.mass(0.435, 0.055, 0, 0.422, 0.215, 0.245, 0.057, 0.077)
  const geo = shell.surface(),
    p = geo.attributes.position,
    rgb = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const c = new T.Color(pale).multiplyScalar(0.935 + 0.123 * noise(41 * x, 47 * y + 13 * z))
    rgb.push(c.r, c.g, c.b)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  mesh(body, geo, new T.MeshStandardMaterial({ vertexColors: true }))
  // Sample a rounded, continuous profile for the occiput and crown.
  // Radial steps shrink towards the pole to avoid facets in side light.
  const crownSteps = 16
  const crown = Array.from({ length: crownSteps + 1 }, (_, i) => {
    const t = i / crownSteps
    const angle = ((t * 1.5 - 0.5) * pi) / 2
    const hollow = 1 - ease(0, 0.34, t)
    return [0.141 * Math.sin(angle) - 0.044 * hollow, 0.139 * Math.cos(angle) - 0.004 * hollow]
  })
  const neck = stroke(
    parent,
    crane ? black : pale,
    [
      [0, 0, 0, 0.1],
      [1, 0, 0, 0.1],
    ],
    8 * (crownSteps + 4),
    28,
  )
  if (crane) {
    // A white stripe along the nape follows the moving neck surface.
    const geo = neck.shape.geometry,
      uv = geo.attributes.uv,
      colors = []
    for (let i = 0; i < uv.count; i++) {
      const ring = uv.getY(i) * (crown.length + 3)
      const stripe =
        ease(0.56 - 0.62 * ease(3, 7, ring), 0.92, -Math.cos(tau * uv.getX(i))) *
        ease(0.5, 2.1, ring) *
        (1 - ease(6.5, 10, ring))
      const collar = 1 - ease(0.58, 1.09, ring + 0.08 * Math.cos(5 * tau * uv.getX(i)))
      const c = new T.Color(black).lerp(new T.Color(pale), Math.max(stripe, collar))
      colors.push(c.r, c.g, c.b)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    neck.shape.material.vertexColors = true
    neck.shape.material.color.set(0xffffff)
  }
  const axis = V()
  if (crane) ball(head, 0xc41e0c, 0.01, 0.114, 0, 0.101, 0.025, 0.091)
  if (ibis) ball(head, 0xb32a17, -0.071, 0.021, 0, 0.115, 0.074, 0.136)
  if (flamingo) {
    stroke(head, 0xf3a69a, [
      [-0.067, 0, 0, 0.094],
      [-0.221, -0.006, 0, 0.084],
      [-0.309, -0.067, 0, 0.072],
    ])
    stroke(head, black, [
      [-0.292, -0.049, 0, 0.076],
      [-0.354, -0.129, 0, 0.057],
      [-0.413, -0.223, 0, 0.023],
      [-0.426, -0.232, 0, 0.001],
    ])
  } else {
    stroke(head, ibis ? 0x211c1b : 0x93805f, [
      [-0.084, -0.018, 0, 0.065],
      [-0.219, -0.024, 0, 0.041],
      [-0.443, ibis ? -0.089 : -0.029, 0, 0.026],
      [-0.58, ibis ? -0.187 : -0.039, 0, 0.003],
    ])
  }
  for (const s of [-1, 1]) {
    eyes.push(
      eye(
        head,
        -0.061,
        0.026,
        s * (ibis ? 0.132 : 0.124),
        flamingo ? 0.028 : 0.021,
        1.21 * s,
        flamingo ? 0xffd362 : 0x9c622e,
      ),
    )
    if (ibis)
      for (let k = 0; k < 9; k++) {
        stroke(
          head,
          0xe2d9cc,
          [
            [0.008, 0.083, s * k * 0.01, 0.021],
            [0.164, 0.069 - 0.012 * k, s * (0.07 + 0.006 * k), 0.016],
            [0.337 - 0.016 * k, -0.023 - 0.011 * k, s * 0.116, 0.001],
          ],
          12,
          7,
        )
      }
    if (!flamingo)
      stroke(
        head,
        0x382421,
        [
          [-0.128, -0.028, s * 0.057, 0.006],
          [-0.253, -0.036, s * 0.038, 0.004],
          [-0.443, ibis ? -0.097 : -0.038, s * 0.024, 0.003],
          [-0.576, ibis ? -0.185 : -0.039, 0, 0.001],
        ],
        20,
        6,
      )
    const wing = group(body, 0.039, 0.029, 0.188 * s)
    const cover = ball(wing, pale, 0.034, 0, 0, 0.561, 0.274, 0.156)
    cover.rotation.z = 0.054
    // Follow the ellipsoid with overlapping rows of greater and lesser coverts.
    for (let row = 0; row < 4; row++)
      for (let j = 0; j < 10; j++) {
        const x = -0.378 + j * 0.078 + row * 0.028,
          y = 0.14 - row * 0.073 + 0.031 * Math.sin(j * 0.46)
        const d = 1 - ((x - 0.034) / 0.561) ** 2 - (y / 0.274) ** 2
        if (d < 0.179) continue
        const c = new T.Color(pale).multiplyScalar(0.876 + 0.124 * Math.cos(3 * j + row) ** 2)
        if (flamingo) c.lerp(new T.Color(0xfc9276), 0.27 * ease(-0.17, 0.39, x))
        if (ibis) c.lerp(new T.Color(0x998783), 0.25 * ease(-0.03, 0.17, y))
        const f = ball(wing, c, x, y, s * (0.157 * Math.sqrt(d)), 0.124, 0.054, 0.012)
        f.rotation.z = -0.21 + row * 0.046
        f.rotation.y = s * 0.46 * x
        f.rotation.x = -s * 1.9 * y
      }
    // Layer primaries below the folded coverts. The crane’s long black
    // secondaries curve over its short tail when at rest.
    for (let k = 0; k < 15; k++) {
      const u = k / 14,
        d = Math.sin(k * 4.7) * 0.034
      const color = crane ? black : flamingo ? (k < 4 ? 0x32242b : 0xda504b) : 0xf6d6c6
      const root = 0.32 - 0.062 * u,
        tip = (crane ? 1.07 : 0.995) - 0.221 * u + d
      const y = crane ? 0.12 - 0.49 * u : 0.117 - 0.28 * u
      const z = s * (0.004 + 0.056 * u)
      stroke(
        wing,
        color,
        [
          [root, 0.058, z, 0.086],
          [0.61, (crane ? 0.198 : 0.092) - u * 0.216, z, 0.079],
          [tip - 0.126, y + 0.084 + d, z, 0.047],
          [tip, y, z, 0.001],
        ],
        15,
        8,
      )
      for (let j = 0; j < 2; j++) {
        const c = new T.Color(pale).multiplyScalar(0.877 + 0.097 * Math.sin(k * 2.8 + j) ** 2)
        const f = ball(
          wing,
          c,
          0.348 - 0.114 * u - 0.162 * j,
          0.151 - 0.267 * u + 0.035 * j,
          s * (0.092 + 0.057 * Math.sin(u * pi) + 0.021 * j),
          0.289 - 0.043 * u,
          0.051,
          0.019,
        )
        f.rotation.z = 0.151 - 0.371 * u
      }
    }
    const ankle = ball(parent, legs, 0, 0, 0, 0.037, 0.055, 0.036)
    const upper = stroke(
      parent,
      legs,
      [
        [0, 0, 0, 0.04],
        [0, 1, 0, 0.026],
      ],
      8,
    )
    const lower = stroke(
      parent,
      legs,
      [
        [0, 0, 0, 0.02],
        [0, 1, 0, 0.022],
      ],
      8,
    )
    const paw = group(parent)
    for (let j = -1; j <= 1; j++)
      ball(paw, legs, -0.095, 0.016, j * 0.047, 0.129, 0.014, 0.022).rotation.y = 0.39 * j
    feet.push({ s, ankle, upper, lower, paw })
  }
  const focus = V()
  const rise = flamingo ? 1.242 : ibis ? 0.413 : 1.022
  return {
    focus,
    size: flamingo ? 4.16 : crane ? 3.83 : 3.16,
    aim: h + 0.26,
    yaw: -0.317,
    pitch: 0.119,
    update(t) {
      const cycle = t % 12
      const feed = ease(2.6, 4.76, cycle) * (1 - ease(8.5, 10.65, cycle))
      // Finish a whole stride before probing. Restart with the same supporting leg.
      const phase = 2 * Math.floor(t / 12) + 2 * ease(0, 3.35, cycle)
      const stride = ibis ? 0.64 : 0.889
      const a = (stride * phase) / 3
      parent.position.set(-3 * Math.sin(a), 0, 3 - 3 * Math.cos(a))
      parent.rotation.y = a
      const y = h - 0.088 * feed + 0.025 * Math.sin(phase * tau * 2)
      body.position.y = y
      body.rotation.z = feed * 0.234
      const reach = ibis ? 1.172 : flamingo ? 1.21 : 1.471
      const z = feed * 0.177 * Math.sin(2.91 * t)
      const tipY = flamingo ? 0.129 : ibis ? 0.35 : 0.448
      const hx =
        T.MathUtils.lerp(ibis ? -0.81 : -0.867, -reach, feed) -
        0.056 * Math.sin(1.34 * t) -
        (ibis ? 0.12 : 0.457) * Math.sin(pi * feed)
      const hy =
        T.MathUtils.lerp(y + rise, tipY, feed) + 0.034 * Math.sin(3 * t) - 0.051 * feed * Math.cos(5 * t)
      head.position.set(hx, hy, z)
      head.rotation.set(
        0,
        0.094 * Math.sin(2 * t),
        T.MathUtils.lerp(ibis ? 0.275 : 0.051, flamingo ? 2.24 : ibis ? 0.525 : 0.97, feed) +
          0.046 * Math.sin(t * 3),
        'YXZ',
      )
      contact
        .set(flamingo ? -0.426 : -0.58, flamingo ? -0.232 : ibis ? -0.187 : -0.039, 0)
        .applyQuaternion(head.quaternion)
        .add(head.position)
        .applyQuaternion(parent.quaternion)
        .add(parent.position)
      const curve = [
        [-0.366, y - 0.018, 0, 0.226],
        [-0.553 - 0.114 * feed, y + 0.22 * rise - 0.077 * feed, z * 0.18, ibis ? 0.142 : 0.151],
        [flamingo ? -0.774 : -0.685, T.MathUtils.lerp(y, hy, 0.428), z * 0.46, flamingo ? 0.076 : 0.091],
        [flamingo ? -0.536 : -0.643, T.MathUtils.lerp(y, hy, 0.815), z * 0.82, flamingo ? 0.065 : 0.079],
      ]
      const arc = Math.sin(pi * feed)
      // Unfold forward first, then lower the bill. Short ibis necks
      // extend almost horizontally while the flamingo forms a deep arch.
      const probe = [
        [-0.366, y - 0.08],
        [-0.594, y - (ibis ? 0.07 : 0.114)],
        [ibis ? -0.812 : flamingo ? -1.029 : -0.989, T.MathUtils.lerp(y, hy, ibis ? 0.28 : 0.368)],
        [hx + (ibis ? 0.193 : flamingo ? 0.023 : 0.224), T.MathUtils.lerp(y, hy, 0.742)],
      ]
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 2; j++) curve[i][j] = T.MathUtils.lerp(curve[i][j], probe[i][j], feed)
        curve[i][0] -= arc * i * (ibis ? 0.041 : 0.129)
      }
      // Keep enough arc length to fan out into the occiput even during
      // the short ibis's tightest tuck, without doubling back at the skull.
      const nape = curve[3]
      axis.fromArray(nape).sub(head.position)
      const length = axis.length()
      axis.normalize()
      if (length < 0.212) {
        for (let j = 0; j < 3; j++) nape[j] += axis.getComponent(j) * (0.212 - length)
      }
      for (const [d, r] of crown) {
        curve.push([hx - axis.x * d, hy - axis.y * d, z - axis.z * d, r])
      }
      neck.bend(curve)
      this.aim = h + 0.26 - feed * (ibis ? 0.23 : 0.52)
      for (const { s, ankle, upper, lower, paw } of feet) {
        const f = (phase + (s > 0 ? 0.5 : 0)) % 1,
          u = ease(0.595, 1, f)
        const dx = stride * (f - u - 0.2975),
          dz = s * 0.116,
          dy = -depth(id) + Math.sin(u * pi) * 0.25
        paw.position.set(dx, dy, dz)
        const kneeY = (dy + y - 0.185) * 0.5
        const kx =
          dx * 0.5 +
          0.059 +
          Math.sqrt(Math.max(0.004, ((h + depth(id) - 0.16) ** 2 - (y - 0.185 - dy) ** 2 - dx * dx) * 0.25))
        ankle.position.set(kx, kneeY, dz)
        upper.bend([
          [0.032, y - 0.136, dz, 0.051],
          [kx, kneeY, dz, 0.024],
        ])
        lower.bend([
          [kx, kneeY, dz, 0.023],
          [dx, dy + 0.021, dz, 0.018],
        ])
      }
      focus.copy(head.position)
      focus.x -= 0.093 * Math.cos(head.rotation.z)
      blink(eyes, t)
    },
  }
}
