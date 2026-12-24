import { generator } from './dromedary-coat'
import { black, white, band, wash } from './stripe-coat'

// Width runs outward from the bridge, then around the zygomatic arch.
export function catMask(g, id) {
  const snow = id === 32,
    lion = id === 30,
    runner = id === 58
  g.fillStyle = snow ? '#c4beb2' : lion ? '#bd884f' : runner ? '#dea558' : '#c58a44'
  g.fillRect(-1, -1, 2, 2)
  wash(g, white, 0.185, -0.193, 0.416, 0.136)
  wash(g, white, 0.111, -0.137, 0.125, 0.077)
  wash(g, snow ? '#faf9f4' : '#ffeaca', 0.295, -0.099, 0.177, 0.137)
  wash(g, lion ? '#80502c' : '#8f5c39', 0.04, -0.043, 0.079, 0.096)
  wash(g, lion ? '#ce9c64' : white, 0.136, 0.112, 0.101, 0.059, -0.08)
  wash(g, lion ? '#d9ad7a' : white, 0.163, 0.006, 0.072, 0.052)
  wash(g, black, 0.14, 0.055, 0.061, 0.038)
  band(g, black, [
    [0.09, 0.043, 0.002],
    [0.138, 0.032, 0.008],
    [0.187, 0.047, 0.012],
    [0.23, 0.08, 0.001],
  ])
  if (lion) {
    wash(g, '#52321d', 0.45, 0.048, 0.208, 0.366)
    wash(g, '#a37040', 0.014, 0.158, 0.092, 0.161)
    band(g, '#68412b', [
      [0.101, -0.033, 0],
      [0.103, 0.043, 0.009],
      [0.135, 0.068, 0.008],
      [0.186, 0.08, 0],
    ])
    return
  }
  const rand = generator(id)
  // Keep spots off the nose leather, eyes and whisker pads.
  for (let j = 0; j < 11; j++)
    for (let k = 0; k < 15; k++) {
      const x = 0.016 + k * 0.043 + (runner ? 0.033 : 0.021) * rand(),
        y = -0.166 + j * 0.046 + (runner ? 0.035 : 0.023) * rand()
      if ((x < 0.208 && y < 0.109) || (x < 0.287 && y < -0.04) || Math.hypot(x - 0.147, y - 0.062) < 0.083)
        continue
      const r = 0.005 + rand() * (runner ? 0.011 : 0.014) + 0.005 * x
      wash(g, black, x, y, r * 1.2, r * 1.53, rand() * 2)
    }
  if (runner)
    band(g, black, [
      [0.122, 0.064, 0.008],
      [0.096, 0.029, 0.013],
      [0.111, -0.036, 0.015],
      [0.143, -0.098, 0.013],
      [0.191, -0.154, 0.003],
    ])
  else {
    band(g, black, [
      [0.071, -0.033, 0],
      [0.092, 0.021, 0.009],
      [0.137, 0.053, 0.011],
      [0.173, 0.06, 0],
    ])
    for (let j = 0; j < 3; j++)
      band(g, black, [
        [0.164 + 0.019 * j, 0.002 - 0.041 * j, 0],
        [0.241 + 0.011 * j, 0.017 - 0.048 * j, 0.01],
        [0.308, 0.06 - 0.056 * j, 0.002],
      ])
  }
}
