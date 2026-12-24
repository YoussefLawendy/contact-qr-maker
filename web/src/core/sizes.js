import { role, textItems } from './card.js'

// default text sizes in px on the 240 px per cm card; other roles keep the template size
export const DEFAULT_PX = { name: 144, title: 80, phone: 64, web: 64, email: 64, address: 64 }
export const WEIGHT_NAMES = {
  100: 'Thin', 200: 'Extra light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi bold', 700: 'Bold', 800: 'Extra bold', 900: 'Black',
}
export const baseSize = (it) => DEFAULT_PX[role(it)] || it.s
export const weightFor = (it) => it.w || it.weight

// key: w (weight), bold (extra thickness)
export function setStyle(card, r, key, value) {
  for (const { it } of textItems(card)) if (role(it) === r) it[key] = value
}

// linked sizes move together through userScale; unlinked ones keep their own factor in it.adj
export function setSize(card, r, px) {
  const mine = textItems(card).filter(({ it }) => role(it) === r)
  if (!(px > 0) || !mine.length) return
  const { it } = mine[0]
  if (card.linked) card.userScale = Math.min(2, Math.max(0.3, px / (baseSize(it) * (it.adj || 1))))
  else {
    const factor = Math.min(3, Math.max(0.3, px / (baseSize(it) * card.userScale)))
    for (const m of mine) m.it.adj = factor
  }
}

export function resetSizes(card) {
  card.userScale = 1
  for (const side of card.sides) for (const it of side.items) Object.assign(it, { adj: 1, w: 0, bold: 0 })
}
