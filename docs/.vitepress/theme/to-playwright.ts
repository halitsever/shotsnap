/** Rewrites Puppeteer code for the Playwright library, and lists what needs a person. */

export type Converted = { code: string; changes: number; notes: string[] }

type Call = { start: number; open: number; end: number; args: string[] }

/** Where the string, template or comment that starts at i ends. Returns i when none starts there. */
function skip(s: string, i: number): number {
  const c = s[i]
  if (c === '/' && s[i + 1] === '/') {
    const n = s.indexOf('\n', i)
    return n < 0 ? s.length : n
  }
  if (c === '/' && s[i + 1] === '*') {
    const n = s.indexOf('*/', i + 2)
    return n < 0 ? s.length : n + 2
  }
  if (c === '"' || c === "'" || c === '`') {
    let j = i + 1
    while (j < s.length && s[j] !== c) j += s[j] === '\\' ? 2 : 1
    return j + 1
  }
  return i
}

/** Reads the arguments of a call whose opening bracket is at `open`. */
function readArgs(s: string, open: number): { args: string[]; end: number } | null {
  const args: string[] = []
  let depth = 0
  let from = open + 1
  for (let i = open; i < s.length; i++) {
    const next = skip(s, i)
    if (next > i) {
      i = next - 1
      continue
    }
    if ('([{'.includes(s[i])) depth++
    else if (')]}'.includes(s[i])) {
      depth--
      if (!depth) {
        const last = s.slice(from, i)
        if (last.trim()) args.push(last.trim())
        return { args, end: i + 1 }
      }
    } else if (s[i] === ',' && depth === 1) {
      args.push(s.slice(from, i).trim())
      from = i + 1
    }
  }
  return null
}

/** Every position that is code, so words inside strings and comments stay as they are. */
function codeMask(s: string): Uint8Array {
  const mask = new Uint8Array(s.length).fill(1)
  for (let i = 0; i < s.length; i++) {
    const next = skip(s, i)
    if (next > i) {
      mask.fill(0, i, Math.min(next, s.length))
      i = next - 1
    }
  }
  return mask
}

const HAND: [RegExp, string][] = [
  [/\bpuppeteer-extra\b/, 'puppeteer-extra and its plugins are for Puppeteer. Remove them, or look for a Playwright version of each plugin.'],
  [/\.setUserAgent\s*\(/, 'page.setUserAgent does not exist. Pass userAgent when you make the page: browser.newPage({ userAgent: "..." }).'],
  [/\.authenticate\s*\(/, 'page.authenticate does not exist. Pass httpCredentials: browser.newPage({ httpCredentials: { username, password } }).'],
  [/\.setRequestInterception\s*\(/, 'Request interception works differently. Replace setRequestInterception and the "request" handler with page.route("**/*", route => route.abort()) or route.continue().'],
  [/\.emulate\s*\(/, 'page.emulate does not exist. Use a device when you make the page: browser.newPage({ ...devices["iPhone 15"] }).'],
  [/\.emulateMediaFeatures\s*\(/, 'page.emulateMediaFeatures becomes page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" }).'],
  [/\.emulateTimezone\s*\(/, 'page.emulateTimezone does not exist. Pass timezoneId when you make the page.'],
  [/\.setGeolocation\s*\(/, 'Set the location on the context, with permission: context.grantPermissions(["geolocation"]) and context.setGeolocation(...).'],
  [/\.setJavaScriptEnabled\s*\(/, 'page.setJavaScriptEnabled does not exist. Pass javaScriptEnabled: false when you make the page.'],
  [/\.setOfflineMode\s*\(/, 'page.setOfflineMode becomes page.context().setOffline(true).'],
  [/\.setCacheEnabled\s*\(/, 'page.setCacheEnabled does not exist. Each new context starts with an empty cache.'],
  [/\.(?:metrics|createPDFStream)\s*\(/, 'metrics and createPDFStream have no method of the same name in Playwright.'],
  [/\.tracing\.(?:start|stop)\s*\(/, 'page.tracing records a Chrome trace. In Playwright that is browser.startTracing(page) and browser.stopTracing().'],
  [/\.coverage\.stop\w*\s*\(/, 'page.coverage works in Chromium only, and its results have another shape.'],
  [/\bencoding\s*:\s*['"]base64['"]/, 'screenshot has no encoding option. It returns a Buffer: use (await page.screenshot()).toString("base64").'],
  [/\b(?:captureBeyondViewport|optimizeForSpeed|fromSurface)\s*:/, 'captureBeyondViewport, optimizeForSpeed and fromSurface are Puppeteer options. Remove them.'],
  [/\bdefaultViewport\s*:/, 'defaultViewport is a Puppeteer launch option. Pass viewport to browser.newPage() instead.'],
  [/\buserDataDir\s*:/, 'For a saved profile use chromium.launchPersistentContext(userDataDir, options). It returns a context, not a browser.'],
  [/\bmouse\.wheel\s*\(\s*\{/, 'mouse.wheel takes two numbers: page.mouse.wheel(0, 500).'],
  [/::-p-|['"`](?:aria|pierce|text)\/|>>>/, 'Puppeteer selectors such as ::-p-text(), aria/ and text/ do not work. Use page.getByText() and page.getByRole().'],
  [/\.waitForFrame\s*\(/, 'page.waitForFrame does not exist. page.frameLocator(selector) waits by itself.'],
  [/\.waitForFileChooser\s*\(/, 'waitForFileChooser becomes page.waitForEvent("filechooser"). For a file input, locator.setInputFiles(path) is shorter.'],
  [/\bbrowser\.pages\s*\(/, 'browser.pages() does not exist. Pages belong to a context: browser.contexts()[0].pages().'],
  [/\.Locator\.race\b|\.setEnsureElementIsInTheViewport\b/, 'Puppeteer locators have methods that Playwright does not. Rewrite these with page.locator().'],
]

export function toPlaywright(source: string): Converted {
  let s = source.replace(/\r\n?/g, '\n')
  let changes = 0
  const notes = new Set<string>()
  if (!s.trim()) return { code: '', changes, notes: [] }

  const code = codeMask(s)
  for (const [pattern, note] of HAND) {
    for (const m of s.matchAll(new RegExp(pattern.source, 'g'))) {
      // Options with a string value and selectors sit partly in strings, so only comments are left out.
      const line = s.slice(s.lastIndexOf('\n', m.index) + 1, m.index)
      if (/^\s*(?:\/\/|\*)/.test(line)) continue
      if (/^\\[.b]/.test(pattern.source) && !code[m.index!] && !pattern.source.includes('extra') && !pattern.source.includes('::-p')) continue
      notes.add(note)
      break
    }
  }

  /** Runs a plain replacement on code only. */
  const swap = (pattern: RegExp, to: string | ((...m: string[]) => string)) => {
    const mask = codeMask(s)
    s = s.replace(pattern, (...m) => {
      const at = m.find((x) => typeof x === 'number') as unknown as number
      if (!mask[at]) return m[0]
      const out = typeof to === 'string' ? m[0].replace(new RegExp(pattern.source), to) : to(...(m as string[]))
      if (out !== m[0]) changes++
      return out
    })
  }

  /** Rewrites calls. `name` must match up to the opening bracket. */
  const calls = (name: RegExp, make: (args: string[], head: string) => string | null) => {
    let from = 0
    for (;;) {
      const mask = codeMask(s)
      const re = new RegExp(name.source + '\\s*\\(', 'g')
      re.lastIndex = from
      let m = re.exec(s)
      while (m && !mask[m.index]) m = re.exec(s)
      if (!m) return
      const call: Call = { start: m.index, open: m.index + m[0].length - 1, end: 0, args: [] }
      const read = readArgs(s, call.open)
      from = call.open + 1
      if (!read) continue
      const out = make(read.args, m[0].slice(0, -1).trimEnd())
      const old = s.slice(call.start, read.end)
      if (out === null || out === old) continue
      s = s.slice(0, call.start) + out + s.slice(read.end)
      from = call.start + out.length
      changes++
    }
  }

  // Which browser
  const firefox = /\b(?:browser|product)\s*:\s*['"]firefox['"]/.test(s)
  const engine = firefox ? 'firefox' : 'chromium'
  const pkg = (name: string) => (name.includes('core') ? 'playwright-core' : 'playwright')
  s = s.replace(/import\s+(?:\*\s+as\s+)?(\w+)\s+from\s+(['"])(puppeteer(?:-core)?)\2/g, (_, id, q, name) => {
    changes++
    return id === 'puppeteer' ? `import { ${engine} } from ${q}${pkg(name)}${q}` : `import { ${engine} as ${id} } from ${q}${pkg(name)}${q}`
  })
  s = s.replace(/(const|let|var)\s+(\w+)\s*=\s*require\(\s*(['"])(puppeteer(?:-core)?)\3\s*\)/g, (_, kind, id, q, name) => {
    changes++
    return `${kind} { ${id === 'puppeteer' ? engine : `${engine}: ${id}`} } = require(${q}${pkg(name)}${q})`
  })
  swap(/\bpuppeteer\.(launch|executablePath)\b/g, `${engine}.$1`)
  calls(/\bpuppeteer\.connect/, (args) => {
    const m = /^\{\s*browserWSEndpoint\s*(?::\s*([\s\S]+?))?\s*,?\s*\}$/.exec(args[0] || '')
    if (!m) {
      notes.add('puppeteer.connect becomes chromium.connectOverCDP(address). Only the address is passed first, not an object.')
      return null
    }
    return `chromium.connectOverCDP(${m[1] || 'browserWSEndpoint'})`
  })
  calls(new RegExp(`\\b${engine}\\.launch`), (args, head) => {
    if (!args[0]) return null
    const next = args[0]
      .replace(/\b(?:browser|product)\s*:\s*['"](?:chrome|firefox)['"]\s*,?\s*/, '')
      .replace(/\bheadless\s*:\s*['"](?:new|shell)['"]/, 'headless: true')
    if (next === args[0]) return null
    return /^\{\s*\}$/.test(next) ? `${head}()` : `${head}(${next})`
  })

  // Contexts and pages
  swap(/\.(?:createIncognitoBrowserContext|createBrowserContext)\b/g, '.newContext')
  calls(/\.setViewport/, (args) => {
    const a = args[0] || ''
    if (!a.startsWith('{')) {
      notes.add('setViewportSize takes only width and height. Check the object you pass to it.')
      return `.setViewportSize(${a})`
    }
    const extra = ['deviceScaleFactor', 'isMobile', 'hasTouch', 'isLandscape'].filter((k) => new RegExp(`\\b${k}\\b`).test(a))
    if (extra.length) notes.add(`setViewportSize takes only width and height. Pass ${extra.filter((k) => k !== 'isLandscape').join(', ') || 'the rest'} to browser.newPage({ ... }) instead.`)
    const inner = readArgs(a, 0)?.args.filter((x) => /^(?:width|height|\.\.\.)/.test(x)) || []
    return `.setViewportSize({ ${inner.join(', ')} })`
  })
  calls(/\.evaluateOnNewDocument/, (args) => {
    if (args.length > 2) notes.add('addInitScript takes one argument for the function. Put several values in one object.')
    return `.addInitScript(${args.join(', ')})`
  })
  calls(/\.emulateMediaType/, (args) => `.emulateMedia({ media: ${args[0] || 'null'} })`)
  calls(/\b(\w+)\.(?:target\(\)\.)?createCDPSession/, (_, head) => {
    const page = head.split('.')[0]
    return `${page}.context().newCDPSession(${page})`
  })
  calls(/\.setCookie/, (args) => `.context().addCookies([${args.join(', ')}])`)
  calls(/\bpage\.cookies/, (args) => `page.context().cookies(${args.length > 1 ? `[${args.join(', ')}]` : args.join('')})`)
  calls(/\.deleteCookie/, (args) => `.context().clearCookies(${args[0] || ''})`)

  // Waiting
  {
    const before = s
    s = s.replace(/\[\s*(?:['"][a-z0-9]+['"]\s*,?\s*)*\]/g, (list, at) => {
      if (!/waitUntil\s*:\s*$/.test(s.slice(0, at))) return list
      const all = list.match(/networkidle|domcontentloaded|load/g) || ['load']
      changes++
      return `'${all.includes('networkidle') ? 'networkidle' : all.includes('load') ? 'load' : 'domcontentloaded'}'`
    })
    s = s.replace(/(['"])networkidle[02]\1/g, (_, q) => {
      changes++
      return `${q}networkidle${q}`
    })
    if (/networkidle/.test(s) || before !== s) {
      if (/networkidle2/.test(source)) notes.add('Playwright has one networkidle: no requests for 500 ms, like networkidle0. A page that keeps two connections open never gets there, so wait for an element instead.')
    }
  }
  calls(/\.waitForNetworkIdle/, () => ".waitForLoadState('networkidle')")
  calls(/\.waitForSelector/, (args) => {
    const o = args[1]
    if (!o) return `.waitForSelector(${args[0]}, { state: 'attached' })`
    if (!o.startsWith('{')) notes.add("waitForSelector has other options: visible: true becomes state: 'visible', and hidden: true becomes state: 'hidden'.")
    if (/\bstate\s*:/.test(o) || !o.startsWith('{')) return null
    if (/\bvisible\s*:\s*true/.test(o)) return `.waitForSelector(${args[0]}, ${o.replace(/\bvisible\s*:\s*true/, "state: 'visible'")})`
    if (/\bhidden\s*:\s*true/.test(o)) return `.waitForSelector(${args[0]}, ${o.replace(/\bhidden\s*:\s*true/, "state: 'hidden'")})`
    return `.waitForSelector(${args[0]}, ${o.replace(/^\{\s*/, "{ state: 'attached', ").replace(/,\s*\}$/, ' }')})`
  })
  calls(/\.waitForXPath/, (args) => `.waitForSelector(${['`xpath=${' + args[0] + '}`', ...args.slice(1)].join(', ')})`)
  calls(/\.waitForFunction/, (args) => {
    if (args.length === 2 && args[1].startsWith('{')) return `.waitForFunction(${args[0]}, undefined, ${args[1]})`
    if (args.length > 3) notes.add('waitForFunction passes one argument to the function. Put several values in one object.')
    if (args.length > 2) return `.waitForFunction(${args[0]}, ${args[2]}, ${args[1]})`
    return null
  })

  // Elements and input
  s = s.replace(/(['"`])xpath\//g, (_, q) => {
    changes++
    return `${q}xpath=`
  })
  calls(/\.\$x/, (args) => '.$$(`xpath=${' + args[0] + '}`)')
  calls(/\bpage\.type/, (args) => `page.locator(${args[0]}).pressSequentially(${args.slice(1).join(', ')})`)
  calls(/\bpage\.select/, (args) => `page.selectOption(${args[0]}, ${args.length > 2 ? `[${args.slice(1).join(', ')}]` : args[1] || '[]'})`)
  calls(/\.uploadFile/, (args) => `.setInputFiles(${args.length > 1 ? `[${args.join(', ')}]` : args.join('')})`)
  calls(/\.(?:evaluate|evaluateHandle)/, (args, head) => {
    if (args.length > 2) notes.add(`${head.slice(1)} passes one argument to the function. Put several values in one array or object.`)
    return null
  })
  calls(/\.\$\$?eval/, (args, head) => {
    if (args.length > 3) notes.add(`${head.slice(1)} passes one argument after the element. Put several values in one array or object.`)
    return null
  })

  // Backtick strings made from a plain quoted path read better joined up.
  s = s.replace(/`xpath=\$\{(['"])([^'"`$\\]*)\1\}`/g, "'xpath=$2'").replace(/`xpath=\$\{(['"])((?:(?!\1)[^`$\\])*)\1\}`/g, '`xpath=$2`')

  if (/\bpuppeteer\b/.test(s.split('\n').filter((l) => !/^\s*(?:\/\/|\*)/.test(l)).join('\n')) && !/puppeteer-extra/.test(s)) notes.add('The word puppeteer is still in the code. Look at those lines yourself.')
  return { code: s, changes, notes: [...notes] }
}
