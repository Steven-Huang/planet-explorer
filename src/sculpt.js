import * as T from 'three'

// Smooth union of locally sampled ellipsoids. Surface nets share vertices
// between neighboring cells, so the shoulders, torso and limbs have one skin.
export function sculpt(min, max, step) {
  const [nx, ny, nz] = max.map((x, i) => Math.ceil((x - min[i]) / step) + 2)
  const stride = [1, nx, nx * ny],
    volume = nx * ny * nz
  const field = new Float32Array(volume).fill(1)
  const corners = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1]
  function mass(x, y, z, a, b, c, angle = 0, smooth = 0.04) {
    const co = Math.cos(angle),
      si = Math.sin(angle),
      m = Math.min(a, b, c)
    const radius = [Math.hypot(a * co, b * si), Math.hypot(a * si, b * co), c]
    const center = [x, y, z].map((p, i) => (p - min[i]) / step)
    const padding = 1 + Math.min(0.45, smooth / m)
    const lo = center.map((p, i) => Math.max(0, Math.floor(p - (padding * radius[i]) / step) - 1))
    const hi = center.map((p, i) =>
      Math.min([nx, ny, nz][i], Math.ceil(p + (padding * radius[i]) / step) + 2),
    )
    for (let k = lo[2]; k < hi[2]; k++) {
      const dz = ((k - center[2]) * step) / c
      for (let j = lo[1]; j < hi[1]; j++) {
        const dy = (j - center[1]) * step
        let n = lo[0] + nx * (j + ny * k)
        for (let i = lo[0]; i < hi[0]; i++, n++) {
          const dx = (i - center[0]) * step,
            u = (dx * co + dy * si) / a,
            v = (dy * co - dx * si) / b
          const d = (Math.sqrt(u * u + v * v + dz * dz) - 1) * m
          const h = Math.max(0, smooth - Math.abs(d - field[n]))
          field[n] = Math.min(field[n], d) - (h * h) / (4 * smooth)
        }
      }
    }
  }
  // A varying elliptical cross section along X for a continuous back, belly
  // and neck. Add local muscle and joint volumes with mass() afterwards.
  let hasLoft = false
  function loft(start, end, section) {
    hasLoft = true
    for (let i = 0; i < nx; i++) {
      const x = min[0] + step * i
      if (x < start || x > end) continue
      const [, top, base, width, fullest] = section(x)
      const h = top - base
      for (let j = 0; j < ny; j++) {
        const t = (min[1] + step * j - base) / h
        if (t < -0.45 || t > 1.45) continue
        const v = (t - fullest) / (t < fullest ? fullest : 1 - fullest)
        const span = width * (1 - 0.22 * Math.max(0, v))
        for (let k = 0; k < nz; k++) {
          const w = (min[2] + step * k) / span
          const n = i + nx * (j + ny * k)
          field[n] = Math.min(field[n], (Math.sqrt(w * w + v * v) - 1) * Math.min(span, h * 0.46))
        }
      }
    }
  }
  function surface() {
    const ids = new Int32Array(volume),
      p = [],
      idx = []
    for (let k = 0; k < nz - 1; k++)
      for (let j = 0; j < ny - 1; j++)
        for (let i = 0; i < nx - 1; i++) {
          const n = i + nx * (j + ny * k),
            inside = field[n] < 0
          // Loft caps can change sign over one cell even far from zero.
          // Skipping such a cell would connect adjacent faces to vertex 0.
          if (
            Math.abs(field[n]) > step * 2.1 &&
            (!hasLoft || corners.every((d) => field[n + d] < 0 === inside))
          )
            continue
          let x = 0,
            y = 0,
            z = 0,
            count = 0
          for (let corner = 0; corner < 7; corner++) {
            const d0 = field[n + corners[corner]]
            for (let axis = 0; axis < 3; axis++) {
              const bit = 1 << axis
              if (corner & bit) continue
              const d1 = field[n + corners[corner | bit]]
              if (d0 < 0 === d1 < 0) continue
              const u = d0 / (d0 - d1)
              x += (corner & 1) + (axis === 0 ? u : 0)
              y += ((corner >> 1) & 1) + (axis === 1 ? u : 0)
              z += (corner >> 2) + (axis === 2 ? u : 0)
              count++
            }
          }
          if (!count) continue
          const a = (ids[n] = p.length / 3)
          p.push(
            min[0] + step * (i + x / count),
            min[1] + step * (j + y / count),
            min[2] + step * (k + z / count),
          )
          for (let axis = 0; axis < 3; axis++) {
            if (inside === field[n + stride[axis]] < 0) continue
            const s = stride[(axis + 1) % 3],
              t = stride[(axis + 2) % 3]
            const b = ids[n - s],
              c = ids[n - s - t],
              d = ids[n - t]
            if (inside) idx.push(a, b, c, a, c, d)
            else idx.push(a, d, c, a, c, b)
          }
        }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    return geo
  }
  return { mass, loft, surface }
}
