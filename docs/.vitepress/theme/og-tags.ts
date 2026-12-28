export type Fields = { title: string; description: string; url: string; image: string; alt: string; type: string; site: string }
export type Note = { tone: 'bad' | 'warn'; text: string }

export const empty = (): Fields => ({ title: '', description: '', url: '', image: '', alt: '', type: 'website', site: '' })

const attribute = (value: string) => value.trim().replace(/\s+/g, ' ').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export function write(f: Fields, size?: { width: number; height: number }): string {
  const line = (name: string, value: string, key = 'property') => (value.trim() ? `<meta ${key}="${name}" content="${attribute(value)}" />` : '')
  return [
    line('og:title', f.title),
    line('og:description', f.description),
    line('og:type', f.type),
    line('og:url', f.url),
    line('og:site_name', f.site),
    line('og:image', f.image),
    f.image.trim() && size ? line('og:image:width', String(size.width)) : '',
    f.image.trim() && size ? line('og:image:height', String(size.height)) : '',
    f.image.trim() ? line('og:image:alt', f.alt) : '',
    f.image.trim() ? line('twitter:card', 'summary_large_image', 'name') : '',
  ]
    .filter(Boolean)
    .join('\n')
}

const absolute = (value: string) => /^https?:\/\/[^\s/]+/i.test(value.trim())

export function problems(f: Fields): Note[] {
  const out: Note[] = []
  const bad = (text: string) => out.push({ tone: 'bad', text })
  const warn = (text: string) => out.push({ tone: 'warn', text })
  if (!f.title.trim()) bad('og:title is missing. It is one of the four required tags.')
  if (!f.image.trim()) bad('og:image is missing, so the preview has no picture of your choice.')
  else if (!absolute(f.image)) bad('og:image has to be a full address that starts with https://.')
  if (!f.url.trim()) bad('og:url is missing. It is one of the four required tags.')
  else if (!absolute(f.url)) bad('og:url has to be a full address that starts with https://.')
  if (!f.type.trim()) warn('og:type is missing. Use website, or article for a post.')
  if (!f.description.trim()) warn('og:description is missing. It is optional, but recommended.')
  if (f.image.trim() && !f.alt.trim()) warn('og:image:alt is missing. The protocol asks for it on every page with an og:image.')
  return out
}

/** Reads the tags from the source of a page. `parse` is DOMParser in the browser. */
export function read(html: string, parse: (html: string) => Document): { fields: Fields; notes: Note[]; found: number } {
  const doc = parse(html)
  const metas = [...doc.querySelectorAll('meta')]
  const notes: Note[] = []
  let found = 0
  const get = (name: string) => {
    const same = metas.filter((m) => (m.getAttribute('property') ?? m.getAttribute('name') ?? '').trim().toLowerCase() === name)
    if (!same.length) return ''
    found++
    if (same[0].getAttribute('property') === null) notes.push({ tone: 'warn', text: `${name} is written with name=. The protocol uses property=.` })
    if (same.length > 1 && name !== 'og:image' && name !== 'og:image:alt') notes.push({ tone: 'warn', text: `${name} is there ${same.length} times. The first one counts.` })
    return same[0].getAttribute('content') ?? ''
  }
  const fields = {
    title: get('og:title'),
    description: get('og:description'),
    url: get('og:url'),
    image: get('og:image') || get('og:image:url'),
    alt: get('og:image:alt'),
    type: get('og:type'),
    site: get('og:site_name'),
  }
  return { fields, notes: [...problems(fields), ...notes], found }
}
