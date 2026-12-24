import { isField } from './card.js'
import { clean, panel } from './clean.js'
import { changed, cover, detect, difference, grow } from './detect.js'
import { layout } from './layout.js'
import { matchLines } from './lines.js'
import { finish } from './measure.js'

// company text and pieces beside a logo are part of it
export function joinLogo(side) {
  for (const logo of side.items.filter((i) => i.role === 'logo')) {
    // an earlier logo already took this one (legacy went on, and lost both)
    if (!side.items.includes(logo)) continue
    for (;;) {
      const reach = (logo.y1 - logo.y0) * 0.8
      const t = side.items.find((t) =>
        t !== logo && (t.role === 'company' || t.role === 'logo') &&
        Math.max(t.x0 - logo.x1, logo.x0 - t.x1) <= reach && Math.max(t.y0 - logo.y1, logo.y0 - t.y1) <= reach)
      if (!t) break
      grow(logo, t)
      logo.lh = logo.y1 - logo.y0
      side.items.splice(side.items.indexOf(t), 1)
    }
  }
}

export function addSlot(side) {
  const W = side.base.width, H = side.base.height, w = W * 0.4, h = H * 0.24
  side.items.push({
    x0: Math.round((W - w) / 2), y0: Math.round((H - h) / 2), x1: Math.round((W + w) / 2), y1: Math.round((H + h) / 2), lh: h, lines: 1,
    kind: 'art', text: '', role: 'logo', slot: true, keep: false, s: 0, px: 0, py: 0, weight: 400, color: '#000000',
  })
}

// Reads one side of the template: finds its objects, gives each a role and removes the content.
// read(canvas) returns the lines of the model service. note says in words what did not work, or is ''.
export async function analyse({ key, img, blank, W, H, font, read }) {
  const side = { key, img, base: cover(img, W, H), items: [] }
  let note = ''
  if (blank) {
    const copy = cover(blank, W, H), { mask, share } = difference(side.base, copy)
    if (share > 0.35) note = ` The ${key} copy without content does not line up with the other one, so it was not used.`
    else Object.assign(side, { blank: copy, mask })
  }
  const found = detect(side)
  let lines = null
  try {
    lines = await read(side.base)
  } catch (e) {
    console.error(e)
    note += ' The text could not be read, so only shapes were found. Try again in a moment.'
  }
  side.items = lines ? matchLines(side, found, lines) : found
  if (side.mask)
    for (const i of side.items)
      if (i.same || changed(side.mask, i) < 0.03) {
        i.role = ''
        i.same = true
      }
  // sample texts to show in the empty fields, kept before the company joins its logo
  side.samples = Object.fromEntries(side.items.filter((i) => i.text && isField(i)).map((i) => [i.role, i.text]))
  joinLogo(side)
  for (const i of side.items) {
    i.keep = !i.role
    finish(side, i, font)
  }
  if (key === 'back' && !side.items.some((i) => i.role)) addSlot(side)
  layout(side)
  const q = side.items.find((i) => i.role === 'qr')
  side.qr = q ? { x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2 } : { x: W * 0.2, y: H * 0.5 }
  side.hasQr = Boolean(q)
  clean(side)
  if (q) {
    const S = panel(side.clean, side.qr.x, side.qr.y)
    side.panel = S >= 240 && S < 2.2 * Math.max(q.x1 - q.x0, q.y1 - q.y0)
  }
  return { side, note }
}
