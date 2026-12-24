import * as T from 'three'
import { V, group } from './util'
import { ease, noise } from './dromedary-coat'
import { felineHead } from './stripe-head'
import { bodyColor } from './field-marks'
import { blink, fur, stroke } from './habitat-shapes'
import { jaguarPerch } from './treetop'

// The chest and haunches bear weight on top of the branch. The near
// foreleg hangs past its edge and the far forepaw folds under the jaw.
export function restingJaguar(scene, parent) {
  const { base, view } = jaguarPerch(scene)
  parent.position.y = base
  const ribs = group(parent),
    head = group(parent)
  const { lids, ears } = felineHead(head, 29)
  const tan = 0xc58a44
  function coat(x, y, z) {
    const limbs = Math.max(
      ease(0.29, 0.415, Math.abs(z)) * (1 - ease(0.09, 0.398, y)),
      1 - ease(0.02, 0.211, y),
    )
    const pigment = bodyColor(
      new T.Color(tan),
      29,
      x * (1 + limbs * 0.31),
      y - 0.31 + 0.12 * limbs + 0.29 * Math.min(y, 0),
      z,
      0.94,
      0.421,
      limbs,
    )
    return pigment.multiplyScalar(0.93 + 0.18 * noise(19 * y, 24 * x + z))
  }
  fur(
    ribs,
    [
      [0.011, 0.337, 0, 0.963, 0.364, 0.347, 0.013],
      [0.683, 0.311, 0, 0.435, 0.37, 0.355, -0.154, 0.127],
      [1.016, 0.347, 0.073, 0.145, 0.124, 0.112, -0.387, 0.075],
      [-0.569, 0.369, 0, 0.412, 0.381, 0.359, -0.17, 0.121],
      [-0.856, 0.366, 0.031, 0.401, 0.302, 0.295, 0.002, 0.106],
      [-0.667, 0.321, 0.243, 0.23, 0.348, 0.182, 0.216, 0.108],
      [-0.59, 0.312, -0.239, 0.231, 0.342, 0.19, 0.182, 0.094],
    ],
    coat,
    0.012,
    0.012,
  )
  const legs = [
    [-0.684, 0.136, 0.352, 0.172, 0.318, 0.148, 0.047],
    [-0.725, -0.153, 0.402, 0.124, 0.29, 0.112, -0.153, 0.098],
    [-0.742, -0.412, 0.383, 0.101, 0.193, 0.095, 0.098, 0.056],
    [-0.691, -0.542, 0.38, 0.141, 0.121, 0.113, 0.205, 0.045],
    [-0.646, 0.219, -0.312, 0.184, 0.261, 0.156, 0.081],
    [-0.904, 0.104, -0.256, 0.371, 0.121, 0.114, 0.056, 0.087],
    [-1.228, 0.098, -0.168, 0.192, 0.112, 0.147, 0.067, 0.054],
  ]
  for (const s of [-1, 1]) {
    const x = s < 0 ? 0.664 : 0.528
    legs.push(
      [x, 0.236, s * 0.241, 0.337, 0.319, 0.194, -0.572, 0.103],
      [x - 0.138, 0.058, s * 0.334, 0.181, 0.188, 0.131, 0.038, 0.077],
      [x + 0.125, 0.024, s * 0.336, 0.319, 0.133, 0.121, -0.188, 0.085],
      [x + 0.332, -0.124, s * 0.369, 0.114, 0.247, 0.106, -0.391, 0.073],
      [x + 0.237, -0.344, s * 0.361, 0.137, 0.112, 0.094, -0.537, 0.065],
    )
    for (let j = -1.5; j <= 1.5; j++) {
      legs.push([
        x + 0.184 + 0.02 * j * j,
        -0.406 + 0.013 * j * j,
        s * 0.36 + j * 0.043,
        0.054,
        0.071,
        0.036,
        -0.332,
        0.017,
      ])
    }
  }
  for (let j = -1.5; j <= 1.5; j++) {
    legs.push(
      [-0.668 + 0.053 * j, -0.616 + 0.016 * j * j, 0.397, 0.048, 0.077, 0.078, 0.092, 0.019],
      [-1.355 + 0.015 * j * j, 0.059, -0.16 + 0.06 * j, 0.082, 0.057, 0.049, 0.002, 0.021],
    )
  }
  fur(
    parent,
    legs,
    (x, y, z) => {
      const c = coat(x, y, z)
      if (y < -0.285) c.multiplyScalar(0.68)
      return c
    },
    0.011,
    0.011,
  )
  const tail = stroke(
    parent,
    new T.MeshStandardMaterial({ vertexColors: true }),
    [
      [0.91, 0.33, 0, 0.075],
      [1.2, -0.89, 0.35, 0.002],
    ],
    64,
    16,
  )
  const geom = tail.shape.geometry,
    uv = geom.attributes.uv,
    shades = []
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getY(i),
      v = uv.getX(i)
    const dark = Math.max(ease(0.833, 0.88, u), ease(-0.2, 0.36, Math.sin(47 * u + noise(v * 6, u * 15) * 2)))
    const color = new T.Color(tan).lerp(new T.Color(0x1e1917), dark)
    shades.push(color.r, color.g, color.b)
  }
  geom.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  const focus = V()
  return {
    focus,
    view,
    aim: 0.202,
    lead: -0.06,
    size: 4.17,
    pitch: 0.132,
    yaw: -0.445,
    update(t) {
      const phase = t % 14
      const alert = ease(2.47, 4.06, phase) * (1 - ease(7.12, 8.98, phase))
      const breath = 0.012 * Math.sin(t * 2.1)
      ribs.scale.y = 1 + breath
      head.position.set(-1.073 + 0.054 * alert, 0.351 + 0.146 * alert + breath * 0.37, 0.076 + 0.064 * alert)
      head.rotation.set(
        -0.108 + 0.095 * alert,
        0.923 + 0.26 * alert + 0.22 * Math.sin(t * 0.92) * alert,
        0.089 - 0.185 * alert,
        'YXZ',
      )
      focus.set(-0.181, -0.024, 0).applyQuaternion(head.quaternion).add(head.position)
      blink(lids, t)
      for (let i = 0; i < 2; i++) {
        const flick = ease(0.85, 1, Math.sin(3.23 * t + i * 1.27))
        ears[i].rotation.z = -0.076 - 0.173 * flick
        lids[i].scale.y *=
          0.67 + 0.33 * alert - 0.602 * ease(8.99, 10.54, phase) * (1 - ease(12.29, 13.83, phase))
      }
      const tip = 0.233 * Math.sin(1.78 * t),
        swing = 0.153 * Math.sin(1.24 * t)
      tail.bend([
        [0.91, 0.357 * ribs.scale.y, 0, 0.112],
        [1.133, 0.297 * ribs.scale.y, 0.132, 0.088],
        [1.265, 0.104, 0.308, 0.072],
        [1.314, -0.169, 0.402, 0.061],
        [1.331 + swing * 0.21, -0.509, 0.403, 0.058],
        [1.308 + swing * 0.53, -0.785, 0.396 + swing * 0.43, 0.056],
        [1.254 + tip * 0.76, -0.962 + 0.157 * tip, 0.411 + swing, 0.051],
        [1.21 + tip, -0.986 + 0.19 * tip, 0.419 + swing, 0.035],
        [1.187 + tip, -0.998 + 0.19 * tip, 0.425 + swing, 0.002],
      ])
    },
  }
}
