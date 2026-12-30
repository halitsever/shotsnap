export type System = 'mac' | 'linux' | 'windows'
export type Output = 'png' | 'jpg' | 'webp' | 'pdf' | 'html'
export interface Settings { url: string; system: System; output: Output; size: string; retina: boolean; wait: boolean; transparent: boolean }

const BINARY: Record<System, string> = {
  mac: '"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"',
  linux: 'google-chrome',
  windows: '"C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"',
}

/** The address as one shell word: single quotes for sh, double quotes for cmd. */
function quote(text: string, system: System): string {
  return system === 'windows' ? `"${text.replace(/"/g, '%22')}"` : `'${text.replace(/'/g, `'\\''`)}'`
}

export function address(input: string): string {
  const text = input.trim().replace(/\s/g, '%20') || 'https://example.com'
  return /^[a-z][a-z\d+.-]*:/i.test(text) && !/^[\w.-]+:\d+(\/|$)/.test(text) ? text : `${/^(localhost|127\.)/.test(text) ? 'http' : 'https'}://${text}`
}

/** "1280 x 720" or "1280,720" to "1280,720", null when it is not a size. */
export function windowSize(input: string): string | null {
  const m = /^\s*(\d{1,5})\s*[x×,*\s]\s*(\d{1,5})\s*$/i.exec(input)
  return m && +m[1] > 0 && +m[2] > 0 ? `${+m[1]},${+m[2]}` : null
}

export function command(s: Settings): string {
  const parts = [BINARY[s.system], '--headless']
  const image = s.output !== 'pdf' && s.output !== 'html'
  if (image) {
    parts.push(`--screenshot=shot.${s.output}`, `--window-size=${windowSize(s.size) ?? '1280,720'}`, '--hide-scrollbars')
    if (s.retina) parts.push('--force-device-scale-factor=2')
    if (s.transparent && s.output !== 'jpg') parts.push('--default-background-color=00000000')
  }
  if (s.output === 'pdf') parts.push('--print-to-pdf=page.pdf', '--no-pdf-header-footer')
  if (s.output === 'html') parts.push('--dump-dom')
  if (s.wait) parts.push('--virtual-time-budget=5000')
  parts.push(quote(address(s.url), s.system))
  if (s.output === 'html') parts.push('> page.html')
  return parts.join(' ')
}
