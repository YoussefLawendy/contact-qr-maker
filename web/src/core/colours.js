export const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
// WCAG relative luminance
export const lum = (h) =>
  rgb(h).reduce((t, n, j) => {
    const v = n / 255
    return t + [0.2126, 0.7152, 0.0722][j] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
  }, 0)

// what the dots really sit on
export const ground = (qr) => (qr.fill || qr.match ? qr.bg : qr.under)
export const lightDots = (qr) => lum(qr.fg) > lum(ground(qr))
export const fade = (qr) => {
  const g = rgb(ground(qr))
  return hex(rgb(qr.fg).map((v, i) => v * 0.32 + g[i] * 0.68))
}

export function colourWarning(qr) {
  const f = lum(qr.fg), b = lum(ground(qr))
  if (f > b) return 'Light dots on a dark background: some phones will not scan this.'
  return (b + 0.05) / (f + 0.05) < 4.5 ? 'The two colours are too close: pick a darker QR colour.' : ''
}

// Reads the card behind the code. under: its colour; wash: a pale tint of it. With match on, also picks fg and bg.
export function matchColour(ctx, { X, Y, D }, qr, panel) {
  const d = ctx.getImageData(X, Y, D, D).data, sum = [0, 0, 0]
  let n = 0
  for (let i = 0; i < d.length; i += 64) {
    for (let j = 0; j < 3; j++) sum[j] += d[i + j]
    n++
  }
  const avg = sum.map((v) => v / n), under = hex(avg), wash = hex(avg.map((v) => 255 * 0.8 + v * 0.2))
  if (!qr.match) return { ...qr, under, wash }
  if (1.05 / (lum(under) + 0.05) >= 2.5) return { ...qr, under, wash, fg: '#ffffff', bg: under }
  let fg = avg
  while ((lum(wash) + 0.05) / (lum(hex(fg)) + 0.05) < (panel ? 12 : 6)) fg = fg.map((v) => v * 0.9)
  return { ...qr, under, wash, fg: hex(fg), bg: wash }
}
