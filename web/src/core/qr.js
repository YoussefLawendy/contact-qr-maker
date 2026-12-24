import qrcode from 'qrcode-generator'
import { PX_PER_CM, SAFE } from './card.js'
import { fade, lightDots, rgb } from './colours.js'

// The settings a new card starts with. extra also puts the address and website in the code; under and wash are white
// until matchColour has read the card.
export const DEFAULT_QR = {
  on: true, extra: false, widthCm: 1.3, shape: 'circle', style: 'faded', dots: 'dots', eyes: 'square',
  fg: '#0d1b2a', bg: '#ffffff', match: true, fill: false, under: '#ffffff', wash: '#ffffff',
}

const esc = (s) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,')

export function vcard(values, extra) {
  // a line break, as in a sheet cell, would start a new vCard field
  const v = (k) => (values[k] ?? '').replace(/\s*[\r\n]+\s*/g, ' ').trim()
  const first = v('name').split(/\s+/), last = first.length > 1 ? first.pop() : ''
  const lines = ['BEGIN:VCARD', 'VERSION:3.0', `N:${esc(last)};${esc(first.join(' '))}`, `FN:${esc(v('name'))}`]
  const add = (k, value) => value && lines.push(k + ':' + value)
  add('ORG', esc(v('company')))
  add('TITLE', esc(v('title')))
  add('TEL', v('phone').replace(/[^\d+]/g, ''))
  add('EMAIL', v('email'))
  if (extra) {
    if (v('address')) lines.push('ADR:;;' + esc(v('address')))
    add('URL', v('web'))
  }
  lines.push('END:VCARD')
  return lines.join('\r\n')
}

const isSquare = (qr) => qr.shape === 'square'

// The code in a unit square: el is [kind, ...[x, y, w, h, radius]], kind 1 is the code and 2 the decoration; m is the
// size of one dot. Returns null without a name and throws when the details do not fit in one code.
export function makeQR(values, qr) {
  if (!values.name) return null
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']
  const q = qrcode(0, 'L')
  q.addData(vcard(values, qr.extra), 'Byte')
  q.make()
  const n = q.getModuleCount(), m = (isSquare(qr) ? (lightDots(qr) ? 0.74 : 0.92) : 0.68) / n, o = (1 - n * m) / 2, el = []
  const radius = { dots: 0.5, rounded: 0.3, square: 0 }[qr.dots] * m, size = qr.dots === 'dots' ? m : m * 1.02
  const dot = (a, b, kind) => el.push([kind, [a - size / 2, b - size / 2, size, size, radius]])
  const finders = [[0, 0], [0, n - 7], [n - 7, 0]]
  const near = (i, j) => finders.some(([a, b]) => i >= a - 1 && i < a + 8 && j >= b - 1 && j < b + 8)
  // fixed seed: the decoration must be the same on screen and in print
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = -15; i < n + 15; i++)
    for (let j = -15; j < n + 15; j++) {
      if (near(i, j)) continue
      const a = o + (j + 0.5) * m, b = o + (i + 0.5) * m
      if (i >= 0 && i < n && j >= 0 && j < n) {
        if (q.isDark(i, j)) dot(a, b, 1)
      } else if (!isSquare(qr) && Math.hypot(a - 0.5, b - 0.5) < 0.5 - 1.3 * m && random() < 0.47) dot(a, b, 2)
    }
  const eye = { square: [0, 0, 0], rounded: [2, 1.4, 0.9], circle: [3.5, 2.5, 1.5] }[qr.eyes]
  for (const [i, j] of finders) {
    const a = o + j * m, b = o + i * m
    el.push([1, [a, b, 7 * m, 7 * m, eye[0] * m], [a + m, b + m, 5 * m, 5 * m, eye[1] * m], [a + 2 * m, b + 2 * m, 3 * m, 3 * m, eye[2] * m]])
  }
  return { el, m }
}

export const qrSide = (card) => card.sides.find((s) => s.hasQr) || card.sides.find((s) => s.key === 'front')
const oldQrKept = (card) => card.sides.some((s) => s.items.some((i) => i.role === 'qr' && i.keep))
export const showsQr = (card, side) => Boolean(card.code && card.qr.on && side === qrSide(card) && !oldQrKept(card))

// the code's square, pulled inside the safe margin
export function qrPlace(card, side) {
  const W = side.base.width, H = side.base.height, D = Math.min((card.qr.widthCm || 1.3) * PX_PER_CM, H - 2 * SAFE)
  side.qr.x = Math.min(W - SAFE - D / 2, Math.max(SAFE + D / 2, side.qr.x))
  side.qr.y = Math.min(H - SAFE - D / 2, Math.max(SAFE + D / 2, side.qr.y))
  return { D, X: side.qr.x - D / 2, Y: side.qr.y - D / 2 }
}

// one outline for screen and print: p has M, L, C and Z
export function outline(p, x, y, w, h, r) {
  const c = r * 0.4477
  p.M(x + r, y)
  p.L(x + w - r, y)
  if (r) p.C(x + w - c, y, x + w, y + c, x + w, y + r)
  p.L(x + w, y + h - r)
  if (r) p.C(x + w, y + h - c, x + w - c, y + h, x + w - r, y + h)
  p.L(x + r, y + h)
  if (r) p.C(x + c, y + h, x, y + h - c, x, y + h - r)
  p.L(x, y + r)
  if (r) p.C(x, y + c, x + c, y, x + r, y)
  p.Z()
}

export function paintQR(ctx, code, qr, X, Y, D) {
  const p = {
    M: (a, b) => ctx.moveTo(X + a * D, Y + b * D),
    L: (a, b) => ctx.lineTo(X + a * D, Y + b * D),
    C: (a, b, c, d, e, f) => ctx.bezierCurveTo(X + a * D, Y + b * D, X + c * D, Y + d * D, X + e * D, Y + f * D),
    Z: () => ctx.closePath(),
  }
  for (const [kind, ...rects] of code.el) {
    const deco = kind === 2 && qr.style === 'faded', half = deco && lightDots(qr)
    ctx.globalAlpha = half ? 0.5 : 1
    ctx.fillStyle = deco && !half ? fade(qr) : qr.fg
    ctx.beginPath()
    for (const r of rects) outline(p, ...r)
    ctx.fill('evenodd')
  }
  ctx.globalAlpha = 1
}

function fillBack(ctx, qr, cx, cy, D) {
  ctx.fillStyle = qr.bg
  ctx.beginPath()
  if (isSquare(qr)) ctx.roundRect(cx - D * 0.52, cy - D * 0.52, D * 1.04, D * 1.04, D * 0.08)
  else ctx.arc(cx, cy, D * 0.54, 0, 7)
  ctx.fill()
}

// The ground under the code. Without a solid fill, lightens only the card pixels that are too dark for the dots,
// fading out past the code.
export function dissolve(ctx, qr, panel, cx, cy, D) {
  if (qr.fill) return fillBack(ctx, qr, cx, cy, D)
  if (lightDots(qr) || panel) return
  const R = D * 0.74, X = Math.floor(cx - R), Y = Math.floor(cy - R), S = Math.ceil(2 * R)
  const image = ctx.getImageData(X, Y, S, S), d = image.data, c = rgb(qr.match ? qr.bg : qr.wash)
  const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b, top = luma(...c), want = Math.min(182, top)
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const dx = X + i - cx, dy = Y + j - cy
      const r = (isSquare(qr) ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy)) / D
      if (r >= 0.74) continue
      const k = (j * S + i) * 4, v = luma(d[k], d[k + 1], d[k + 2])
      if (!d[k + 3] || v >= want) continue
      const u = Math.min(1, Math.max(0, (0.74 - r) / 0.24)), t = ((want - v) / (top - v)) * u * u * (3 - 2 * u)
      for (let n = 0; n < 3; n++) d[k + n] += (c[n] - d[k + n]) * t
    }
  ctx.putImageData(image, X, Y)
}
