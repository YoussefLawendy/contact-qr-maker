import { deflateRawSync } from 'node:zlib'
import { expect, it } from 'vitest'
import { SAFE } from './card.js'
import { colourWarning, matchColour } from './colours.js'
import { setFont, unzip } from './fonts.js'
import { fit, place } from './layout.js'
import { DEFAULT_QR as QR, dissolve, makeQR, paintQR, vcard } from './qr.js'
import { fakeCanvas, fakeContext } from './testing.js'

const text = (role, y0) => ({ role, x0: 700, x1: 1200, y0, y1: y0 + 60, lines: 1, lh: 60, px: 700, s: 60, weight: 400, kind: 'text' })
const makeCard = (values) => ({
  sides: [{ key: 'front', base: fakeCanvas(2160, 1200), items: [text('name', 300), text('email', 600)], qr: { x: 0, y: 0 } }],
  values, font: 'sans-serif', userScale: 1, linked: true, logo: null, logoScale: 1, qr: QR, code: makeQR(values, QR),
})

it('shrinks only the text that would cross the margin, and says so', () => {
  const card = makeCard({ name: 'Mona Adel', email: 'a.very.long.address.that.must.shrink@subdomain.example-company.com' })
  const message = fit(fakeContext(), card), [name, email] = card.sides[0].items
  expect(name.size).toBe(144)
  expect(email.size).toBeLessThan(64)
  expect(message).toMatch(/^the email is \d+ px, not 64$/)
})

it('keeps every box inside the safe margin', () => {
  const card = makeCard({ name: 'Mona Adel', email: 'mona@example.com' })
  Object.assign(card.sides[0].items[0], { moved: true, px: 5000, py: 5000 })
  const boxes = place(fakeContext(), card, card.sides[0])
  expect(boxes).toHaveLength(3)
  for (const { r: [x, y, w, h] } of boxes) {
    expect(x).toBeGreaterThanOrEqual(SAFE)
    expect(x + w).toBeLessThanOrEqual(2160 - SAFE)
    expect(y).toBeGreaterThanOrEqual(SAFE - 6) // the box starts a little above the letters
    expect(y + h).toBeLessThanOrEqual(1200 - SAFE + 1)
  }
})

it('keeps centred text readable when it is dragged into the margin', () => {
  for (const px of [-500, 60, 100, 2100, 5000]) {
    const card = makeCard({ name: 'Mona Adel' }), [name] = card.sides[0].items
    Object.assign(name, { center: true, moved: true, px, py: 600 })
    const [{ r: [x, , w] }] = place(fakeContext(), card, card.sides[0])
    expect(name.size).toBeGreaterThan(8)
    expect(x).toBeGreaterThanOrEqual(SAFE - 0.001)
    expect(x + w).toBeLessThanOrEqual(2160 - SAFE + 0.001)
  }
})

it('keeps a line break in a value from starting a new vCard field', () => {
  const values = { name: 'Mona\nAdel', title: 'Designer\r\nTEL:+209999', email: 'mona@example.com\n', address: '10 Sample Street\nDokki', web: 'example.com\r\n' }
  expect(vcard(values, true).split(/\r\n|\r|\n/)).toEqual([
    'BEGIN:VCARD', 'VERSION:3.0', 'N:Adel;Mona', 'FN:Mona Adel', 'TITLE:Designer TEL:+209999', 'EMAIL:mona@example.com',
    'ADR:;;10 Sample Street Dokki', 'URL:example.com', 'END:VCARD',
  ])
})

it('escapes the vCard and splits the name', () => {
  const card = vcard({ name: 'Mona Adel Saleh', company: 'A, B; C\\D', phone: '+20 (100) 000-0000', web: 'example.com' })
  expect(card).toContain('N:Saleh;Mona Adel\r\n')
  expect(card).toContain('ORG:A\\, B\\; C\\\\D\r\n')
  expect(card).toContain('TEL:+201000000000\r\n')
  expect(card).not.toContain('URL')
})

it('has no code without a name and refuses too much text', () => {
  expect(makeQR({ name: '' }, QR)).toBeNull()
  expect(() => makeQR({ name: 'x'.repeat(4000) }, QR)).toThrow()
})

it('draws every shape and background before the card colour has been read', () => {
  for (const shape of ['square', 'circle'])
    for (const set of [{ match: true }, { match: false }, { match: false, fill: true }]) {
      const qr = { ...QR, shape, ...set }, ctx = fakeContext()
      dissolve(ctx, qr, false, 300, 300, 80)
      paintQR(ctx, makeQR({ name: 'Mona Adel' }, qr), qr, 260, 260, 80)
      expect(ctx.calls.length).toBeGreaterThan(100)
      expect(colourWarning(qr)).toBe('')
    }
})

it('picks readable QR colours: white dots up to middle grey, dark dots on light cards', () => {
  for (const tone of [0, 60, 120, 190]) {
    const qr = matchColour(fakeContext(tone), { X: 0, Y: 0, D: 312 }, QR)
    expect(colourWarning(qr)).toBe(tone < 130 ? 'Light dots on a dark background: some phones will not scan this.' : '')
  }
})

function zip(name, content, method) {
  const n = Buffer.from(name), body = method ? deflateRawSync(content) : content
  const local = Buffer.alloc(30), central = Buffer.alloc(46), end = Buffer.alloc(22)
  local.writeUInt16LE(n.length, 26)
  central.writeUInt16LE(method, 10)
  central.writeUInt32LE(body.length, 20)
  central.writeUInt16LE(n.length, 28)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(1, 10)
  end.writeUInt32LE(30 + n.length + body.length, 16)
  return new Blob([local, n, body, central, n, end])
}

it('reads stored and compressed fonts from a ZIP and skips other files', async () => {
  for (const method of [0, 8]) {
    const [font] = await unzip(zip('family/Font-Bold.ttf', Buffer.from('font bytes'), method))
    expect(font.name).toBe('Font-Bold.ttf')
    expect(Buffer.from(await font.arrayBuffer()).toString()).toBe('font bytes')
  }
  expect(await unzip(zip('__MACOSX/Font.ttf', Buffer.from('x'), 0))).toEqual([])
})

it('keeps the previous font when a file is not usable', async () => {
  const faces = [{ weight: '400' }], named = (blob, name) => Object.assign(blob, { name })
  const empty = await setFont([named(zip('readme.txt', Buffer.from('x'), 0), 'a.zip')], faces)
  const broken = await setFont([named(new Blob(['not a zip, only some text here']), 'b.zip')], faces)
  expect([empty.faces, broken.faces]).toEqual([faces, faces])
  expect([empty.message, broken.message].join()).toMatch(/no TTF.*could not be read/)
})
