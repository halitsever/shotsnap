---
title: "Playwright vs Puppeteer: Speed Test and Code Converter"
titleTemplate: false
description: "Playwright vs Puppeteer, measured on the same page: start time, screenshots, browsers and languages. Paste Puppeteer code to get the Playwright version."
headline: "Playwright vs Puppeteer: which one to use"
date: "2026-11-28"
updated: "2026-12-31"
keyword: "playwright vs puppeteer"
faq: [{"q": "Is Playwright better than Puppeteer?", "a": "For tests, for Safari's engine and for Python, Java or .NET, yes. For a Node.js script that only needs Chrome, both do the job and Puppeteer is not slower."}, {"q": "Is Puppeteer still maintained?", "a": "Yes. Version 26.3.0 was the current one on npm on 31 December 2026, and puppeteer-core had 32 million downloads in the week before."}, {"q": "Is Playwright faster than Puppeteer?", "a": "It depends on the step. In a test on one Mac, Playwright started Chrome faster (0.2 against 0.36 seconds), Puppeteer opened a page and took a screenshot faster (0.09 against 0.15 seconds), and full-page screenshots took the same time."}, {"q": "How do I take a full-page screenshot in Playwright?", "a": "Call page.screenshot({ path: 'full.png', fullPage: true }), or run npx playwright screenshot --full-page followed by the URL and file name."}]
---

# Playwright vs Puppeteer: which one to use

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2026-12-31">31 December 2026</time></p>

<p class="lead">Use Playwright for tests, for Safari's engine, or if you write Python, Java or .NET. Stay with Puppeteer if you have a Node.js script that only needs Chrome and it works. Both drive a real browser, and much of the code is the same.</p>

| | Playwright | Puppeteer |
| --- | --- | --- |
| Made by | Microsoft | Google |
| Browsers | Chromium, Firefox, WebKit | Chrome, Firefox |
| Languages | JavaScript, Python, Java, .NET | JavaScript |
| Test runner | Included | Bring your own |
| Waits for elements | By itself | Only locators |
| Node.js | 20 or newer | 22.12 or newer |
| Downloads a week | 190 million | 12 million |

Versions 1.66.1 and 26.3.0, downloads from npm for 24 to 30 December 2026. Many projects use the smaller `-core` packages: 223 million for Playwright, 32 million for Puppeteer.

## Turn Puppeteer code into Playwright code

Paste a script. The tool changes what has a direct match and lists what you have to change yourself.

<ToPlaywright />

It was tested with a script of 34 lines that fills in a form, sets a cookie, waits for elements and takes a full-page picture. The original ran in Puppeteer 25.16 and the converted one in Playwright 1.65. Both printed the same results. The pictures had the same size and differed in 54 pixels, all in one list box.

Three differences are easy to miss:

- **`waitForSelector` waits for something else.** Puppeteer returns when the element exists. Playwright waits until you can see it. The tool adds `state: 'attached'` to keep the old behaviour.
- **`evaluate` takes one value.** `page.evaluate(fn, a, b)` stops with "Too many arguments". Pass `[a, b]` and read them inside the function.
- **There is no `setUserAgent` or `setRequestInterception`.** The user agent goes into `browser.newPage({ userAgent })`, and requests are handled with `page.route()`.

## Which one is faster?

Neither one wins every step. Both opened the same local page in the same Chrome 159, on one Mac:

| Step | Playwright | Puppeteer |
| --- | --- | --- |
| Start Chrome | 0.20 s | 0.36 s |
| Open a page, take a screenshot | 0.15 s | 0.09 s |
| Full page, 1280 x 4858 | 0.13 s | 0.13 s |

These are the middle values of 10 starts and 30 pages. A second run gave the same order. On a real site, loading the page takes far longer than any of this, so do not switch for speed.

## The same screenshot in both

**Puppeteer:**

```js
import puppeteer from 'puppeteer'

const browser = await puppeteer.launch()
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 720 })
await page.goto('https://en.wikipedia.org/wiki/Screenshot', { waitUntil: 'networkidle0' })
await page.screenshot({ path: 'full.png', fullPage: true })
await (await page.$('h1')).screenshot({ path: 'title.png' })
await browser.close()
```

**Playwright:**

```js
import { chromium } from 'playwright'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
await page.goto('https://en.wikipedia.org/wiki/Screenshot')
await page.screenshot({ path: 'full.png', fullPage: true })
await page.locator('h1').screenshot({ path: 'title.png' })
await browser.close()
```

Both full-page images came out 1280x4487 and both heading crops about 607x40 px.

## Screenshot options compared

| Need | Puppeteer | Playwright |
| --- | --- | --- |
| Viewport | `page.setViewport()` (default 800x600) | `viewport` option on the page or context (default 1280x720) |
| Full page | `fullPage: true` | `fullPage: true` |
| One element | `elementHandle.screenshot()` | `locator.screenshot()` |
| Region | `clip: { x, y, width, height }` | `clip: { x, y, width, height }` |
| JPEG and quality | `type: 'jpeg', quality: 80` | `type: 'jpeg', quality: 80` (or a `.jpg` path) |
| Transparent background | `omitBackground: true` | `omitBackground: true` |
| HTML string | `page.setContent(html)` | `page.setContent(html)` |
| Waiting | `waitUntil`, `waitForSelector` | Auto-waiting locators, `waitUntil` |
| WebP | `type: 'webp'` | `type: 'webp'` in 1.65 |

Playwright's `locator.screenshot()` waits for the element to be visible on its own; in Puppeteer you wait first with `waitForSelector`.

## Playwright's screenshot CLI

Playwright can take a screenshot without a script:

```bash
npx playwright screenshot --viewport-size=1280,720 --full-page https://en.wikipedia.org/wiki/Screenshot full.png
```

Other useful flags include `--wait-for-selector`, `--wait-for-timeout`, `--device "iPhone 11"`, `--color-scheme dark` and `--channel chrome` to use an installed Chrome. Puppeteer has no equivalent; the closest is Chrome's own `--headless --screenshot` flag, covered in [headless Chrome command-line screenshots](/blog/what-is-headless-chrome).

## Installing the browser

- `npm i puppeteer` downloads a Chrome for Testing build into a cache folder. `puppeteer-core` downloads nothing and needs `executablePath`.
- `npm i playwright` (or `@playwright/test`) then `npx playwright install chromium`. Playwright's docs say it uses a separate chromium headless shell for headless runs by default, and `npx playwright install --only-shell` skips the full Chromium download on CI.

Both add a browser of a few hundred megabytes to your machine or image. [chrome-headless-shell](/blog/chrome-headless-shell) explains the lighter headless build both can use.

## When neither is needed

For an occasional image of a public URL at a set size, [Shotsnap](/) skips the browser install and sends the URL to a hosted browser. The [Puppeteer comparison page](/puppeteer-screenshot) shows when each fits, and the endpoint behind it is free with a limit of 7 requests per 10 minutes per IP address, then HTTP 429. See the [free screenshot API](/free-screenshot-api/) page.

## FAQ

### Is Playwright better than Puppeteer?

For tests, for Safari's engine and for Python, Java or .NET, yes. For a Node.js script that only needs Chrome, both do the job and Puppeteer is not slower.

### Is Puppeteer still maintained?

Yes. Version 26.3.0 was the current one on npm on 31 December 2026, and puppeteer-core had 32 million downloads in the week before.

### Is Playwright faster than Puppeteer?

It depends on the step. In a test on one Mac, Playwright started Chrome faster (0.2 against 0.36 seconds), Puppeteer opened a page and took a screenshot faster (0.09 against 0.15 seconds), and full-page screenshots took the same time.

### How do I take a full-page screenshot in Playwright?

Call page.screenshot({ path: 'full.png', fullPage: true }), or run npx playwright screenshot --full-page followed by the URL and file name.

## Related posts

- [HTML to image in Node.js: three approaches](/blog/html-to-image-nodejs)
- [Selenium with headless Chrome: screenshots that work](/blog/selenium-headless-chrome-screenshot)
- [chrome-headless-shell: what it is and when to use it](/blog/chrome-headless-shell)
- [Choosing a Puppeteer waitUntil value before a screenshot](/blog/puppeteer-waituntil)
- [WebP vs PNG: see both sizes for your image and convert it](/blog/webp-vs-png)
- [All posts](/blog/)

<script setup>
import ToPlaywright from '../.vitepress/theme/ToPlaywright.vue'
</script>
