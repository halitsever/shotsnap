/** Finds the file inside a Base64 text and says what was wrong with the text. */
export interface Found { bytes: Uint8Array; type: string; ext: string; name: string; image: boolean; whole: boolean; notes: string[] }

const TYPES: [string, string, string, string][] = [
  ['89504e470d0a1a0a', 'image/png', 'png', 'PNG image'],
  ['ffd8ff', 'image/jpeg', 'jpg', 'JPG image'],
  ['47494638', 'image/gif', 'gif', 'GIF image'],
  ['424d', 'image/bmp', 'bmp', 'BMP image'],
  ['00000100', 'image/x-icon', 'ico', 'ICO icon'],
  ['25504446', 'application/pdf', 'pdf', 'PDF document'],
  ['504b0304', 'application/zip', 'zip', 'ZIP file (Word, Excel and PowerPoint files start the same way)'],
  ['1f8b', 'application/gzip', 'gz', 'gzip file'],
  ['494433', 'audio/mpeg', 'mp3', 'MP3 sound'],
]

const ascii = (b: Uint8Array, from: number, to: number) => String.fromCharCode(...b.subarray(from, to))

export function typeOf(b: Uint8Array): Pick<Found, 'type' | 'ext' | 'name' | 'image'> {
  const hex = [...b.subarray(0, 8)].map((n) => n.toString(16).padStart(2, '0')).join('')
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP') return { type: 'image/webp', ext: 'webp', name: 'WebP image', image: true }
  if (ascii(b, 4, 8) === 'ftyp' && /avi[fs]/.test(ascii(b, 8, 12))) return { type: 'image/avif', ext: 'avif', name: 'AVIF image', image: true }
  if (ascii(b, 4, 8) === 'ftyp' && /hei|hev|mif1/.test(ascii(b, 8, 12))) return { type: 'image/heic', ext: 'heic', name: 'HEIC photo, which Chrome and Firefox do not show', image: true }
  const hit = TYPES.find(([start]) => hex.startsWith(start))
  if (hit) return { type: hit[1], ext: hit[2], name: hit[3], image: hit[1].startsWith('image/') }
  const text = new TextDecoder().decode(b.subarray(0, 2000))
  if (/<svg[\s>]/i.test(text)) return { type: 'image/svg+xml', ext: 'svg', name: 'SVG image', image: true }
  if (!/[\u0000-\u0008\ufffd]/.test(text.slice(0, -4))) return { type: 'text/plain', ext: 'txt', name: 'Text, not an image', image: false }
  return { type: 'application/octet-stream', ext: 'bin', name: 'Unknown file', image: false }
}

/** PNG, JPG, GIF and PDF have a fixed ending, WebP carries its length. Others can't be checked. */
export function isWhole(b: Uint8Array, ext: string): boolean {
  const end = ascii(b, Math.max(0, b.length - 1024), b.length)
  if (ext === 'png') return end.includes('IEND')
  if (ext === 'jpg') return end.includes('\xff\xd9')
  if (ext === 'gif') return end.includes('\x3b')
  if (ext === 'pdf') return end.includes('%%EOF')
  if (ext === 'webp') return b.length >= new DataView(b.buffer, b.byteOffset).getUint32(4, true) + 8
  return true
}

export function decode(input: string, depth = 0): Found | string {
  const notes: string[] = []
  let text = input.trim()
  if (!text) return ''
  if (text.includes('\\/')) { text = text.replace(/\\\//g, '/'); notes.push('The slashes were escaped with \\, as JSON does it. Read the JSON with JSON.parse first.') }
  const wrap = (bytes: Uint8Array): Found => {
    const kind = typeOf(bytes)
    return { bytes, ...kind, whole: isWhole(bytes, kind.ext), notes }
  }

  if (/^\[?\s*\d{1,3}(\s*,\s*\d{1,3}){3,}\s*\]?$/.test(text)) {
    const numbers = text.replace(/[[\]\s]/g, '').split(',').map(Number)
    if (numbers.some((n) => n > 255)) return 'These numbers are not bytes. A byte goes from 0 to 255.'
    notes.push('This is a list of byte numbers, not Base64. In Node.js, write Buffer.from(data).toString("base64") to get Base64.')
    return wrap(Uint8Array.from(numbers))
  }
  const uri = text.match(/data:([\w.+-]+\/[\w.+-]+)?((?:;[\w-]+=[^;,]*)*)(;base64)?,([^"')\s<>]*(?:\s+[A-Za-z0-9+/=_-]+)*)/i)
  let declared = ''
  if (uri) {
    declared = (uri[1] ?? '').toLowerCase()
    if (!uri[3]) {
      try {
        notes.push('This data URI holds plain text, not Base64.')
        return wrap(new TextEncoder().encode(decodeURIComponent(text.slice(text.indexOf(uri[0])).replace(/^data:[^,]*,/, '').replace(/["')\s]+$/, ''))))
      } catch {
        return 'This data URI has a broken % code in it.'
      }
    }
    text = uri[4]
    if (/^data:/i.test(text)) { notes.push('The data: part was there twice, so no browser shows it.'); text = text.replace(/^data:[^,]*,/i, '') }
  } else {
    const quoted = text.match(/["']([A-Za-z0-9+/=_\\\s-]{40,})["']/)
    if (quoted) text = quoted[1]
    else text = text.replace(/^["']|["'],?;?$/g, '')
  }
  text = text.replace(/\\r|\\n/g, '')
  if (/%2[BF]|%3D/i.test(text)) { text = text.replace(/%2B/gi, '+').replace(/%2F/gi, '/').replace(/%3D/gi, '='); notes.push('It was encoded for a web address: %2B stands for +, %2F for / and %3D for =.') }
  if (/[A-Za-z0-9+/] +[A-Za-z0-9+/]/.test(text) && !/[\r\n]/.test(text)) { text = text.replace(/ /g, '+'); notes.push('There were spaces where a + belongs. This happens when Base64 is sent in a form or a web address without encodeURIComponent.') }
  text = text.replace(/\s+/g, '')
  if (/[-_]/.test(text) && !/[+/]/.test(text)) { text = text.replace(/-/g, '+').replace(/_/g, '/'); notes.push('This is the URL form of Base64, with - and _. A data URI needs + and / instead.') }
  const wrong = text.match(/[^A-Za-z0-9+/=]/)
  if (wrong) return `This is not Base64. The character ${wrong[0]} at place ${wrong.index! + 1} doesn't belong there.`
  const bare = text.replace(/=+$/, '')
  if (bare.includes('=')) return 'There is an = in the middle. These are probably two Base64 texts in a row. Paste one at a time.'
  let cut = false
  if (bare.length % 4 === 1) { cut = true }
  else if (bare.length % 4 && text.length % 4) notes.push('The = at the end was missing. Some programs refuse that.')
  let bytes: Uint8Array
  try {
    bytes = Uint8Array.from(atob(cut ? bare.slice(0, -1) : bare), (c) => c.charCodeAt(0))
  } catch {
    return 'This Base64 can\'t be read.'
  }
  if (!bytes.length) return 'This is too short to be a file.'
  const found = wrap(bytes)
  if (found.ext === 'txt' && depth < 1) {
    const inner = new TextDecoder().decode(bytes).trim()
    if (/^(data:[\w/+.-]+;base64,)?[A-Za-z0-9+/\s]{40,}={0,2}$/.test(inner)) {
      const again = decode(inner, depth + 1)
      if (typeof again !== 'string' && again.ext !== 'txt' && again.ext !== 'bin') { again.notes.unshift('It was encoded twice. Encode the file only once.'); return again }
    }
  }
  if (cut) found.whole = false
  if (declared && found.ext !== 'bin' && declared !== found.type && !(declared === 'image/jpg' && found.type === 'image/jpeg')) notes.push(`The text says ${declared}, but the content is ${found.type}.`)
  return found
}

export const toBase64 = (bytes: Uint8Array) => {
  let out = ''
  for (let i = 0; i < bytes.length; i += 32766) out += btoa(String.fromCharCode(...bytes.subarray(i, i + 32766)))
  return out
}
