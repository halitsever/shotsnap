export interface Options {
  width: number
  /** 0 fits the height to the content. */
  height: number
  scale: number
  type: 'png' | 'jpeg'
  white: boolean
}
export interface Result {
  blob: Blob
  width: number
  height: number
  /** Addresses that could not be put into the image. */
  missing: string[]
  scripts: boolean
}

const MAX_SIDE = 16384
const MAX_FILES = 60

async function dataUrl(address: string): Promise<string> {
  const res = await fetch(address, { mode: 'cors', credentials: 'omit' })
  if (!res.ok) throw new Error(String(res.status))
  const blob = await res.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/** An SVG image cannot load anything, so every file it needs has to be inside it. */
async function inline(doc: Document): Promise<string[]> {
  const missing = new Set<string>()
  let left = MAX_FILES
  const load = async (address: string): Promise<string | null> => {
    if (address.startsWith('data:') || address.startsWith('#')) return address
    if (!/^https?:\/\//i.test(address) || left-- <= 0) {
      missing.add(address)
      return null
    }
    try {
      return await dataUrl(address)
    } catch {
      missing.add(address)
      return null
    }
  }
  const css = async (text: string, base?: string): Promise<string> => {
    const found = new Map<string, string>()
    for (const m of text.matchAll(/url\(\s*(["']?)(.*?)\1\s*\)/g)) found.set(m[0], m[2])
    const pairs = await Promise.all([...found].map(async ([whole, raw]) => {
      const address = base && !/^(data:|#)/.test(raw) ? new URL(raw, base).href : raw
      return [whole, await load(address)] as const
    }))
    for (const [whole, data] of pairs) text = text.split(whole).join(data ? `url("${data}")` : 'none')
    return text
  }

  await Promise.all([...doc.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"]')].map(async (link) => {
    const address = link.getAttribute('href') ?? ''
    try {
      if (!/^https?:\/\//i.test(address)) throw new Error('relative')
      const res = await fetch(address, { credentials: 'omit' })
      if (!res.ok) throw new Error(String(res.status))
      const style = doc.createElement('style')
      style.textContent = await css(await res.text(), address)
      link.replaceWith(style)
    } catch {
      missing.add(address)
      link.remove()
    }
  }))
  await Promise.all([...doc.querySelectorAll('style')].map(async (s) => { s.textContent = await css(s.textContent ?? '') }))
  await Promise.all([...doc.querySelectorAll<HTMLElement>('[style*="url("]')].map(async (el) => el.setAttribute('style', await css(el.getAttribute('style') ?? ''))))
  await Promise.all([...doc.querySelectorAll('img')].map(async (img) => {
    img.removeAttribute('srcset')
    img.removeAttribute('loading')
    const data = await load(img.getAttribute('src') ?? '')
    if (data) img.setAttribute('src', data)
    else img.removeAttribute('src')
  }))
  return [...missing].filter(Boolean)
}

/** Lays the page out in a frame that cannot run scripts, to find the height of the content. */
function contentHeight(doc: Document, width: number): Promise<number> {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-same-origin')
    frame.setAttribute('aria-hidden', 'true')
    frame.tabIndex = -1
    frame.style.cssText = `position:fixed;left:-99999px;top:0;width:${width}px;height:10px;border:0;visibility:hidden`
    frame.onload = async () => {
      const inner = frame.contentDocument!
      await inner.fonts?.ready
      const height = Math.max(inner.documentElement.getBoundingClientRect().height, inner.documentElement.scrollHeight)
      frame.remove()
      resolve(Math.max(1, Math.ceil(height)))
    }
    frame.srcdoc = `<!doctype html>${doc.documentElement.outerHTML}`
    document.body.append(frame)
  })
}

export async function toImage(html: string, o: Options): Promise<Result> {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const scripts = !!doc.querySelector('script')
  doc.querySelectorAll('script, noscript, iframe, object, embed, base, meta').forEach((el) => el.remove())
  const comments = doc.createTreeWalker(doc, NodeFilter.SHOW_COMMENT)
  const old: Node[] = []
  while (comments.nextNode()) old.push(comments.currentNode)
  old.forEach((n) => n.parentNode?.removeChild(n))
  // Names such as @click are fine in HTML and break the XML inside an SVG.
  for (const el of doc.querySelectorAll('*')) {
    for (const a of [...el.attributes]) if (!/^[a-z_][\w.-]*(:[a-z_][\w.-]*)?$/i.test(a.name) || /^on/i.test(a.name)) el.removeAttribute(a.name)
  }
  const missing = await inline(doc)
  const height = o.height || (await contentHeight(doc, o.width))
  if (Math.max(o.width, height) * o.scale > MAX_SIDE) throw new Error(`The image would be ${o.width * o.scale} x ${height * o.scale} pixels. Browsers stop at about ${MAX_SIDE} on a side. Pick a smaller scale.`)

  const xml = new XMLSerializer().serializeToString(doc.documentElement).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${o.width}" height="${height}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`
  const img = new Image()
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  try {
    await img.decode()
  } catch {
    throw new Error('The browser could not draw this HTML. Look for a tag that is not closed.')
  }
  const canvas = document.createElement('canvas')
  canvas.width = o.width * o.scale
  canvas.height = height * o.scale
  const ctx = canvas.getContext('2d')!
  if (o.white || o.type === 'jpeg') {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.scale(o.scale, o.scale)
  ctx.drawImage(img, 0, 0)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, `image/${o.type}`, 0.92))
  if (!blob) throw new Error('The browser could not save the image. Try a smaller scale.')
  return { blob, width: canvas.width, height: canvas.height, missing, scripts }
}
