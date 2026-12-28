/** Finds out from the headers and body of a 429 answer when the next try makes sense. */
export interface Hint { source: string; at: number; kind: 'retry' | 'full' }
export interface Reading { hints: Hint[]; best: Hint | null; billing: boolean; text: string }

const UNITS: Record<string, number> = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000 }

/** "6m0s", "1.5s" or "20ms", the way OpenAI writes a wait. */
export function duration(value: string): number | null {
  if (!/^(?:\d+(?:\.\d+)?(?:ms|s|m|h|d))+$/.test(value)) return null
  let total = 0
  for (const [, n, unit] of value.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/g)) total += Number(n) * UNITS[unit]
  return total
}

/** Epoch seconds, epoch milliseconds, seconds to wait, a duration or a date. */
export function moment(value: string, now: number): number | null {
  const v = value.trim()
  if (/^\d+(?:\.\d+)?$/.test(v)) {
    const n = Number(v)
    return n > 1e12 ? n : n > 1e9 ? n * 1000 : now + n * 1000
  }
  const wait = duration(v)
  if (wait !== null) return now + wait
  const date = /\d{4}/.test(v) ? Date.parse(v) : NaN
  return Number.isNaN(date) ? null : date
}

export function readAnswer(input: string, pasted: number): Reading {
  const headers = new Map<string, string>()
  for (const line of input.split('\n')) {
    const m = /^[\s<"'-]*([a-z][a-z0-9-]*)["']?\s*:\s*["']?(.+?)["',]*\s*$/i.exec(line)
    if (m && !headers.has(m[1].toLowerCase())) headers.set(m[1].toLowerCase(), m[2])
  }
  /** The server counts from the moment it answered, not from the moment of the paste. */
  const sent = Date.parse(headers.get('date') ?? '')
  const start = Number.isNaN(sent) ? pasted : sent
  const hints: Hint[] = []
  const add = (source: string, at: number | null, kind: Hint['kind']) => { if (at !== null) hints.push({ source, at, kind }) }

  const ms = headers.get('retry-after-ms')
  if (ms && /^\d+(\.\d+)?$/.test(ms)) add('retry-after-ms', start + Number(ms), 'retry')
  const after = headers.get('retry-after')
  if (after) add('Retry-After', /^\d+$/.test(after) ? start + Number(after) * 1000 : moment(after, start), 'retry')
  /** The IETF draft called the seconds t until version 10 and w in version 12. */
  const draft = [...(headers.get('ratelimit') ?? '').matchAll(/;\s*[ra]=0\b[^,]*?;\s*[tw]=(\d+)/g)].map((m) => Number(m[1]))
  if (draft.length) add('RateLimit', start + Math.max(...draft) * 1000, 'retry')
  for (const [name, value] of headers) {
    if (!/reset/.test(name) || !/rate-?limit|priority/.test(name)) continue
    const left = headers.get(name.replace('reset', 'remaining'))
    if (left !== undefined && Number(left) > 0) continue
    /** OpenAI and Anthropic say with these when the whole limit is back, not when to retry. */
    const full = /^(anthropic-|x-ratelimit-reset-)/.test(name)
    add(name, moment(value, start), full ? 'full' : 'retry')
  }
  const order = ['retry-after-ms', 'Retry-After']
  const retry = hints.filter((h) => h.kind === 'retry')
  const best = order.map((n) => retry.find((h) => h.source === n)).find(Boolean) ?? retry.sort((a, b) => b.at - a.at)[0] ?? null
  const billing = /insufficient_quota|exceeded your current quota|billing|spend (cap|limit)|credit balance/i.test(input)
  return { hints, best, billing, text: input.trim() }
}
