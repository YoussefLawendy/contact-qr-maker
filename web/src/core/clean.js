import { role } from './card.js'
import { canvas, pen, pixels } from './detect.js'

const copy = (from) => {
  const c = canvas(from.width, from.height)
  pen(c).drawImage(from, 0, 0)
  return c
}
const margin = (it) => (it.role === 'logo' || it.role === 'qr' ? 16 : 14)
const removed = (it) => role(it) && !it.slot

// 1 where content is removed
function findHoles(items, W, H) {
  const hole = new Uint8Array(W * H)
  for (const it of items.filter(removed)) {
    const p = margin(it)
    for (let y = Math.max(0, it.y0 - p); y < Math.min(H, it.y1 + p); y++) {
      let left = it.x0 - p, right = it.x1 + p
      if (it.round) {
        const v = (y - (it.y0 + it.y1) / 2) / ((it.y1 - it.y0) / 2 + p)
        if (Math.abs(v) >= 1) continue
        const middle = (it.x0 + it.x1) / 2, half = ((it.x1 - it.x0) / 2 + p) * Math.sqrt(1 - v * v)
        left = Math.round(middle - half)
        right = Math.round(middle + half)
      }
      hole.fill(1, y * W + Math.max(0, left), y * W + Math.min(W, right))
    }
  }
  return hole
}

// Colours for the skipped pixels, spread from the rest: the card is halved until every hole is gone, then each hole
// takes the smooth colours of the smaller copy.
function spread(d, skip, W, H) {
  const levels = [{ w: W, h: H, v: new Float32Array(W * H * 3), known: new Float32Array(W * H) }]
  for (let i = 0; i < W * H; i++)
    if (!skip[i]) {
      levels[0].known[i] = 1
      for (let j = 0; j < 3; j++) levels[0].v[i * 3 + j] = d[i * 4 + j]
    }
  while (levels.at(-1).w > 2 && levels.at(-1).h > 2) {
    const f = levels.at(-1), w = Math.ceil(f.w / 2), h = Math.ceil(f.h / 2), n = new Float32Array(w * h)
    const g = { w, h, v: new Float32Array(w * h * 3), known: new Float32Array(w * h) }
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const p = y * f.w + x
        if (!f.known[p]) continue
        const q = (y >> 1) * w + (x >> 1)
        n[q]++
        for (let j = 0; j < 3; j++) g.v[q * 3 + j] += f.v[p * 3 + j]
      }
    for (let q = 0; q < w * h; q++)
      if (n[q]) {
        g.known[q] = 1
        for (let j = 0; j < 3; j++) g.v[q * 3 + j] /= n[q]
      }
    levels.push(g)
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const f = levels[l], g = levels[l + 1]
    for (let y = 0; y < f.h; y++)
      for (let x = 0; x < f.w; x++) {
        const p = y * f.w + x
        if (f.known[p]) continue
        const gx = Math.max(0, Math.min(g.w - 1, (x - 0.5) / 2)), gy = Math.max(0, Math.min(g.h - 1, (y - 0.5) / 2))
        const x0 = gx | 0, y0 = gy | 0, x1 = Math.min(g.w - 1, x0 + 1), y1 = Math.min(g.h - 1, y0 + 1), fx = gx - x0, fy = gy - y0
        const at = (X, Y, j) => g.v[(Y * g.w + X) * 3 + j]
        for (let j = 0; j < 3; j++)
          f.v[p * 3 + j] = (at(x0, y0, j) * (1 - fx) + at(x1, y0, j) * fx) * (1 - fy) + (at(x0, y1, j) * (1 - fx) + at(x1, y1, j) * fx) * fy
      }
  }
  return levels[0].v
}

// how much neighbouring pixels differ around the holes, so that a filled hole gets the same grain
function findGrain(d, hole, W, H) {
  const light = (i) => d[i * 4] * 0.3 + d[i * 4 + 1] * 0.6 + d[i * 4 + 2] * 0.1, off = []
  for (let i = W + 1; i < W * H - W - 1; i += 7) {
    if (hole[i] || !(hole[i - W * 24] || hole[i + W * 24] || hole[i - 24] || hole[i + 24])) continue
    off.push(Math.abs(light(i) - (light(i - 2) + light(i + 2) + light(i - W * 2) + light(i + W * 2)) / 4))
  }
  off.sort((a, b) => a - b)
  return (off[off.length >> 1] || 0) * 1.35
}

// on a flat background (a panel, a plain card) the hole takes exactly that colour, with no blur
function fillFlat(d, it, hole, skip, W, H) {
  const p = margin(it), x0 = Math.max(0, it.x0 - p), y0 = Math.max(0, it.y0 - p), x1 = Math.min(W, it.x1 + p), y1 = Math.min(H, it.y1 + p), ring = []
  const take = (x, y) => {
    if (x >= 0 && y >= 0 && x < W && y < H && !skip[y * W + x]) ring.push((y * W + x) * 4)
  }
  for (let k = 1; k <= 6; k += 2) {
    for (let x = x0; x < x1; x += 3) {
      take(x, y0 - k)
      take(x, y1 - 1 + k)
    }
    for (let y = y0; y < y1; y += 3) {
      take(x0 - k, y)
      take(x1 - 1 + k, y)
    }
  }
  if (ring.length < 40) return
  const m = [0, 1, 2].map((j) => ring.map((i) => d[i + j]).sort((a, b) => a - b)[ring.length >> 1])
  const flat = ring.filter((i) => Math.abs(d[i] - m[0]) + Math.abs(d[i + 1] - m[1]) + Math.abs(d[i + 2] - m[2]) <= 10)
  if (flat.length < ring.length * 0.93) return
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (hole[y * W + x]) for (let j = 0; j < 3; j++) d[(y * W + x) * 4 + j] = m[j]
}

// side.clean: the template with all content removed. A blank copy is used as it is, with the kept objects put back.
export function clean(side) {
  if (side.blank) {
    const c = copy(side.blank)
    for (const it of side.items) {
      if (role(it) || it.slot || it.same) continue
      const w = it.x1 - it.x0, h = it.y1 - it.y0
      pen(c).drawImage(side.base, it.x0, it.y0, w, h, it.x0, it.y0, w, h)
    }
    side.clean = c
    return
  }
  const c = copy(side.base), ctx = pen(c), W = c.width, H = c.height, image = ctx.getImageData(0, 0, W, H), d = image.data
  const hole = findHoles(side.items, W, H), skip = hole.slice()
  // small kept objects, such as icons, must not colour the holes beside them
  for (const it of side.items) {
    if (role(it) || Math.max(it.x1 - it.x0, it.y1 - it.y0) > 200) continue
    for (let y = Math.max(0, it.y0 - 4); y < Math.min(H, it.y1 + 4); y++) skip.fill(1, y * W + Math.max(0, it.x0 - 4), y * W + Math.min(W, it.x1 + 4))
  }
  const v = spread(d, skip, W, H), holes = []
  for (let i = 0; i < W * H; i++) {
    const x = i % W, y = (i / W) | 0
    if (hole[i] && x && y && x < W - 1 && y < H - 1) holes.push(i)
  }
  for (let t = 0; t < 40; t++)
    for (const i of holes) for (let j = 0; j < 3; j++) v[i * 3 + j] = (v[(i - 1) * 3 + j] + v[(i + 1) * 3 + j] + v[(i - W) * 3 + j] + v[(i + W) * 3 + j]) / 4
  const grain = findGrain(d, hole, W, H), noise = new Map()
  let seed = 7
  for (const i of holes) {
    const key = (((i / W) | 0) >> 1) * W + ((i % W) >> 1)
    if (!noise.has(key)) noise.set(key, ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * grain * 2.4)
    for (let j = 0; j < 3; j++) d[i * 4 + j] = v[i * 3 + j] + noise.get(key)
  }
  for (const it of side.items) if (removed(it) && !it.round) fillFlat(d, it, hole, skip, W, H)
  ctx.putImageData(image, 0, 0)
  side.clean = c
}

// side of the largest one-colour square around a point: the space a template leaves for its code
export function panel(c, cx, cy) {
  const W = c.width, H = c.height, d = pixels(c), at = (x, y) => (Math.round(y) * W + Math.round(x)) * 4, m = at(cx, cy)
  let h = 20
  for (; cx - h > 1 && cy - h > 1 && cx + h < W - 1 && cy + h < H - 1; h += 4) {
    let off = 0, n = 0
    for (let t = -h; t <= h; t += 4)
      for (const [x, y] of [[cx + t, cy - h], [cx + t, cy + h], [cx - h, cy + t], [cx + h, cy + t]]) {
        const i = at(x, y)
        n++
        if (Math.abs(d[i] - d[m]) + Math.abs(d[i + 1] - d[m + 1]) + Math.abs(d[i + 2] - d[m + 2]) > 30) off++
      }
    if (off > n * 0.01) break
  }
  return 2 * (h - 4)
}
