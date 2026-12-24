import { joinedCoat } from './joined-coat'
import * as T from 'three'
import { group, ball, V, mesh, canvas, batch, pi, tau } from './util'
import { generator, ease, noise, bell, coat } from './dromedary-coat'
import { fur, stroke, eye, blink } from './habitat-shapes'

const base = 3.9,
  trunk = -0.56,
  radius = 0.302,
  tilt = 0.147
const cream = new T.Color(0xeee2cc),
  coal = new T.Color(0x241d1a)
function tree(scene, koala, heavy = false) {
  const rng = generator(490)
  const ctx = canvas(512, 1024)
  ctx.fillStyle = koala ? '#947a63' : '#594839'
  ctx.fillRect(0, 0, 512, 1024)
  for (let i = 0; i < 22000; i++) {
    const x = rng() * 512,
      y = rng() * 1024,
      d = 4 + rng() ** 4 * 185
    ctx.strokeStyle = rng() < 0.55 ? '#2f1d1857' : '#fff5d83a'
    ctx.lineWidth = 0.45 + 8 * rng() ** 6
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + 8 * rng(), y + d * 0.38, x + 12 * rng() - 7, y + d)
    ctx.stroke()
  }
  const map = new T.CanvasTexture(ctx.canvas)
  map.wrapT = T.RepeatWrapping
  map.repeat.y = 3
  map.colorSpace = T.SRGBColorSpace
  const bark = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.021, roughness: 1 })
  const stand = group(scene, 0, base, 0)
  if (koala) stand.rotation.z = tilt
  function wood(rows) {
    const o = stroke(stand, bark, rows, rows.length > 3 ? 56 : 10, rows.length > 3 ? 36 : 8).shape
    o.castShadow = o.receiveShadow = true
    return o
  }
  if (koala) {
    const main = wood([
      [trunk, -5, 0, 0.55],
      [trunk, -0.6, 0, radius],
      [trunk, 1.48, 0, radius],
      [trunk, 3.62, 0, radius],
      [trunk, 6, 0, 0.22],
      [-0.48, 9, 0.4, 0.08],
    ])
    main.material = bark.clone()
    main.material.transparent = true
    stand.userData.trunk = main
    wood([
      [trunk, -0.65, 0, 0.205],
      [0.42, -0.24, -0.18, 0.193],
      [1.42, 0.64, -0.68, 0.15],
      [2.34, 2.86, -1, 0.094],
      [2.5, 6, -1.3, 0.03],
    ])
  } else {
    wood([
      [2.8, -4.7, -1, 0.59],
      [2.21, -1, -0.7, 0.43],
      [2.33, 1.67, -0.8, 0.36],
      [2, 5, -1, 0.14],
    ])
    if (heavy) {
      wood([
        [2.26, -0.96, -0.71, 0.49],
        [1.59, -0.46, -0.27, 0.411],
        [0.67, -0.356, 0, 0.361],
        [-0.712, -0.34, 0, 0.352],
        [-1.67, -0.29, -0.067, 0.299],
        [-2.54, 0.18, -0.48, 0.209],
        [-3.92, 2.07, -1.13, 0.085],
      ])
      wood([
        [-1.04, -0.198, -0.08, 0.191],
        [-1.67, 0.086, -0.41, 0.186],
        [-1.97, 0.94, -0.993, 0.123],
        [-1.82, 2.72, -1.54, 0.042],
      ])
    } else
      wood([
        [2.38, -0.9, -0.67, 0.37],
        [1.31, -0.23, -0.11, 0.287],
        [0.48, -0.24, 0, 0.253],
        [-0.74, -0.225, 0, 0.23],
        [-1.8, -0.18, -0.12, 0.211],
        [-3, 0.69, -0.81, 0.13],
        [-4, 2, -1, 0.055],
      ])
  }
  const leaves = [],
    crowns = [],
    branchRng = generator(291)
  function canopy(x, y, z) {
    if (!heavy) return
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        d = i === 0 ? 0 : branchRng() * 1.1 + 0.34
      const twig = group(new T.Group(), x + Math.cos(a) * d, y + 0.52 - 0.37 * d, z + Math.sin(a) * d)
      twig.scale.set(0.99 + branchRng() * 0.62, 0.48 + branchRng() * 0.47, 1.23)
      twig.rotation.set(branchRng() * 0.32, a, branchRng() * 0.38 - 0.19)
      crowns.push([twig, [0x32582b, 0x497432, 0x375a2b, 0x22492d][i % 4]])
    }
  }
  for (let i = 0; i < 34; i++) {
    const a = tau * rng(),
      r = 10 + rng() * 7
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    const top = 5 + rng() * 3
    canopy(x - 0.5, top, z)
    wood([
      [x, -5, z, 0.26],
      [x + 0.41, 1, z, 0.19],
      [x - 0.5, top, z, 0.07],
    ])
  }
  for (let j = 0; j < 46; j++) {
    const near = j < 6
    const x = near ? (j % 2 ? -1 : 1) * (koala ? 1.55 : 2.2) : rng() * 16 - 8
    const y = near ? (koala ? 1.17 : heavy ? 1.87 : 0) + rng() * 3 : 5 * rng() - 1,
      z = near ? -1.35 - rng() : -4 - rng() * 5
    const stem = near ? (koala ? (x < 0 ? trunk : 2.35) : x < 0 ? -3.6 : 2.2) : x - 0.8
    if (heavy && !near) {
      canopy(stem - 0.31, y + 2.47, z + 0.14)
      wood([
        [stem - 0.28, -5.3, z, 0.15],
        [stem, y - 0.7, z, 0.094],
        [stem - 0.31, y + 2.47, z + 0.14, 0.061],
      ])
    }
    wood([
      [
        stem,
        near ? (koala ? (x < 0 ? y + 1 : y) : heavy ? (x < 0 ? 1.53 : y * 0.64) : y * 0.37) : y - 0.7,
        near ? (koala ? (x < 0 ? 0 : -1) : -0.85) : z,
        0.045,
      ],
      [x * 0.95, y + 0.27, z + 0.28, 0.022],
      [x, y, z, 0.003],
    ])
    for (let k = 0; k < 10; k++) {
      const dx = rng() * 1.7 - 0.85,
        dz = rng() - 0.5,
        h = rng() * 0.76 - 0.46
      if (near)
        stroke(
          stand,
          0x78634a,
          [
            [x, y, z, 0.011],
            [x + dx, y + h, z + dz, 0.002],
          ],
          5,
          5,
        )
      for (let i = 0; i < 9; i++) {
        const g = group(new T.Group(), x + (dx * i) / 9, y + (h * i) / 9, z + (dz * i) / 9)
        g.rotation.set(rng() * 1.7 - 0.8, rng() * tau, (rng() - 0.5) * 2.42)
        g.scale.set(koala ? 0.068 : 0.15, 0.36 + rng() * 0.39, 1)
        leaves.push([g, [0x425b30, 0x658538, 0x96ac56, 0x3a683d, 0x688454][i % 5]])
      }
    }
  }
  const blade = new T.PlaneGeometry(1, 1, 2, 8),
    p = blade.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = 0.5 - p.getY(i),
      w = Math.sin(pi * u)
    p.setXYZ(i, w * p.getX(i) + 0.39 * u * u, -u, 0.098 * u * u + (i % 3 === 1 ? 0.016 * w : 0))
  }
  blade.computeVertexNormals()
  const crown = batch(stand, blade, leaves, new T.MeshStandardMaterial({ side: T.DoubleSide }))
  crown.receiveShadow = crown.castShadow = true
  if (heavy) {
    // Only clear foreground branches along the sight line while orbiting.
    // The supporting limb stays solid. Walking freely restores the canopy.
    canopy(2, 5, -1)
    const canopyMesh = batch(stand, new T.IcosahedronGeometry(1, 1), crowns)
    canopyMesh.receiveShadow = true
    const follow = { value: 1 }
    for (const material of [bark, crown.material, canopyMesh.material]) {
      material.onBeforeCompile = (shader) => {
        shader.uniforms.followCat = follow
        shader.fragmentShader =
          'uniform float followCat;\n' +
          shader.fragmentShader.replace(
            '#include <alphatest_fragment>',
            `
          #include <alphatest_fragment>
          vec3 toCat=-(viewMatrix*vec4(0.,${base + 0.23},0.,1.)).xyz;
          vec3 sight=normalize(toCat);
          float depth=dot(sight,vViewPosition);
          float ahead=length(toCat)-depth;
          float radial=length(vViewPosition-depth*sight);
          float fade=smoothstep(1.34,1.74,ahead)*(1.-smoothstep(1.38,1.72,radial));
          if(followCat*fade>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))))discard;
          `,
          )
      }
    }
    return (_, free) => {
      follow.value = free ? 0 : 1
    }
  }
  return stand.userData.trunk
}

export function koala(scene, parent) {
  const stem = tree(scene, true)
  parent.rotation.z = tilt
  const body = group(parent),
    head = group(body, 0.247, 1.254, 0),
    eyes = [],
    arms = []
  const grey = 0x737578
  const flex = joinedCoat(
    body,
    head,
    {
      parts: [
        [0.227, 0.485, 0, 0.476, 0.586, 0.433],
        [0.181, 0.861, 0, 0.351, 0.423, 0.342, 0.06, 0.105],
      ],
      paint: (x, y, z) => {
        const bib = ease(-0.033, 0.238, -x + 0.126 * y + 0.041 * noise(z * 15, y * 12))
        return new T.Color(grey).lerp(cream, Math.max(bib, 0.54 * ease(0.52, 0.68, x) * bell(y - 0.34, 0.16)))
      },
      length: 0.038,
    },
    {
      parts: [
        [0, 0, 0, 0.342, 0.328, 0.398],
        [-0.114, -0.084, 0, 0.291, 0.23, 0.375, 0, 0.084],
        [-0.305, -0.099, 0, 0.174, 0.163, 0.197, 0, 0.073],
        ...[-1, 1].map((s) => [-0.029, 0.218, 0.41 * s, 0.107, 0.199, 0.193, 0, 0.055]),
      ],
      paint: (x, y, z) => {
        const a = Math.abs(z)
        const ear = ease(0.26, 0.384, a + 0.26 * (y - 0.17)) * ease(-0.01, 0.115, y)
        const rim = Math.hypot((y - 0.218) / 0.206, (a - 0.41) / 0.159)
        const pinna = new T.Color(x < -0.065 ? 0x63504a : grey).lerp(cream, 0.87 * ease(0.47, 1, rim))

        const d = Math.hypot((Math.abs(z) - 0.178) / 0.099, (y - 0.014) / 0.085)
        const c = new T.Color(0x797678).lerp(cream, 0.68 * bell(d - 1, 0.55) + 0.91 * ease(0.112, 0.22, -y))
        return c.lerp(coal, 0.89 * bell(d, 0.831)).lerp(pinna, ear)
      },
      length: (x, y, z) => {
        const a = Math.abs(z)
        const rim = Math.hypot((y - 0.218) / 0.206, (a - 0.41) / 0.159)
        return (
          0.011 +
          0.018 * ease(0.27, 0.436, a) +
          ease(0.316, 0.42, a + 0.35 * (y - 0.121)) *
            (0.102 + 0.049 * noise(31 * y, 39 * z)) *
            ease(0.39, 0.95, rim)
        )
      },
    },
    (x, y) => ease(-0.516, -0.08, y + 0.5 * Math.max(0, -x - 0.052)),
    0.012,
  )
  const nose = new T.MeshStandardMaterial({ color: 0x211c1c, roughness: 0.53 })
  ball(head, nose, -0.444, -0.003, 0, 0.065, 0.117, 0.079).rotation.z = -0.22

  stroke(head, 0x342318, [
    [-0.424, -0.174, -0.109, 0.001],
    [-0.452, -0.183, 0, 0.004],
    [-0.424, -0.174, 0.109, 0.001],
  ])
  for (const s of [-1, 1]) {
    ball(head, 0x080606, -0.497, -0.058, 0.058 * s, 0.011, 0.013, 0.021).rotation.y = 0.45 * s
    eyes.push(eye(head, -0.355, 0.021, 0.184 * s, 0.036, 0.42 * s, 0x674425))
    for (const front of [true, false]) {
      const paw = group(parent)
      const limb = stroke(
        parent,
        0x827f78,
        [
          [0, 0, 0, 0.1],
          [1, 0, 0, 0.1],
        ],
        32,
        24,
      )
      const geo = limb.shape.geometry
      parent.remove(limb.shape)
      const follow = coat(
        parent,
        geo,
        () => new T.Color(front ? 0x827e77 : grey),
        false,
        () => 0.022,
      )
      ball(paw, 0x615950, 0, 0, 0, 0.115, 0.064, 0.046)
      for (let j = -2; j <= 2; j++) {
        const up = j * 0.027 + (front ? (j < 0 ? -0.016 : 0.017) : 0)
        stroke(
          paw,
          0x55483f,
          [
            [0.03, 0, 0, 0.026],
            [-0.088, up, 0, 0.021],
            [-0.145, up * 1.25, -s * 0.02, 0.012],
          ],
          9,
          7,
        )
        stroke(
          paw,
          0x211b17,
          [
            [-0.124, up * 1.2, -s * 0.01, 0.012],
            [-0.173, up * 1.3, -s * 0.044, 0.006],
            [-0.185, up * 1.32, -s * 0.069, 0.001],
          ],
          8,
          6,
        )
      }
      arms.push({ s, front, paw, bend: limb.bend, follow })
    }
  }
  const focus = V()
  return {
    aim: 0.89,
    focus,
    yaw: 0.245,
    size: 3.12,
    view(yaw, free) {
      stem.material.opacity = free ? 1 : 1 - 0.87 * ease(0.75, 0.927, -Math.sin(yaw))
    },
    update(t) {
      // Feet hold the same bark point throughout each support phase.
      const cycle = t % 18
      const dir = cycle < 9 ? 1 : -1
      const phase = Math.min(3, Math.max(0, ((cycle % 9) - 1) / 1.4))
      const climb = (u) => 0.373 * (dir === 1 ? u : 3 - u)
      const lift = climb(phase)
      parent.position.set(-lift * Math.sin(tilt), base + lift * Math.cos(tilt), 0)
      const moving = Math.sin(pi * phase) ** 2
      body.position.set(0.038 * moving, 0.012 * Math.sin(t * 2.2), 0.024 * Math.sin(phase * tau) * dir)
      head.rotation.set(
        0.05 * Math.sin(t * 1.2),
        1.18 + 0.26 * Math.sin(0.8 * t) - 0.59 * moving,
        0.08 - 0.37 * moving + 0.143 * ease(5.4, 7.9, cycle % 9),
        'YXZ',
      )
      flex()
      focus.copy(head.position).add(body.position)
      blink(eyes, t)
      for (const { s, front, paw, bend, follow } of arms) {
        const order = (s === 1 ? 0 : 0.48) + (front === dir > 0 ? 0 : 0.24)
        const u = ease(order, order + 0.28, phase % 1)
        const y = (front ? 0.775 : 0.234) + climb(Math.floor(phase) + u) - lift + s * 0.052
        const z = (radius + 0.021 + 0.084 * Math.sin(pi * u)) * s
        paw.position.set(trunk + (front ? 0.091 : 0.149), y, z - s * (front ? 0.008 : 0.03))
        const dx = body.position.x
        bend(
          front
            ? [
                [0.101 + dx, 0.982, s * 0.215, 0.153],
                [0.182 + dx, 0.782, s * 0.361, 0.145],
                [-0.062, 0.524 + y * 0.19, s * 0.403, 0.119],
                [-0.317, y - 0.053, z * 1.11, 0.084],
                [trunk + 0.097, y, z, 0.057],
              ]
            : [
                [0.337 + dx, 0.393, s * 0.233, 0.206],
                [0.21 + dx, 0.445, s * 0.332, 0.207],
                [-0.028, 0.402 + y * 0.21, s * 0.39, 0.161],
                [-0.203, y + 0.056, z * 1.16, 0.104],
                [trunk + 0.152, y, z - s * 0.03, 0.062],
              ],
        )
        follow()
      }
    },
  }
}

export function redPanda(scene, parent) {
  tree(scene, false)
  parent.position.y = base
  const rust = 0x873415
  const body = group(parent),
    head = group(body, -0.758, 0.424, 0),
    eyes = []
  const flex = joinedCoat(
    body,
    head,
    {
      parts: [
        [0.04, 0.295, 0, 0.81, 0.364, 0.35],
        [0.457, 0.297, 0, 0.442, 0.38, 0.358, 0, 0.087],
        [-0.438, 0.34, 0, 0.357, 0.374, 0.321, 0, 0.091],
      ],
      paint: (x, y, z) => new T.Color(rust).lerp(coal, 1 - ease(0.16, 0.365, y - 0.06 * Math.sin(x * 7))),
      length: 0.044,
    },
    {
      parts: [
        [0, 0, 0, 0.295, 0.265, 0.354],
        [-0.07, -0.049, 0, 0.245, 0.184, 0.38, 0, 0.049],
        [-0.266, -0.08, 0, 0.149, 0.112, 0.15, 0, 0.035],
        ...[-1, 1].flatMap((s) => [
          [0.022, 0.228, s * 0.24, 0.079, 0.146, 0.128, 0, 0.038],
          [0.015, 0.306, s * 0.277, 0.045, 0.081, 0.06, 0, 0.038],
        ]),
      ],
      paint: (x, y, z) => {
        const ear = (1 - ease(0.069, 0.121, x)) * ease(0.205, 0.264, y) * ease(0.12, 0.18, Math.abs(z))
        const pinna = new T.Color(x < 0.022 ? 0x392522 : rust).lerp(cream, ease(-0.041, -0.006, x) * 0.92)

        const a = Math.abs(z) + noise(x * 33, y * 34) * 0.016
        const brow = Math.hypot((a - 0.203) / 0.071, (y - 0.122 - 0.11 * (a - 0.19)) / 0.048)
        const cheek = ease(0.177, 0.233, a - 0.41 * y) * ease(-0.05, 0.045, 0.5 * a - y - 0.073)
        const muzzle = (1 - ease(0.115, 0.165, a)) * ease(0.0, 0.091, 0.031 - y)
        const c = new T.Color(rust).lerp(cream, Math.max(cheek, muzzle, 1 - ease(0.66, 1.23, brow)))
        return c
          .lerp(coal, ease(0.092, 0.43, bell(a - 0.166 + 0.561 * y, 0.052) * bell(y + 0.039, 0.142)))
          .lerp(new T.Color(rust), ease(-0.088, 0.063, x))
          .lerp(pinna, ear)
      },
      length: (x, y, z) =>
        0.014 +
        0.066 * ease(0.26, 0.377, Math.abs(z)) * (1 - ease(0.1, 0.23, y)) * (1 - ease(0, 0.158, x)) +
        0.01 * ease(0.18, 0.26, y),
    },
    (x, y) => 1 - ease(0.042, 0.621, x - 0.26 * Math.max(0, y)),
    0.012,
  )
  ball(head, 0x231a17, -0.404, -0.052, 0, 0.044, 0.039, 0.052)
  for (const s of [-1, 1]) {
    eyes.push(eye(head, -0.267, 0.011, s * 0.166, 0.036, s * 0.49))
    for (let j = 0; j < 5; j++)
      stroke(
        head,
        0xe4d9bf,
        [
          [-0.354, -0.077 - j * 0.011, 0.12 * s, 0.002],
          [-0.36, -0.072 - j * 0.016, 0.22 * s, 0.0016],
          [-0.335, -0.08 - j * 0.023, 0.32 * s, 0.0003],
        ],
        10,
        4,
      )
    for (const fore of [true, false]) {
      const limb = group(parent, fore ? -0.433 : 0.513, 0.208, 0.283 * s)
      fur(
        limb,
        [
          [0, 0, 0, 0.16, 0.23, 0.128],
          [-0.049, -0.18, 0.044 * s, 0.126, 0.223, 0.108, -0.21],
          [-0.136, -0.359, 0.046 * s, 0.154, 0.093, 0.105, -0.03],
        ],
        0x271e1b,
        0.025,
        0.014,
      )
    }
  }
  const tail = group(body, 0.62, 0.31, 0)
  const { shape, bend } = stroke(
    tail,
    rust,
    [
      [0, 0, 0, 0.1],
      [1, 0, 0, 0.1],
    ],
    102,
    48,
  )
  const geo = shape.geometry
  tail.remove(shape)
  const path = [
    [0, 0, 0, 0.139],
    [0.181, 0.016, 0.154, 0.144],
    [0.311, -0.043, 0.297, 0.162],
    [0.488, -0.433, 0.45, 0.19],
    [0.48, -0.929, 0.48, 0.188],
    [0.309, -1.344, 0.526, 0.159],
    [0.199, -1.456, 0.541, 0.095],
    [0.153, -1.48, 0.55, 0.001],
  ]
  bend(path)
  coat(
    tail,
    geo,
    (x, y, z) =>
      new T.Color(0x8b391c).lerp(
        new T.Color(0xe49144),
        ease(0.17, 0.407, z) * ease(-0.62, 0.6, Math.cos(25 * y - 9 * z)),
      ),
    false,
    () => 0.055,
  )
  const focus = V()
  return {
    aim: 0.05,
    size: 3.45,
    yaw: -0.42,
    focus,
    update(t) {
      body.position.y = 0.011 * Math.sin(t * 2.37)
      head.rotation.set(
        0.06 * Math.sin(t),
        0.63 + 0.53 * Math.cos(t * 0.63),
        0.17 + 0.107 * Math.sin(t * 0.95) + 0.347 * ease(0.38, 0.972, Math.sin(t * 0.409)),
        'YXZ',
      )
      flex()
      focus.copy(head.position).add(body.position)
      tail.rotation.z = 0.192 * Math.sin(1.42 * t - 0.47)
      tail.rotation.x = 0.095 * Math.sin(t * 1.17)
      blink(eyes, t)
    },
  }
}

// Seated on a bough. One hand stays planted while the other brings a sprig to the lips.
export function goldenMonkey(scene, parent) {
  tree(scene, false)
  parent.position.y = base
  const body = group(parent),
    head = group(body, -0.159, 1.204, 0),
    eyes = []
  const gold = 0xae6529,
    amber = 0xcf7a2f,
    dark = 0x443126
  const flex = joinedCoat(
    body,
    head,
    {
      parts: [
        [0.079, 0.413, 0, 0.383, 0.46, 0.333],
        [-0.028, 0.798, 0, 0.325, 0.433, 0.308, 0.21, 0.12],
        [0.391, 0.248, 0.075, 0.151, 0.128, 0.117, -0.313, 0.071],
      ],
      paint: (x, y, z) =>
        new T.Color(gold)
          .lerp(new T.Color(0x604638), ease(0.04, 0.39, x + 0.17 * y))
          .lerp(cream, ease(0.08, 0.34, -x)),
      length: 0.056,
    },
    {
      parts: [
        [0, 0, 0, 0.281, 0.328, 0.318],
        [-0.048, 0.21, 0, 0.248, 0.137, 0.271, 0, 0.078],
      ],
      paint: (x, y, z) => new T.Color(amber).lerp(new T.Color(0x572f20), ease(0.023, 0.38, y)),
      length: () => 0.043,
    },
    (x, y) => ease(-0.511, -0.13, y + 0.64 * Math.max(0, -x)),
    0.012,
  )
  fur(
    head,
    [
      [-0.229, 0.002, 0, 0.116, 0.217, 0.235],
      [-0.32, -0.106, 0.053, 0.09, 0.073, 0.104, 0, 0.028],
      [-0.32, -0.106, -0.053, 0.09, 0.073, 0.104, 0, 0.028],
      [-0.291, -0.183, 0, 0.104, 0.066, 0.105, 0, 0.024],
    ],
    (x, y, z) =>
      new T.Color(0x91cff5)
        .lerp(new T.Color(0x162332), 0.99 * bell(y - 0.067, 0.051) * bell(Math.abs(z) - 0.105, 0.105))
        .lerp(
          new T.Color(0x69321a),
          ease(0.078, 0.154, y + 0.018 * noise(32 * y, 45 * z) + 0.17 * Math.abs(z)),
        )
        .lerp(new T.Color(0xeddccb), ease(0.036, 0.094, -y))
        .lerp(new T.Color(0xba8977), 0.66 * bell(y + 0.152, 0.017)),
    0.001,
    0.007,
  )
  ball(head, 0x83b5d0, -0.353, -0.006, 0, 0.048, 0.059, 0.039)
  stroke(head, 0x3c2925, [
    [-0.378, -0.142, -0.106, 0.002],
    [-0.395, -0.154, -0.053, 0.005],
    [-0.391, -0.15, 0, 0.005],
    [-0.395, -0.154, 0.053, 0.005],
    [-0.378, -0.142, 0.106, 0.002],
  ])
  for (const s of [-1, 1]) {
    ball(head, 0x1b1c21, -0.396, -0.004, s * 0.017, 0.007, 0.026, 0.009).rotation.x = -s * 0.22
    eyes.push(eye(head, -0.32, 0.054, s * 0.107, 0.031, s * 0.31, 0x32251b))
    fur(
      head,
      [[-0.133, -0.067, s * 0.247, 0.138, 0.217, 0.094, 0.135]],
      (x, y, z) =>
        new T.Color(0x8b401c).lerp(
          new T.Color(0xd28942),
          ease(0.06, 0.285, -y + 0.03 * noise(z * 34, x * 31)),
        ),
      0.068,
      0.012,
    )
    fur(
      body,
      [
        [0.042, 0.265, s * 0.242, 0.318, 0.215, 0.164, 0.26],
        [-0.182, 0.234, s * 0.282, 0.16, 0.224, 0.111, -0.27],
      ],
      0xb07432,
      0.033,
      0.016,
    )
    ball(body, dark, -0.29, 0.038, s * 0.161, 0.157, 0.065, 0.091)
  }
  const hand = group(body),
    mouth = V(),
    elbow = V()
  const arm = stroke(body, gold, [
    [0, 0, 0, 0.1],
    [1, 0, 0, 0.1],
  ])
  stroke(body, gold, [
    [0, 0.897, -0.194, 0.14],
    [0.167, 0.562, -0.326, 0.108],
    [0.414, 0.239, -0.27, 0.079],
    [0.548, 0.028, -0.118, 0.074],
  ])
  ball(body, dark, 0.561, 0.014, -0.111, 0.114, 0.061, 0.077)
  ball(hand, dark, 0, 0, 0, 0.061, 0.09, 0.064)
  for (let i = 0; i < 4; i++)
    ball(hand, 0x593829, -0.04, 0.056, 0.031 * i - 0.051, 0.027, 0.062, 0.018).rotation.z = -0.39
  stroke(hand, 0x69482a, [
    [0, -0.093, 0, 0.009],
    [-0.047, 0.173, 0, 0.003],
  ])
  for (let i = 0; i < 4; i++)
    ball(
      hand,
      i % 2 ? 0x589031 : 0x88a830,
      -0.065,
      0.09 + 0.028 * i,
      0.032 * (i % 2),
      0.082,
      0.019,
      0.035,
    ).rotation.z = -0.54 + i * 0.2
  const trail = (t) => [
    [0.23, 0.296, 0, 0.132],
    [0.417, 0.237, 0.088, 0.104],
    [0.581, 0.154, 0.176, 0.086],
    [0.851, -0.118, 0.37, 0.077],
    [0.832, -0.594, 0.42, 0.069],
    [0.912 + 0.149 * Math.sin(t), -0.863, 0.462, 0.058],
    [1.19 + 0.139 * Math.sin(t), -0.96, 0.51, 0.022],
  ]
  const tail = stroke(body, 0xb77939, trail(0), 55)
  body.remove(tail.shape)
  const followTail = coat(
    body,
    tail.shape.geometry,
    (x, y, z) => new T.Color(0x604638).lerp(new T.Color(0xb77939), ease(0.39, 0.671, x)),
    false,
    (x, y) => 0.017 + 0.022 * ease(0.03, 0.267, y),
  )
  const focus = V()
  return {
    aim: 0.615,
    focus,
    yaw: -0.495,
    size: 3.49,
    update(t) {
      const chew = ease(0.09, 0.86, Math.sin((t - 0.76) * 1.21))
      body.position.y = 0.011 * Math.sin(2.6 * t)
      head.rotation.set(
        0.053 * Math.sin(t),
        0.89 + 0.29 * Math.cos(t * 0.84),
        0.085 + (0.234 + 0.028 * Math.sin(12 * t)) * chew,
        'YXZ',
      )
      flex()
      focus.copy(head.position).add(body.position)
      mouth.set(-0.421, -0.214, 0.057).applyQuaternion(head.quaternion).add(head.position)
      hand.position.set(-0.615, 0.42, 0.236).lerp(mouth, chew)
      elbow.set(-0.012 - 0.16 * chew, 0.564 + 0.073 * chew, 0.404)
      arm.bend([
        [0.034, 0.856, 0.19, 0.128],
        [...elbow, 0.11],
        [...hand.position, 0.055],
      ])
      tail.bend(trail(t))
      followTail()
      blink(eyes, t)
    },
  }
}

export function jaguarPerch(scene) {
  return { base, view: tree(scene, false, true) }
}
