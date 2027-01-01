export const WIDTH = 1200
export const HEIGHT = 630

export type Layout = 'left' | 'center' | 'bar'
export type Card = { title: string; text: string; site: string; layout: Layout; font: string; back: string; back2: string; ink: string }

export const FONTS: [string, string][] = [
  ['Sans', 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'],
  ['Serif', 'Georgia, "Times New Roman", serif'],
  ['Mono', 'ui-monospace, Menlo, Consolas, monospace'],
]

/** Background and text. Flat, because a gradient makes a PNG many times larger. */
export const COLORS: [string, string, string][] = [
  ['Night', '#111827', '#f9fafb'],
  ['Paper', '#faf7f2', '#1c1917'],
  ['Forest', '#0f3d2e', '#f0fdf4'],
  ['Ocean', '#0c4a6e', '#f0f9ff'],
  ['Brick', '#7c2d12', '#fff7ed'],
  ['Sun', '#fde047', '#1c1917'],
]

/** Breaks text into lines that fit, and splits a word only when it is wider than a whole line. */
export function wrap(text: string, max: number, measure: (s: string) => number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word
    if (measure(next) <= max) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const char of Array.from(word)) {
      if (line && measure(line + char) > max) {
        lines.push(line)
        line = ''
      }
      line += char
    }
  }
  if (line) lines.push(line)
  return lines
}

/** The largest size from the list at which the text fits. The last size cuts the text with an ellipsis. */
export function fit(text: string, max: number, maxLines: number, sizes: number[], measure: (s: string, size: number) => number): { size: number; lines: string[]; cut: boolean } {
  for (const size of sizes) {
    const lines = wrap(text, max, (s) => measure(s, size))
    if (lines.length <= maxLines) return { size, lines, cut: false }
  }
  const size = sizes[sizes.length - 1]
  const lines = wrap(text, max, (s) => measure(s, size)).slice(0, maxLines)
  let last = lines[maxLines - 1]
  while (last && measure(`${last}…`, size) > max) last = Array.from(last).slice(0, -1).join('')
  lines[maxLines - 1] = `${last.trimEnd()}…`
  return { size, lines, cut: true }
}

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/** File names for a list of titles, without two that are the same. */
export function fileNames(titles: string[], extension: string): string[] {
  const used = new Set<string>()
  return titles.map((title, i) => {
    const plain = title.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').toLowerCase()
    const base = plain.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || `card-${i + 1}`
    let name = base
    for (let n = 2; used.has(name); n++) name = `${base}-${n}`
    used.add(name)
    return `${name}.${extension}`
  })
}

const attribute = (value: string) => value.trim().replace(/\s+/g, ' ').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export const tags = (title: string, file: string, folder: string) =>
  [
    `<meta property="og:image" content="${attribute(`${folder.trim().replace(/\/+$/, '') || 'https://example.com/og'}/${file}`)}" />`,
    `<meta property="og:image:width" content="${WIDTH}" />`,
    `<meta property="og:image:height" content="${HEIGHT}" />`,
    `<meta property="og:image:alt" content="${attribute(title)}" />`,
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n')

const TABLE = Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1
  return n >>> 0
})
function crc32(data: Uint8Array): number {
  let c = 0xffffffff
  for (const byte of data) c = TABLE[(c ^ byte) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** A ZIP without compression. PNG and JPEG files are compressed already. */
export function zip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const parts: Uint8Array[] = []
  const list: Uint8Array[] = []
  let offset = 0
  for (const { name, data } of files) {
    const label = new TextEncoder().encode(name)
    /** Shared by both headers: version, flags, method, time, date (1 January 1980), checksum, sizes, name length, extra length. */
    const shared = new DataView(new ArrayBuffer(26))
    shared.setUint16(0, 20, true)
    shared.setUint16(2, 0x0800, true)
    shared.setUint16(8, 0x21, true)
    shared.setUint32(10, crc32(data), true)
    shared.setUint32(14, data.length, true)
    shared.setUint32(18, data.length, true)
    shared.setUint16(22, label.length, true)
    const bytes = new Uint8Array(shared.buffer)
    const local = new Uint8Array(30 + label.length)
    local.set([0x50, 0x4b, 3, 4])
    local.set(bytes, 4)
    local.set(label, 30)
    const central = new Uint8Array(46 + label.length)
    central.set([0x50, 0x4b, 1, 2, 20, 0])
    central.set(bytes, 6)
    new DataView(central.buffer).setUint32(42, offset, true)
    central.set(label, 46)
    parts.push(local, data)
    list.push(central)
    offset += local.length + data.length
  }
  const size = list.reduce((sum, c) => sum + c.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, size, true)
  end.setUint32(16, offset, true)
  const out = new Uint8Array(offset + size + 22)
  let at = 0
  for (const part of [...parts, ...list, new Uint8Array(end.buffer)]) {
    out.set(part, at)
    at += part.length
  }
  return out
}

type Picture = CanvasImageSource & { width: number; height: number }

export function draw(ctx: CanvasRenderingContext2D, card: Card, logo: Picture | null, photo: Picture | null): boolean {
  const pad = 80
  const room = WIDTH - pad * 2
  ctx.globalAlpha = 1
  const fade = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT)
  fade.addColorStop(0, card.back)
  fade.addColorStop(1, card.back2)
  ctx.fillStyle = card.back === card.back2 ? card.back : fade
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  if (photo) {
    const scale = Math.max(WIDTH / photo.width, HEIGHT / photo.height)
    ctx.drawImage(photo, (WIDTH - photo.width * scale) / 2, (HEIGHT - photo.height * scale) / 2, photo.width * scale, photo.height * scale)
    /** The background colour lies over the photo, so the text stays readable. */
    ctx.globalAlpha = 0.72
    ctx.fillRect(0, 0, WIDTH, HEIGHT)
    ctx.globalAlpha = 1
  }
  const middle = card.layout === 'center'
  const font = (size: number, weight: number) => `${weight} ${size}px ${card.font}`
  const measure = (weight: number) => (s: string, size: number) => {
    ctx.font = font(size, weight)
    return ctx.measureText(s).width
  }
  const title = fit(card.title || ' ', room, 4, [88, 80, 72, 64, 56, 48], measure(700))
  const text = card.text.trim() ? fit(card.text, room, 2, [34, 30], measure(400)) : { size: 0, lines: [], cut: false }
  const titleHeight = title.lines.length * title.size * 1.12
  const textHeight = text.lines.length * text.size * 1.4
  const gap = text.lines.length ? 28 : 0
  const footer = card.site.trim() || logo ? 64 : 0
  const block = titleHeight + gap + textHeight
  let y = (HEIGHT - footer - block) / 2
  ctx.fillStyle = card.ink
  ctx.textAlign = middle ? 'center' : 'left'
  ctx.textBaseline = 'alphabetic'
  const x = middle ? WIDTH / 2 : pad
  if (card.layout === 'bar') ctx.fillRect(0, 0, 20, HEIGHT)
  ctx.font = font(title.size, 700)
  for (const line of title.lines) {
    ctx.fillText(line, x, y + title.size * 0.9)
    y += title.size * 1.12
  }
  y += gap
  ctx.font = font(text.size || 30, 400)
  ctx.globalAlpha = 0.82
  for (const line of text.lines) {
    ctx.fillText(line, x, y + text.size)
    y += text.size * 1.4
  }
  ctx.globalAlpha = 1
  if (footer) {
    const base = HEIGHT - 60
    const high = 48
    const wide = logo ? Math.min((logo.width / logo.height) * high, 260) : 0
    ctx.font = font(28, 600)
    const space = logo && card.site.trim() ? 18 : 0
    const site = card.site.trim() ? fit(card.site, room - wide - space, 1, [28], measure(600)).lines[0] : ''
    ctx.font = font(28, 600)
    let left = middle ? (WIDTH - wide - space - ctx.measureText(site).width) / 2 : pad
    ctx.textAlign = 'left'
    if (logo) {
      const scale = Math.min(wide / logo.width, high / logo.height)
      ctx.drawImage(logo, left, base - 10 - (logo.height * scale) / 2, logo.width * scale, logo.height * scale)
      left += wide + space
    }
    ctx.fillText(site, left, base)
  }
  return title.cut || text.cut
}
