export type Tone = 'ok' | 'warn' | 'bad'
export type Row = { name: string; tone: Tone; text: string }
export type Image = { width: number; height: number; bytes: number; type: string }

const MB = 1_000_000
const KB = 1_000

export function fileSize(bytes: number): string {
  if (Math.round(bytes / KB) >= 1000) return `${(bytes / MB).toFixed(1)} MB`
  return `${bytes < KB ? 1 : Math.round(bytes / KB)} KB`
}

/** What a centred crop to the target ratio cuts away, as a share of the width or the height. */
export function crop(width: number, height: number, target: number): { side: 'sides' | 'top and bottom'; share: number } {
  const ratio = width / height
  return ratio > target ? { side: 'sides', share: 1 - target / ratio } : { side: 'top and bottom', share: 1 - ratio / target }
}

function cropNote(img: Image, target: number, label: string): string {
  const { side, share } = crop(img.width, img.height, target)
  const percent = Math.round(share * 100)
  return percent < 2 ? '' : `A crop to ${label} takes ${percent}% off the ${side}.`
}

function row(name: string, bad: string[], warn: string[], crops: string, cropIsFine: boolean): Row {
  const notes = [...bad, ...warn, crops].filter(Boolean)
  const tone: Tone = bad.length ? 'bad' : warn.length || (crops && !cropIsFine) ? 'warn' : 'ok'
  return { name, tone, text: notes.join(' ') || 'Meets every rule.' }
}

export function check(img: Image): Row[] {
  const { width: w, height: h, bytes } = img
  const size = fileSize(bytes)
  const wide = crop(w, h, 1.91).share < 0.1

  const facebook = { bad: [] as string[], warn: [] as string[] }
  if (bytes > 8 * MB) facebook.bad.push(`${size} is over the 8 MB limit.`)
  if (w < 200 || h < 200) facebook.bad.push('Below the 200 x 200 minimum.')
  else if (w < 600 || h < 315) facebook.warn.push('Below 600 x 315, so the preview is small.')
  else if (w < 1200 || h < 630) facebook.warn.push('Below 1200 x 630, the size for high resolution screens.')

  const linkedin = { bad: [] as string[], warn: [] as string[] }
  if (bytes > 5 * MB) linkedin.bad.push(`${size} is over the 5 MB limit.`)
  if (w < 401) linkedin.warn.push('Under 401 pixels wide, so it shows as a thumbnail.')
  else if (w < 1200 || h < 627) linkedin.warn.push('Below the 1200 x 627 minimum.')

  const whatsapp = { bad: [] as string[], warn: [] as string[] }
  if (bytes >= 600 * KB) whatsapp.bad.push(`${size}, and it should be under 600 KB.`)
  if (w < 300) whatsapp.bad.push('Narrower than 300 pixels.')
  if (w / h > 4) whatsapp.bad.push('Wider than 4:1.')

  const x = { bad: [] as string[], warn: [] as string[] }
  if (img.type === 'SVG') x.bad.push('SVG is not supported.')
  if (bytes >= 5 * MB) x.bad.push(`${size}, and it must be under 5 MB.`)
  if (w < 300 || h < 157) x.bad.push('Below the 300 x 157 minimum.')
  if (w > 4096 || h > 4096) x.bad.push('Over the 4096 x 4096 maximum.')

  return [
    row('Facebook', facebook.bad, facebook.warn, cropNote(img, 1.91, '1.91:1'), wide),
    row('LinkedIn', linkedin.bad, linkedin.warn, cropNote(img, 1.91, '1.91:1'), wide),
    row('WhatsApp', whatsapp.bad, whatsapp.warn, '', true),
    row('X', x.bad, x.warn, cropNote(img, 2, '2:1'), crop(w, h, 2).share < 0.1),
  ]
}

export function verdict(rows: Row[]): string {
  const names = (tone: Tone) => rows.filter((r) => r.tone === tone).map((r) => r.name)
  const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
  const bad = names('bad')
  if (bad.length) return `Breaks a rule on ${list(bad)}.`
  const warn = names('warn')
  return warn.length ? `Works, but not at its best on ${list(warn)}.` : 'Ready to share on all four.'
}

export function tags(width: number, height: number, ext: string): string {
  return [
    `<meta property="og:image" content="https://example.com/og.${ext}" />`,
    `<meta property="og:image:width" content="${width}" />`,
    `<meta property="og:image:height" content="${height}" />`,
    '<meta property="og:image:alt" content="What the image shows" />',
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n')
}
