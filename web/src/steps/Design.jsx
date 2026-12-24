import { useRef, useState } from 'react'
import { readCard } from '../api.js'
import { analyse } from '../core/analyse.js'
import { ROLES, cardSize } from '../core/card.js'
import { fontFor, setFont } from '../core/fonts.js'
import { remeasure } from '../core/measure.js'

const BAD_IMAGE = 'That file could not be opened. Use a PNG or JPG.'
const SIDES = [['front', 'Front'], ['back', 'Back']]
const INPUT = 'mt-[4px] block min-h-[44px] w-full rounded-[8px] border border-line bg-panel px-[10px] py-[8px] text-[15px] text-ink'
const HINT = 'text-[13px] leading-[20px] text-mute'

function Field({ label, ...input }) {
  return (
    <label className={`min-w-0 flex-[1_1_240px] ${HINT}`}>
      {label}
      <input className={INPUT} {...input} />
    </label>
  )
}

async function readImage(file) {
  const img = new Image()
  img.src = URL.createObjectURL(file)
  try {
    await img.decode()
  } finally {
    URL.revokeObjectURL(img.src)
  }
  return img
}

const describe = (it) => (it.slot ? 'Logo position' : it.text || (it.kind === 'art' ? 'Picture or shape' : 'Text area'))

export default function Design({ card, redraw }) {
  const [message, setMessage] = useState('')
  const [fontMessage, setFontMessage] = useState('Without a font file, the card uses Plus Jakarta Sans.')
  const images = useRef({}) // front, back, frontblank, backblank
  // one job at a time: a second file must not start before the first is done
  const queue = useRef(Promise.resolve())
  const run = (job) => {
    queue.current = queue.current.then(job).catch((e) => {
      console.error(e)
      setMessage('Something went wrong while reading the card. Try again.')
    }).finally(redraw)
  }

  async function read(keys) {
    let notes = ''
    for (const key of keys) {
      if (!images.current[key]) continue
      setMessage(`Reading the ${key} of your template. This can take up to a minute.`)
      // the sizes and weights are measured with the font, so it has to be there first
      await Promise.all([200, 300, 400, 500, 600, 700, 800].map((w) => document.fonts.load(`${w} 20px "Plus Jakarta Sans"`))).catch(() => {})
      const { side, note } = await analyse({ key, img: images.current[key], blank: images.current[key + 'blank'], ...card.size, font: card.font, read: readCard })
      card.sides = SIDES.map(([k]) => (k === key ? side : card.sides.find((s) => s.key === k))).filter(Boolean)
      notes += note
    }
    if (card.sides.length) setMessage(card.sides.map((s) => `${s.key === 'front' ? 'Front' : 'Back'}: ${s.items.length} objects found.`).join(' ') + notes)
  }

  const pickImage = (name, key) => (e) => {
    const file = e.target.files[0]
    if (!file && name === key) return
    run(async () => {
      try {
        images.current[name] = file ? await readImage(file) : null
      } catch {
        return setMessage(BAD_IMAGE)
      }
      await read([key])
    })
  }

  const pickFont = (e) => {
    const files = [...e.target.files]
    run(async () => {
      const { faces, message } = await setFont(files, card.faces)
      card.faces = faces
      card.font = fontFor(faces)
      setFontMessage(message)
      for (const side of card.sides) remeasure(side, card.font)
    })
  }

  // React's onChange runs on every key; a new size reads the card again, so wait for the browser's own change event
  const listen = (box) => {
    const onSize = () => {
      const [w, h] = box.querySelectorAll('input')
      for (const i of [w, h])
        if (i.validity.badInput || i.validity.rangeUnderflow || i.validity.rangeOverflow)
          return setMessage('Use a card width from 5 to 12 cm and a height from 3 to 8 cm.')
      run(() => {
        card.size = cardSize(+w.value, +h.value)
        return read(['front', 'back'])
      })
    }
    box.addEventListener('change', onSize)
    return () => box.removeEventListener('change', onSize)
  }

  return (
    <section className="rounded-[14px] border border-line bg-panel p-[16px]">
      <p className="mb-[12px] text-[15px] leading-[22px]">
        Upload your card template. Its text, logo and QR code are found, so that yours can go in the same places.
      </p>
      <div ref={listen} className="mb-[12px] flex flex-wrap gap-[12px]">
        <Field label="Card width (cm)" type="number" defaultValue="9" step="any" min="5" max="12" />
        <Field label="Card height (cm)" type="number" defaultValue="5" step="any" min="3" max="8" />
      </div>
      {SIDES.map(([key, name]) => (
        <div key={key} className="mb-[12px] flex flex-wrap gap-[12px]">
          <Field label={`${name}, with content${key === 'back' ? ' (optional)' : ''}`} type="file" accept="image/*" onChange={pickImage(key, key)} />
          <Field label={`${name}, without content (optional)`} type="file" accept="image/*" onChange={pickImage(key + 'blank', key)} />
        </div>
      ))}
      <Field label="Your card font: a ZIP of the font family, or TTF, OTF, WOFF or WOFF2 files." type="file" accept=".zip,.ttf,.otf,.woff,.woff2" multiple onChange={pickFont} />
      <p role="status" className={`my-[8px] ${HINT}`}>{fontMessage}</p>
      <p className={HINT}>
        The copy without content must be the same design at the same size. It is used as the background, so nothing has to be erased and nothing looks blurred.
      </p>
      <p role="status" className="my-[12px] text-[15px] leading-[22px]">{message}</p>
      {/* shortcut: a plain list of what was found, replace with step 2 when it is built */}
      {card.sides.map((side) => (
        <div key={side.key} className="mb-[12px]">
          <h2 className="text-[16px] leading-[24px] font-bold">{side.key === 'front' ? 'Front' : 'Back'}</h2>
          <ul>
            {side.items.map((it, i) => (
              <li key={i} className="flex justify-between gap-[16px] border-b border-line py-[8px] text-[15px] leading-[22px]">
                <span className="min-w-0 break-words">{describe(it)}</span>
                <span className="shrink-0 text-mute">{ROLES[it.role]}{it.confidence ? ` ${Math.round(it.confidence * 100)}%` : ''}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
