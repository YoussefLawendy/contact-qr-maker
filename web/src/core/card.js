// The card state every core function takes; values are trimmed strings, and layout and fit write their results on the items:
// { sides: [{ key, base, clean, items, qr: {x, y}, hasQr, panel }], values: {name, ...}, font, userScale, linked,
//   qr: start from DEFAULT_QR in qr.js, code, logo, logoScale }
export const PX_PER_CM = 240
export const SAFE = 80
export const FIELDS = ['name', 'title', 'company', 'phone', 'email', 'address', 'web']
export const ROLES = {
  '': 'Keep as design', name: 'Name', title: 'Position', company: 'Company', phone: 'Mobile', email: 'Email',
  address: 'Address', web: 'Website', logo: 'Logo (yours goes here)', qr: 'QR code (yours goes here)', erase: 'Remove',
}

export const role = (it) => (it.keep ? '' : it.role)
export const isField = (it) => FIELDS.includes(role(it))
export const cardSize = (widthCm, heightCm) => ({
  W: Math.round((widthCm || 9) * PX_PER_CM),
  H: Math.round((heightCm || 5) * PX_PER_CM),
})
export const textItems = (card) =>
  card.sides.flatMap((side) => side.items.filter((it) => isField(it) && card.values[role(it)]).map((it) => ({ side, it })))
