export type Format = 'png' | 'jpg' | 'base64' | 'gif'
export interface Options { page: string; width: string; height: string; wait: string; device: string; format: Format; fullPage: boolean }

export const DEVICES: [string, string][] = [
  ['', 'Desktop, 1200 px'],
  ['iphone14promax', 'iPhone 14 Pro Max'],
  ['iphone12pro', 'iPhone 12 Pro'],
  ['iphoneX', 'iPhone X'],
  ['galaxys5', 'Galaxy S5'],
]

/** thum.io answers 404 "Invalid url" when the address has no http:// or https://. */
export function pageAddress(input: string): string {
  const text = input.trim().replace(/\s/g, '%20') || 'https://example.com'
  return /^https?:\/\//i.test(text) ? text : `https://${text}`
}

function whole(input: string, max: number): number | null {
  const n = /^\s*\d{1,5}\s*$/.test(input) ? Number(input) : 0
  return n >= 1 && n <= max ? n : null
}

export function thumUrl(o: Options): string {
  const parts: string[] = []
  if (o.format === 'base64') parts.push('base64')
  else if (o.format !== 'gif') parts.push('noanimate')
  if (o.format === 'jpg') parts.push('allowJPG')
  if (o.format === 'png') parts.push('png')
  if (o.device) parts.push(o.device)
  if (o.fullPage) parts.push('fullpage')
  const width = whole(o.width, 2400)
  const height = whole(o.height, 10000)
  const wait = whole(o.wait, 60)
  if (width) parts.push('width', String(width))
  if (height && !o.fullPage) parts.push('crop', String(height))
  if (wait) parts.push('wait', String(wait))
  const page = pageAddress(o.page)
  // ? # % and & in the page's own address are safe only as an encoded parameter
  const target = /[?#%&]/.test(page) ? `?url=${encodeURIComponent(page)}` : page
  return `https://image.thum.io/get/${parts.map((p) => `${p}/`).join('')}${target}`
}
