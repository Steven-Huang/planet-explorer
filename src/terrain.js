import * as T from 'three'
import { mesh, add, sun, canvas, clamp, V, rad } from './util'
import elevation from '../assets/elevation.jpg'
export const regions = [
  [
    '高山',
    '喜马拉雅山脉',
    86.8,
    28.7,
    16,
    '从南边低平的平原向北看，山峰突然高高隆起。这里是印度板块和欧亚板块碰撞挤压形成的山系。',
  ],
  [
    '盆地',
    '四川盆地',
    106.2,
    30.5,
    11,
    '中间地势较低，周围山地和高原环绕，像一只大碗。盆地里也有丘陵，西边还有成都平原。',
  ],
  [
    '平原',
    '华北平原',
    116,
    36,
    12,
    '看东部这片平坦的绿色区域。黄河、海河等河流带来泥沙，经过漫长岁月堆积成了平原。',
  ],
  ['高原', '青藏高原', 88, 33, 28, '整片大地都被抬高了。高原上既有起伏的山脉，也有相对平坦的开阔地方。'],
  [
    '山脉',
    '安第斯山脉',
    -70,
    -21,
    18,
    '沿着南美洲西部，群峰连成一条长长的山带。转动模型，可以看见山脉两侧的低地。',
  ],
  [
    '谷地',
    '加州中央谷地',
    -120.5,
    37.3,
    9,
    '沿海山脉和内华达山脉之间夹着一条长而平坦的谷地，河流把山里的泥沙带到这里。',
  ],
]
// NASA Blue Marble GEBCO 08 grid. Each sample spans 1/15 degree.
export async function terrain() {
  const img = new Image()
  img.src = elevation
  await img.decode()
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(39, 1, 0.1, 90)
  scene.add(new T.HemisphereLight(0xf1faff, 0xb7beec, 1.55))
  sun(scene, 2.5, -5, 6, -1)
  let yaw,
    pitch,
    distance, targetDistance,
    model,
    vertical = 0.67
  const ray = new T.Raycaster(),
    cursor = V()
  const marker = mesh(
    scene,
    new T.SphereGeometry(0.078, 22, 16),
    new T.MeshBasicMaterial({ color: 0xff462c }),
  )
  marker.visible = false
  const palette = [0x328d65, 0x80ba50, 0xc8d866, 0xe6c477, 0xb37543, 0x825750, 0xbbb6ad, 0xfffcff].map(
    (c) => new T.Color(c),
  )
  let index = 0
  function build(i) {
    if (model) {
      model.traverse((o) => {
        o.geometry.dispose()
        o.material.dispose()
      })
      scene.remove(model)
    }
    marker.visible = false
    index = i
    const [, , lon, lat, span] = regions[i]
    const width = Math.round(span * 15),
      height = Math.round(width * Math.cos(lat * rad) * 0.73)
    const ctx = canvas(width, height)
    ctx.drawImage(
      img,
      Math.round((180 + lon) * 15 - width / 2),
      Math.round((90 - lat) * 15 - height / 2),
      width,
      height,
      0,
      0,
      width,
      height,
    )
    const pixels = ctx.getImageData(0, 0, width, height).data
    const geo = new T.PlaneGeometry(10, 7.3, width - 1, height - 1).rotateX(-Math.PI / 2)
    const p = geo.attributes.position,
      colors = [],
      c = new T.Color()
    for (let k = 0; k < p.count; k++) {
      let v = pixels[k * 4] / 255
      if (k >= width && k < p.count - width && k % width > 0 && k % width < width - 1) {
        v =
          v * 0.56 +
          (0.11 *
            (pixels[4 * (k + 1)] +
              pixels[4 * (k - 1)] +
              pixels[4 * (k - width)] +
              pixels[4 * (k + width)])) /
            255
      }
      let f = Math.min(6.999, Math.pow(v, 0.61) * 7.32),
        j = Math.floor(f)
      c.copy(palette[j]).lerp(palette[j + 1], f - j)
      colors.push(c.r, c.g, c.b)
      p.setY(k, v * 2.46 * vertical)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    model = mesh(
      scene,
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 1 }),
    )
    const edge = []
    for (let x = 0; x < width; x++) edge.push(x)
    for (let j = 1; j < height; j++) edge.push(j * width + width - 1)
    for (let x = width - 2; x >= 0; x--) edge.push((height - 1) * width + x)
    for (let j = height - 2; j >= 0; j--) edge.push(j * width)
    let wall = [],
      idx = []
    edge.forEach((k, j) => {
      wall.push(p.getX(k), p.getY(k), p.getZ(k), p.getX(k), -0.27, p.getZ(k))
      let a = 2 * j
      if (a) idx.push(a - 2, a - 1, a, a - 1, a + 1, a)
    })
    const cut = new T.BufferGeometry()
    cut.setAttribute('position', new T.Float32BufferAttribute(wall, 3))
    cut.setIndex(idx)
    cut.computeVertexNormals()
    mesh(model, cut, new T.MeshStandardMaterial({ color: 0x876043, side: T.DoubleSide }))
    mesh(model, new T.BoxGeometry(10, 0.08, 7.3), 0x4c352c, 0, -0.31, 0)
  }
  function reset() {
    pitch = 0.68
    yaw = -0.17
    distance = targetDistance=1.16
  }
  reset()
  return {
    scene,
    cam,
    build,
    reset,
    stop() {},
    sample(x, y) {
      ray.setFromCamera({ x: (2 * x) / innerWidth - 1, y: 1 - (2 * y) / innerHeight }, cam)
      const hit = ray.intersectObject(model, false)[0]
      if (!hit) return
      marker.visible = true
      marker.position.copy(hit.point)
      return Math.round((hit.point.y / (2.46 * vertical)) * 64) * 100
    },
    zoom(f) {
      targetDistance = clamp(targetDistance / f, 0.3, 1.6)
    },
    drag(dx, dy) {
      yaw -= dx * 0.008
      pitch = clamp(pitch + dy * 0.007, 0.16, 1.55)
    },
    relief(v) {
      vertical = v
      build(index)
    },
    resize() {
      cam.aspect = innerWidth / innerHeight
      cam.updateProjectionMatrix()
      cam.setViewOffset(
        innerWidth,
        innerHeight,
        0,
        innerHeight * (cam.aspect > 1 ? 0.032 : 0),
        innerWidth,
        innerHeight,
      )
    },
    update(t,dt) {
      distance+=(targetDistance-distance)*-Math.expm1(-dt*13)
      const y = (index === 3 ? 1.34 : 0.59) * vertical
      cam.position.setFromSphericalCoords(
        13.8 * distance * Math.max(1, 1.15 / cam.aspect),
        Math.PI / 2 - pitch,
        yaw,
      )
      cam.position.y += y
      cam.lookAt(V(0, y, 0))
    },
  }
}
