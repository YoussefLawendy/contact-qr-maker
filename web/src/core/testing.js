import { createHash } from 'node:crypto'

// A canvas context for tests in Node: widths depend on size, weight and length, pixels on position, calls are recorded.
export function fakeContext(tone = 120) {
  const calls = []
  const own = {
    calls,
    measureText(text) {
      const [, weight, size] = own.font.match(/^(\d+) ([\d.]+)px/)
      return { width: text.length * size * (0.45 + weight / 5000), actualBoundingBoxAscent: size * 0.74, actualBoundingBoxDescent: size * 0.2 }
    },
    getImageData(x, y, w, h) {
      const data = new Uint8ClampedArray(Math.floor(w) * Math.floor(h) * 4)
      // the pattern repeats every 60 bytes: write it once and copy, as these images are megabytes
      for (let i = 0; i < Math.min(60, data.length); i++) data[i] = i % 4 === 3 ? 255 : tone + ((i * 7 + Math.floor(x + y)) % 60)
      for (let n = 60; n < data.length; n *= 2) data.copyWithin(n, 0, n)
      return { data }
    },
    putImageData: (image, x, y) => calls.push(['put', x, y, createHash('sha1').update(image.data).digest('hex')]),
    fill: (rule) => calls.push(['fill', rule, own.fillStyle, own.globalAlpha]),
  }
  return new Proxy(own, { get: (t, k) => (k in t ? t[k] : (...a) => void calls.push([k, ...a])) })
}

export const fakeCanvas = (width, height, tone) => {
  const ctx = fakeContext(tone)
  return { width, height, getContext: () => ctx }
}
