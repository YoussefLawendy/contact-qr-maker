import { hex } from './colours.js'
import { layout } from './layout.js'

const heightAt100 = (m) => (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 100

// Colour and weight of a detected text. Colour: the pixels in the box that differ most from the background around it.
function readStyle(ctx, it, font) {
  const w = Math.max(1, it.x1 - it.x0), h = Math.max(1, it.y1 - it.y0)
  const d = ctx.getImageData(it.x0, it.y0, w, h).data, edge = ctx.getImageData(it.x0, Math.max(0, it.y0 - 6), w, 1).data
  let bg = [0, 0, 0]
  for (let i = 0; i < edge.length; i += 4) for (let c = 0; c < 3; c++) bg[c] += edge[i + c]
  bg = bg.map((v) => v / w)
  const px = []
  for (let i = 0; i < d.length; i += 4) px.push([Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]), i])
  px.sort((a, b) => b[0] - a[0])
  const top = px.slice(0, Math.max(1, (px.length * 0.08) | 0)), sum = [0, 0, 0]
  for (const [, i] of top) for (let c = 0; c < 3; c++) sum[c] += d[i + c]
  it.color = hex(sum.map((v) => v / top.length))

  // the weight whose rendering of the same text covers a similar share of the box
  const half = top[0][0] * 0.5, ink = px.filter((p) => p[0] > half).length / px.length
  const text = it.text || 'Sample text', one = it.lines < 2
  let best = Infinity
  for (const weight of [400, 500, 600, 800]) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const y = c.getContext('2d', { willReadFrequently: true })
    y.font = `${weight} 100px ${font}`
    const m = y.measureText(text), size = one ? Math.min(it.lh / heightAt100(m), (w / m.width) * 100) : it.lh * 1.05
    y.font = `${weight} ${size}px ${font}`
    const lines = ['']
    for (const word of text.split(' ')) {
      const next = (lines.at(-1) + ' ' + word).trim()
      if (!one && y.measureText(next).width > w * 1.04 && lines.at(-1)) lines.push(word)
      else lines[lines.length - 1] = next
    }
    lines.forEach((l, i) => y.fillText(l, 0, y.measureText(l).actualBoundingBoxAscent + i * size * 0.95))
    const a = y.getImageData(0, 0, w, h).data
    let n = 0
    for (let i = 3; i < a.length; i += 4) if (a[i] > 127) n++
    const diff = Math.abs(n / (w * h) - ink)
    if (diff < best) {
      best = diff
      it.weight = weight
    }
  }
}

// size so that the text matches the detected box
function fontSize(ctx, it, font) {
  ctx.font = `${it.weight} 100px ${font}`
  const m = ctx.measureText(it.text || 'Sample text'), byHeight = it.lh / heightAt100(m)
  return it.lines > 1 || !it.text ? byHeight : Math.min(byHeight * 1.08, ((it.x1 - it.x0) / m.width) * 100)
}

function measure(side, it, font) {
  const ctx = side.base.getContext('2d')
  readStyle(ctx, it, font)
  it.s = Math.round(fontSize(ctx, it, font))
}

// a detected box gets its line count, colour, weight, size and anchor
export function finish(side, it, font) {
  it.lh = it.lh || it.y1 - it.y0
  it.lines = Math.max(1, Math.round((it.y1 - it.y0) / (it.lh * 1.15)))
  measure(side, it, font)
  it.center = Math.abs((it.x0 + it.x1) / 2 - side.base.width / 2) < side.base.width * 0.03
  it.px = it.center ? (it.x0 + it.x1) / 2 : it.x0
  it.py = it.y0 + it.s * 0.76
}

// after a font change
export function remeasure(side, font) {
  for (const it of side.items) if (it.s) measure(side, it, font)
  layout(side)
}
