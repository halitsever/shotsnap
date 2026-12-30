/**
 * When Chrome 159 reported each event on a local test page, in ms after the navigation started (median of 3 runs, 30 December 2026).
 * Key letters: i = image that takes 1.5 s, d = data fetched after load that takes 2.5 s, p = polling every 300 ms, s = a stream that stays open.
 * Values: domcontentloaded, load, networkidle2, networkidle0, data on the page. null = never within 7 s, or not on the page.
 */
const RUNS: Record<string, (number | null)[]> = {
  '': [6, 6, 767, 767, null],
  i: [8, 1440, 778, 2443, null],
  d: [6, 6, 778, 3781, 2662],
  id: [5, 1434, 775, 5041, 4174],
  p: [3, 4, 532, null, null],
  ip: [8, 1442, 540, null, null],
  dp: [3, 3, 541, null, 2679],
  idp: [3, 1451, 549, null, 4173],
  s: [7, 7, 786, null, null],
  is: [10, 1452, 779, null, null],
  ds: [17, 17, 787, null, 2663],
  ids: [10, 1442, 757, null, 4176],
  ps: [9, 10, 543, null, null],
  ips: [6, 1436, 532, null, null],
  dps: [5, 5, 2933, null, 2662],
  idps: [7, 1435, 533, null, 4165],
}
export const EVENTS = ['domcontentloaded', 'load', 'networkidle2', 'networkidle0'] as const
export interface Page { image: boolean; data: boolean; poll: boolean; stream: boolean }
export interface Row { name: string; ms: number | null; missing: string[] }

export function rows(page: Page): Row[] {
  const key = (page.image ? 'i' : '') + (page.data ? 'd' : '') + (page.poll ? 'p' : '') + (page.stream ? 's' : '')
  const run = RUNS[key]
  return EVENTS.map((name, i) => {
    const ms = run[i]
    const missing: string[] = []
    if (ms !== null && page.image && ms < run[1]!) missing.push('image')
    if (ms !== null && page.data && ms < run[4]!) missing.push('data')
    return { name, ms, missing }
  })
}

export function code(page: Page): string {
  const goto = "await page.goto(url, { waitUntil: 'load' })"
  return page.data ? `${goto}\nawait page.waitForSelector('.price', { visible: true })` : goto
}
