import { useReducer, useRef } from 'react'
import { cardSize } from './core/card.js'
import { DEFAULT_FONT } from './core/fonts.js'
import { DEFAULT_QR } from './core/qr.js'
import Design from './steps/Design.jsx'

const STEPS = ['Design', 'Dynamic content', 'Details and QR', 'Final check']

const newCard = () => ({
  size: cardSize(), sides: [], values: {}, font: DEFAULT_FONT, faces: [], userScale: 1, linked: true,
  qr: DEFAULT_QR, code: null, logo: null, logoScale: 1,
})

export default function App() {
  // the core functions write their results on the card itself, so it is one object and redraw shows the change
  const card = useRef(null)
  card.current ??= newCard()
  const [, redraw] = useReducer((n) => n + 1, 0)

  return (
    <main className="mx-auto max-w-[980px] px-[16px] py-[24px]">
      <h1 className="mb-[12px] text-[24px] leading-[32px] font-bold">Contact QR Maker</h1>
      <nav aria-label="Steps" className="mb-[16px] flex flex-wrap gap-[8px]">
        {/* shortcut: only step 1 exists, make these switch steps when step 2 is built */}
        {STEPS.map((name, i) => (
          <button key={name} type="button" disabled={i > 0} aria-current={i === 0 ? 'step' : undefined}
            className="min-h-[44px] rounded-[8px] border border-accent px-[14px] text-[15px] text-accent disabled:opacity-40 aria-[current]:bg-accent aria-[current]:text-on-accent">
            {i + 1}. {name}
          </button>
        ))}
      </nav>
      <Design card={card.current} redraw={redraw} />
    </main>
  )
}
