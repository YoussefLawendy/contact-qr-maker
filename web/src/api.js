const API = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

// the text lines on a card, with a role for each: [{ text, box: [x, y, w, h], role, confidence }]
export async function readCard(canvas) {
  const body = new FormData()
  body.append('file', await new Promise((ok) => canvas.toBlob(ok, 'image/png')), 'card.png')
  const reply = await fetch(`${API}/api/analyse`, { method: 'POST', body })
  if (!reply.ok) throw new Error(`The card reader answered ${reply.status}`)
  return (await reply.json()).lines
}
