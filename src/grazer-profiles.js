import { profile, bell, ease } from './dromedary-coat'

// Measurements in model units. End of nose, height above and below the
// lip, width at the nares, bridge rise, cheek width and jaw depth.
const proportions = {
  24: [0.013, -0.224, 0.133, 0.114, 0.177, 0.186],
  33: [-0.024, -0.196, 0.084, 0.054, 0.154, 0.153],
  34: [0.015, -0.249, 0.194, 0.113, 0.282, 0.253],
  39: [-0.021, -0.201, 0.099, 0.061, 0.164, 0.172],
  43: [0.056, -0.241, 0.179, 0.164, 0.256, 0.261],
  44: [0.008, -0.228, 0.137, 0.091, 0.169, 0.214],
  50: [0.032, -0.261, 0.216, 0.137, 0.285, 0.274],
  51: [0.041, -0.272, 0.161, 0.122, 0.219, 0.224],
  52: [0.005, -0.198, 0.089, 0.056, 0.158, 0.154],
  57: [0.042, -0.286, 0.241, 0.171, 0.288, 0.271],
  59: [-0.015, -0.197, 0.103, 0.077, 0.17, 0.174],
  61: [0.004, -0.216, 0.132, 0.102, 0.211, 0.217],
}
export function grazerProfile(s, h, end, f) {
  const [top, base, w, bridge, cheek, depth] = proportions[s]
  const large = s === 57 || s === 51,
    bovine = [34, 43, 50].includes(s)
  const front = -end - 0.07,
    tip = base + (top - base) * 0.53
  const rows = [
    [front, tip + 0.006, tip - 0.006, 0.01, 0.51],
    [front + (s === 57 ? 0.009 : 0.023), top - 0.026, base + 0.04, w * 0.774, 0.513],
    [-end + 0.026, top, base, w, 0.51],
    [-end + 0.113, top + 0.023, base + 0.003, w * (large ? 0.976 : 0.888), 0.544],
    [-end * 0.536, bridge, -depth * 0.918, cheek * 0.659, 0.442],
    [-h * 0.574, h * 0.698, -depth, cheek * 0.927, 0.424],
    [-h * 0.197, h * 0.941, -depth * 1.064, cheek, 0.484],
    [h * 0.471, h * 0.757, -depth * 0.77, cheek * 0.895, 0.479],
    [h * 0.969, 0.012, -0.017, 0.014, 0.51],
  ]
  f.loft(front, h * 0.969, profile(rows))
  for (const sign of [-1, 1]) {
    f.mass(-h * 0.46, 0.077, sign * cheek * 0.718, h * 0.328, 0.042, 0.039, 0.17, 0.034)
    f.mass(-0.021, -depth * 0.45, sign * cheek * 0.583, h * 0.622, depth * 0.536, cheek * 0.429, 0.08, 0.027)
    if (bovine) f.mass(-end + 0.041, -0.074, w * 0.557 * sign, 0.091, 0.091, w * 0.448, 0.02, 0.02)
  }
  if (s === 57) f.mass(-0.504, 0.037, 0, 0.167, 0.119, 0.177, 0.1, 0.047)
  if (s === 43) f.mass(-0.318, 0.081, 0, 0.16, 0.113, 0.14, 0.274, 0.069)
  if (s === 51) f.mass(-end + 0.046, -0.086, 0, 0.111, 0.116, 0.164, 0.208, 0.056)
  // Apply fine nostril relief in head coordinates after the shared isosurface
  // has been extracted, without disturbing the neck or the rest of the body.
  return (x, y, z) => {
    const d = Math.hypot((x + end + 0.022) / (large ? 0.063 : 0.045), (y + 0.076 - (x + end) * 0.43) / 0.024)
    const crease =
      s === 57
        ? 0.014 * bell(x + 0.184 - 0.024 * Math.sin(y * 16), 0.024) * ease(0.044, 0.211, Math.abs(z))
        : 0
    const fold = 0.009 * bell(d - 1, 0.36) - 0.019 * bell(d, 0.68)
    return z + Math.sign(z) * (fold - crease - 0.009 * bell(x + 0.49 * h, 0.041) * bell(y - 0.044, 0.032))
  }
}
