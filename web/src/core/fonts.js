export const DEFAULT_FONT = '"Plus Jakarta Sans",system-ui,sans-serif'
export const fontFor = (faces) => (faces.length ? `"CardFont",${DEFAULT_FONT}` : DEFAULT_FONT)

// the weight a font file name stands for, as FontFace takes it
export function weightOf(name) {
  const n = name.toLowerCase()
  if (/variable|\[wght/.test(n)) return '100 900'
  const found = [
    [/thin|hairline/, 100], [/(extra|ultra)[-_ ]?light/, 200], [/light/, 300], [/medium/, 500], [/(semi|demi)[-_ ]?bold/, 600],
    [/(extra|ultra)[-_ ]?bold/, 800], [/black|heavy/, 900], [/bold/, 700],
  ].find(([r]) => r.test(n))
  return String(found ? found[1] : 400)
}

// read the font files of a ZIP with the browser's own decompressor
export async function unzip(file) {
  const b = await file.arrayBuffer(), d = new DataView(b), text = new TextDecoder(), out = []
  let e = b.byteLength - 22
  while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--
  if (e < 0) throw new Error('not a zip')
  let p = d.getUint32(e + 16, true)
  for (let n = d.getUint16(e + 10, true); n > 0; n--) {
    const method = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), len = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true)
    const path = text.decode(new Uint8Array(b, p + 46, len))
    p += 46 + len + d.getUint16(p + 30, true) + d.getUint16(p + 32, true)
    const from = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true), name = path.split('/').pop()
    if (!/\.(ttf|otf|woff2?)$/i.test(name) || name.startsWith('._') || path.startsWith('__MACOSX')) continue
    const raw = new Blob([new Uint8Array(b, from, size)])
    out.push({
      name,
      arrayBuffer: () =>
        method === 0 ? raw.arrayBuffer() : new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer(),
    })
  }
  return out
}

// a font family often holds many files: keep one upright file for each weight
export function choose(files) {
  const upright = files.filter((f) => !/italic|oblique/i.test(f.name)), all = upright.length ? upright : files
  const fixed = all.filter((f) => weightOf(f.name) !== '100 900')
  const pool = fixed.length && (new Set(fixed.map((f) => weightOf(f.name))).size > 1 || fixed.length === all.length) ? fixed : all
  const odd = (f) => (/condensed|expanded|narrow|wide/i.test(f.name) ? 1 : 0), best = new Map()
  for (const f of [...pool].sort((a, b) => odd(a) - odd(b) || a.name.length - b.name.length || a.name.localeCompare(b.name)))
    if (!best.has(weightOf(f.name))) best.set(weightOf(f.name), f)
  return [...best.values()]
}

// The user's own font replaces the default; no files goes back to it. A bad file keeps the faces already in use.
// Afterwards, call remeasure on each side: sizes and weights were measured with the old font.
export async function setFont(picked, faces) {
  const next = []
  let use
  try {
    const files = []
    for (const f of picked) files.push(...(/\.zip$/i.test(f.name) ? await unzip(f) : [f]))
    use = choose(files)
    if (picked.length && !use.length)
      return { faces, message: 'There is no TTF, OTF, WOFF or WOFF2 file in that ZIP. The card still uses the previous font.' }
    for (const f of use) {
      const face = new FontFace('CardFont', await f.arrayBuffer(), { weight: weightOf(f.name) })
      await face.load()
      next.push(face)
    }
  } catch {
    return { faces, message: 'That file could not be read as a font. The card still uses the previous font.' }
  }
  faces.forEach((f) => document.fonts.delete(f))
  next.forEach((f) => document.fonts.add(f))
  return {
    faces: next,
    message: next.length ? `The card now uses ${use.map((f) => f.name).join(', ')}.` : 'Without a font file, the card uses Plus Jakarta Sans.',
  }
}

// the weights the user can pick from
export function weights(faces) {
  if (!faces.length) return [200, 300, 400, 500, 600, 700, 800]
  if (faces.some((f) => / /.test(f.weight))) return [100, 200, 300, 400, 500, 600, 700, 800, 900]
  const w = new Set(faces.map((f) => +f.weight))
  if (Math.max(...w) < 600) w.add(700) // the browser can fake a bold
  return [...w].sort((a, b) => a - b)
}
