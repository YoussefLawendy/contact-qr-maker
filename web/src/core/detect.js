export function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}
export const pen = (c) => c.getContext('2d', { willReadFrequently: true })
export const pixels = (c) => pen(c).getImageData(0, 0, c.width, c.height).data

// the card image at card size, cropped the same way for both copies
export function cover(img, W, H) {
  const c = canvas(W, H), ctx = pen(c), f = Math.max(W / img.width, H / img.height)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, W, H)
  ctx.drawImage(img, (W - img.width * f) / 2, (H - img.height * f) / 2, img.width * f, img.height * f)
  return c
}

// With a blank copy, content is whatever differs from it: drawn black on white for the finder. share: from 0 to 1.
export function difference(base, blank) {
  const W = base.width, H = base.height, a = pixels(base), b = pixels(blank), raw = new Uint8Array(W * H)
  const mask = canvas(W, H), ctx = pen(mask), image = ctx.createImageData(W, H), out = image.data
  let n = 0
  for (let i = 0, k = 0; i < W * H; i++, k += 4)
    raw[i] = Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]) > 60 ? 1 : 0
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x
      let on = 0
      if (raw[i] && x && y && x < W - 1 && y < H - 1)
        // a lone pixel is noise
        on = raw[i - 1] + raw[i + 1] + raw[i - W] + raw[i + W] + raw[i - W - 1] + raw[i - W + 1] + raw[i + W - 1] + raw[i + W + 1] >= 3 ? 1 : 0
      n += on
      out[i * 4] = out[i * 4 + 1] = out[i * 4 + 2] = on ? 0 : 255
      out[i * 4 + 3] = 255
    }
  ctx.putImageData(image, 0, 0)
  return { mask, share: n / (W * H) }
}

// part of a box that is content, from 0 to 1
export function changed(mask, r) {
  const w = Math.max(1, r.x1 - r.x0), h = Math.max(1, r.y1 - r.y0), d = pen(mask).getImageData(r.x0, r.y0, w, h).data
  let n = 0
  for (let i = 0; i < d.length; i += 4) n += d[i] === 0
  return n / (w * h)
}

const width = (b) => b.x1 - b.x0
const height = (b) => b.y1 - b.y0
export const holds = (box, { x0, y0, x1, y1 }) => {
  const x = (x0 + x1) / 2, y = (y0 + y1) / 2
  return x > box.x0 && x < box.x1 && y > box.y0 && y < box.y1
}
export function grow(a, b) {
  a.x0 = Math.min(a.x0, b.x0)
  a.y0 = Math.min(a.y0, b.y0)
  a.x1 = Math.max(a.x1, b.x1)
  a.y1 = Math.max(a.y1, b.y1)
}
// joins pairs of boxes until none is left to join
function joinAll(boxes, together, join = grow) {
  for (let again = true; again; ) {
    again = false
    for (let i = 0; i < boxes.length; i++)
      for (let j = boxes.length - 1; j > i; j--)
        if (together(boxes[i], boxes[j])) {
          join(boxes[i], boxes[j])
          boxes.splice(j, 1)
          again = true
        }
  }
}

function findEdges(d, W, H) {
  const edge = new Uint8Array(W * H)
  const diff = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2])
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = (y * W + x) * 4
      if (diff(i - 4, i + 4) > 90 || diff(i - W * 4, i + W * 4) > 90) edge[y * W + x] = 1
    }
  return edge
}

// touching edges are one mark, such as a letter
function findMarks(edge, W, H) {
  const seen = new Uint8Array(W * H), stack = new Int32Array(W * H), marks = []
  for (let p = 0; p < W * H; p++) {
    if (!edge[p] || seen[p]) continue
    let n = 0, x0 = W, y0 = H, x1 = 0, y1 = 0
    stack[n++] = p
    seen[p] = 1
    while (n) {
      const q = stack[--n], x = q % W, y = (q / W) | 0
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const r = q + j * W + i
          if (edge[r] && !seen[r]) {
            seen[r] = 1
            stack[n++] = r
          }
        }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1
    if (h >= 8 && h <= H * 0.7 && w <= W * 0.7 && w >= 2) marks.push({ x0, y0, x1: x1 + 1, y1: y1 + 1 })
  }
  return marks
}

// QR codes: square areas of a coarse grid that are full of edges
function findCodes(edge, marks, W, H) {
  const G = 24, gw = Math.ceil(W / G), gh = Math.ceil(H / G), busy = new Uint16Array(gw * gh), done = new Uint8Array(gw * gh), codes = []
  for (let p = 0; p < W * H; p++) if (edge[p]) busy[((((p / W) | 0) / G) | 0) * gw + (((p % W) / G) | 0)]++
  const on = (c) => busy[c] > G * G * 0.16
  for (let c = 0; c < gw * gh; c++) {
    if (!on(c) || done[c]) continue
    const todo = [c]
    done[c] = 1
    let n = 0, x0 = gw, y0 = gh, x1 = 0, y1 = 0
    while (todo.length) {
      const q = todo.pop(), x = q % gw, y = (q / gw) | 0
      n++
      x0 = Math.min(x0, x)
      x1 = Math.max(x1, x)
      y0 = Math.min(y0, y)
      y1 = Math.max(y1, y)
      for (let j = -1; j < 2; j++)
        for (let i = -1; i < 2; i++) {
          const X = x + i, Y = y + j, r = Y * gw + X
          if (X >= 0 && Y >= 0 && X < gw && Y < gh && on(r) && !done[r]) {
            done[r] = 1
            todo.push(r)
          }
        }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1
    if (w * G < 190 || h * G < 190 || w / h <= 0.75 || w / h >= 1.33 || n / (w * h) <= 0.6) continue
    const b = { x0: x0 * G, y0: y0 * G, x1: Math.min(W, (x1 + 1) * G), y1: Math.min(H, (y1 + 1) * G) }
    // include the finder squares and dots on the rim
    for (const m of marks) {
      const cx = (m.x0 + m.x1) / 2, cy = (m.y0 + m.y1) / 2
      if (width(m) < w * G * 0.5 && cx > b.x0 - G && cx < b.x1 + G && cy > b.y0 - G && cy < b.y1 + G) grow(b, m)
    }
    if (width(b) < 150 || height(b) < 150) continue
    const t = Math.round(width(b) * 0.08)
    b.round = [[b.x0, b.y0], [b.x1 - t, b.y0], [b.x0, b.y1 - t], [b.x1 - t, b.y1 - t]].every(([X, Y]) => {
      let e = 0
      for (let y = Y; y < Y + t; y++) for (let x = X; x < X + t; x++) e += edge[y * W + x] || 0
      return e < t * t * 0.02
    })
    if (!b.round) trimFrame(b, edge, W)
    codes.push(b)
  }
  return codes
}

// columns and rows of a code cross many modules, the frame around it only one or two edges
function trimFrame(b, edge, W) {
  const runs = (from, to, at) => {
    let n = 0, was = 0
    for (let v = from; v < to; v++) {
      const e = at(v)
      if (e && !was) n++
      was = e
    }
    return n
  }
  const column = (x) => runs(b.y0, b.y1, (y) => edge[y * W + x]) >= 6, row = (y) => runs(b.x0, b.x1, (x) => edge[y * W + x]) >= 6
  for (let pass = 0; pass < 2; pass++) {
    let { x0, x1, y0, y1 } = b
    while (x0 < x1 && !column(x0)) x0++
    while (x1 > x0 && !column(x1 - 1)) x1--
    Object.assign(b, { x0, x1 })
    while (y0 < y1 && !row(y0)) y0++
    while (y1 > y0 && !row(y1 - 1)) y1--
    Object.assign(b, { y0, y1 })
  }
}

// marks beside each other are one line
function findLines(marks, W, H) {
  const square = (l) => height(l) >= 60 && width(l) / height(l) > 0.85 && width(l) / height(l) < 1.18
  // a square mark standing apart from what follows is an icon; touching it, it is a letter
  const apart = (a, b) => (square(a) || square(b)) && Math.max(b.x0 - a.x1, a.x0 - b.x1) > Math.min(height(a), height(b)) * 0.35
  const overlap = (a, b) => Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)
  const lines = []
  for (const c of marks.filter((c) => height(c) <= H * 0.14 && width(c) <= W * 0.3).sort((a, b) => a.x0 - b.x0)) {
    const h = height(c)
    const line = lines.find((l) => {
      const lh = height(l), small = Math.min(h, lh)
      return !apart(l, c) && overlap(c, l) > small * 0.5 && c.x0 - l.x1 < small * 0.9 + 6 && h < lh * 1.8 && lh < h * 2.2
    })
    if (line) {
      grow(line, c)
      line.parts.push(c)
    } else lines.push({ ...c, parts: [c] })
  }
  joinAll(
    lines,
    (a, b) => {
      const small = Math.min(height(a), height(b)), big = Math.max(height(a), height(b))
      return !apart(a, b) && overlap(a, b) > small * 0.6 && big < small * 1.45 && Math.max(b.x0 - a.x1, a.x0 - b.x1) < big * 1.3
    },
    (a, b) => {
      grow(a, b)
      a.parts.push(...b.parts)
    },
  )
  return lines.filter((l) => l.parts.length >= 3 && height(l) >= 16 && width(l) > height(l) * 2)
}

// text lines, drawings and QR codes, found by their sharp edges
export function findObjects(c) {
  const W = c.width, H = c.height, edge = findEdges(pixels(c), W, H), all = findMarks(edge, W, H), codes = findCodes(edge, all, W, H)
  const marks = all.filter((m) => !codes.some((q) => holds(q, m)))
  const inside = (a, b) => a !== b && a.x0 >= b.x0 && a.x1 <= b.x1 && a.y0 >= b.y0 && a.y1 <= b.y1
  const icon = (o) =>
    height(o) > 60 && width(o) / height(o) > 0.85 && width(o) / height(o) < 1.18 && marks.filter((m) => inside(m, o)).length >= 2
  const outer = marks.filter((m) => !marks.some((o) => inside(m, o))), text = findLines(outer.filter((m) => !icon(m)), W, H)
  // whatever is not part of a text line is a drawing; touching pieces are one drawing
  const near = (a, b, gap) => b.x0 < a.x1 + gap && a.x0 < b.x1 + gap && b.y0 < a.y1 + gap && a.y0 < b.y1 + gap
  const art = outer.filter((m) => !text.some((l) => l.parts.includes(m))).map((m) => ({ ...m }))
  joinAll(art, (a, b) => near(a, b, 14))
  const shown = art.filter(
    (a) => Math.max(width(a), height(a)) >= 44 && a.x0 > 6 && a.y0 > 6 && a.x1 < W - 6 && a.y1 < H - 6 && !text.some((t) => near(a, t, 0)))
  const make = ({ x0, y0, x1, y1 }, kind) => ({ x0, y0, x1, y1, lh: y1 - y0, kind, text: '', role: '' })
  return [...codes.map((b) => ({ ...make(b, 'art'), role: 'qr', round: b.round })), ...text.map((b) => make(b, 'text')), ...shown.map((b) => make(b, 'art'))]
    .sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
    .slice(0, 40)
}

// the finder; with a blank copy it looks at what differs, plus the icons both copies share (rows line up with them)
export function detect(side) {
  if (!side.mask) return findObjects(side.base)
  const onCard = findObjects(side.base)
  const icons = onCard.filter((r) => r.kind === 'art' && !r.role && width(r) <= 200 && height(r) <= 200 && changed(side.mask, r) < 0.03)
  // a code is easiest to recognise on the card itself
  const codes = onCard.filter((r) => r.role === 'qr' && changed(side.mask, r) > 0.15), free = (r) => !codes.some((q) => holds(q, r))
  for (const r of icons) r.same = true
  return [...codes, ...findObjects(side.mask).filter(free), ...icons.filter(free)].sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
}
