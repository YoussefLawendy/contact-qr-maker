import { PX_PER_CM, ROLES, SAFE, isField, role, textItems } from './card.js'
import { baseSize, weightFor } from './sizes.js'
import { qrPlace, showsQr } from './qr.js'

const middle = (a) => [...a].sort((p, q) => p - q)[(a.length - 1) >> 1]

// rows that belong together share one size, weight and left edge; each sits level with its icon
export function layout(side) {
  const texts = side.items.filter(isField)
  for (const it of texts) {
    const h = it.y1 - it.y0
    it.icon = side.items.find((o) =>
      !role(o) && o.kind === 'art' && o.x1 <= it.x0 + 8 && it.x0 - o.x1 < (o.x1 - o.x0) * 1.5 &&
      Math.min(o.y1, it.y1) - Math.max(o.y0, it.y0) > Math.min(h, o.y1 - o.y0) * 0.4)
  }
  const rows = texts.filter((i) => i.icon)
  if (rows.length > 1) {
    const s = middle(rows.map((i) => i.s)), weight = middle(rows.map((i) => i.weight)), x = middle(rows.map((i) => i.x0))
    for (const it of rows) {
      it.s = s
      it.weight = weight
      if (!it.center) it.px = x
    }
  }
  const heads = texts.filter((i) => !i.icon && !i.center)
  for (const a of heads) for (const b of heads) if (Math.abs(a.px - b.px) < 14) b.px = a.px
}

// width left for a text inside the safe margin; also pulls its anchor back inside
function room(side, it) {
  const W = side.base.width
  if (it.center) {
    // unlike legacy, where a centred text dragged into the margin got a negative size
    it.px = Math.max(SAFE + 50, Math.min(it.px, W - SAFE - 50))
    return 2 * Math.min(it.px - SAFE, W - SAFE - it.px)
  }
  it.px = Math.max(SAFE, Math.min(it.px, W - SAFE - 100))
  return W - SAFE - it.px
}

function linesOf(ctx, card, side, it, size) {
  const text = card.values[role(it)]
  ctx.font = `${weightFor(it)} ${size}px ${card.font}`
  if (it.lines < 2) return [text]
  const limit = Math.min(room(side, it), (it.x1 - it.x0) * 1.12), lines = ['']
  for (const word of text.split(' ')) {
    const next = (lines.at(-1) + ' ' + word).trim()
    if (ctx.measureText(next).width > limit && lines.at(-1)) lines.push(word)
    else lines[lines.length - 1] = next
  }
  return lines
}

const widest = (ctx, lines) => Math.max(...lines.map((l) => ctx.measureText(l).width))

// every text gets its default size times the chosen scale; only a text that would cross the margin is made smaller.
// Returns what had to shrink, in words, or ''.
export function fit(ctx, card) {
  const capped = new Set()
  for (const { side, it } of textItems(card)) {
    const want = baseSize(it) * (it.adj || 1) * card.userScale
    const wide = widest(ctx, linesOf(ctx, card, side, it, want)) + (it.bold || 0)
    const m = Math.min(1, room(side, it) / wide, (side.base.height - 2 * SAFE) / (want * 3))
    it.capped = m < 0.995
    it.size = want * m
    if (it.capped) capped.add(`the ${ROLES[role(it)].toLowerCase()} is ${Math.round(it.size)} px, not ${Math.round(want)}`)
  }
  return [...capped].join(' and ')
}

// keep what is on screen when switching between linked and separate sizes
export function setLinked(ctx, card, linked) {
  fit(ctx, card)
  for (const { it } of textItems(card)) it.adj = it.size / (baseSize(it) * card.userScale)
  card.linked = linked
}

// smallest printed text in points
export function smallestPt(ctx, card) {
  fit(ctx, card)
  return Math.min(99, ...textItems(card).map(({ it }) => (it.size * 72) / (PX_PER_CM * 2.54)))
}

function placeLogo(card, side, it) {
  const W = side.base.width, H = side.base.height, bw = it.x1 - it.x0, bh = it.y1 - it.y0
  const iw = card.logo ? card.logo.width : bw, ih = card.logo ? card.logo.height : bh
  const k = Math.min(Math.min(bw / iw, bh / ih) * (card.logoScale || 1), (W - 2 * SAFE) / iw, (H - 2 * SAFE) / ih)
  const w = iw * k, h = ih * k
  it.mx = Math.min(W - SAFE - w / 2, Math.max(SAFE + w / 2, it.mx ?? (it.x0 + it.x1) / 2))
  it.my = Math.min(H - SAFE - h / 2, Math.max(SAFE + h / 2, it.my ?? (it.y0 + it.y1) / 2))
  return { it, r: [it.mx - w / 2, it.my - h / 2, w, h] }
}

function placeText(ctx, card, side, it) {
  const H = side.base.height, size = it.size, lines = linesOf(ctx, card, side, it, size), gap = size * 0.95
  const level = it.icon ? (it.icon.y0 + it.icon.y1) / 2 : (it.y0 + it.y1) / 2
  let y = it.moved ? it.py : level + size * 0.36 - ((lines.length - 1) * gap) / 2
  y = Math.max(SAFE + size * 0.76, Math.min(y, H - SAFE - size * 0.24 - (lines.length - 1) * gap))
  const wide = widest(ctx, lines)
  it.shown = y
  return { it, lines, x: it.px, y, gap, size, r: [it.center ? it.px - wide / 2 : it.px, y - size * 0.8, wide, size + (lines.length - 1) * gap] }
}

// Where everything goes on one side, in drawing order. r is [x, y, width, height]; a text also has its lines, its
// first baseline (x, y) and its line gap. An empty logo slot is placed only when guides are shown, never for export.
export function place(ctx, card, side, guides) {
  fit(ctx, card)
  const boxes = []
  for (const it of side.items) {
    if (role(it) === 'logo') {
      const box = placeLogo(card, side, it)
      if (card.logo || (guides && it.slot)) boxes.push(box)
    } else if (isField(it) && card.values[role(it)]) boxes.push(placeText(ctx, card, side, it))
  }
  if (showsQr(card, side)) {
    const { D, X, Y } = qrPlace(card, side)
    boxes.push({ it: 'qr', r: [X, Y, D, D] })
  }
  return boxes
}
