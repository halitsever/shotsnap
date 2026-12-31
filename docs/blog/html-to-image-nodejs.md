---
title: "HTML to PNG: Convert Online, in Chrome or in Node.js"
titleTemplate: false
description: "Paste HTML and download it as a PNG or JPG, in your browser. Then the same job with Chrome DevTools, html-to-image, Puppeteer, Playwright or node-html-to-image."
headline: "Convert HTML to a PNG or JPG image, here or with Node.js"
date: "2026-11-28"
updated: "2026-12-31"
keyword: "html to png"
faq: [{"q": "How do I convert an HTML file to PNG?", "a": "Open the file in Chrome, open DevTools, press Ctrl+Shift+P (Cmd+Shift+P on a Mac) and run Capture full size screenshot. Chrome saves a PNG."}, {"q": "How do I convert HTML to an image in Node.js?", "a": "Load the HTML into headless Chrome with Puppeteer or Playwright using page.setContent, then call page.screenshot. Browser libraries such as html2canvas need a DOM and do not run in Node.js on their own."}, {"q": "Can Shotsnap render an HTML string?", "a": "No. Shotsnap captures public URLs. For HTML strings, use a headless browser with setContent."}]
---

# Convert HTML to a PNG or JPG image, here or with Node.js

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2026-12-31">31 December 2026</time></p>

<p class="lead">For a single image, paste your HTML below and download the PNG. For code, there are three ways: a browser library redraws the DOM on a canvas, a headless browser renders the page for real, and a hosted service renders a public URL for you.</p>

## Convert HTML to PNG here

<HtmlToPng />

Images, stylesheets and web fonts are included when their address starts with `https://` and their site allows other pages to read them. Google Fonts does. We tested the converter in Chrome.

## Save HTML as PNG with Chrome alone

Chrome can do this without any tool, and it runs the page's JavaScript:

1. Open the page, or drag your `.html` file into a tab.
2. Open DevTools with F12, or Cmd+Option+I on a Mac.
3. Press Ctrl+Shift+P, or Cmd+Shift+P, and type `screenshot`.
4. Choose **Capture full size screenshot** for the whole page. For one element, select it in the Elements panel first and choose **Capture node screenshot**.

The PNG lands in your downloads folder. To do it from a terminal, see [headless Chrome screenshots](/blog/what-is-headless-chrome).

## 1. In the browser: html-to-image and html2canvas

These libraries run in the visitor's browser and turn a DOM node into an image.

[html-to-image](https://github.com/bubkoo/html-to-image) clones the node, copies the computed styles, inlines fonts and images as data URLs, wraps the result in an SVG `<foreignObject>` and draws it on a canvas:

```js
import { toPng } from 'html-to-image'

const dataUrl = await toPng(document.getElementById('card'))
```

It also has `toJpeg`, `toBlob`, `toSvg`, `toCanvas` and `toPixelData`.

[html2canvas](https://html2canvas.hertzen.com) reads the DOM and styles and paints them on a canvas itself. Its README says the result "may not be 100% accurate" because it does not take a real screenshot, that some CSS properties are not supported, that cross-origin content needs a proxy, and that it is "not suitable to be used in nodejs".

```js
const canvas = await html2canvas(document.body)
```

Use these for "download this chart" or "save this card" buttons. They do not work in Node.js on their own, since there is no DOM to read.

## 2. In Node.js: a headless browser

For server-side rendering of an HTML string, load it into headless Chrome and take a screenshot. With Puppeteer:

```js
import puppeteer from 'puppeteer'

const browser = await puppeteer.launch()
const page = await browser.newPage()
await page.setViewport({ width: 1200, height: 630 })
await page.setContent('<h1 style="font: 64px sans-serif">Hello</h1>')
await page.screenshot({ path: 'card.png' })
await browser.close()
```

The same in Playwright:

```js
import { chromium } from 'playwright'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
await page.setContent('<h1 style="font: 64px sans-serif">Hello</h1>')
await page.screenshot({ path: 'card.png' })
await browser.close()
```

We ran both on 28 November 2026 (puppeteer-core 25.19.0, Playwright 1.65.1, Chrome 157). Without `setViewport`, Puppeteer's page is 800x600. This is the accurate option: the image is what Chrome draws, with real fonts, CSS grid, SVG and web fonts. The cost is a browser on the server, a few hundred megabytes and its memory. [What is headless Chrome](/blog/what-is-headless-chrome) explains what you install.

Use `page.setContent` for HTML strings and `page.goto` for URLs. Remote images and fonts in the HTML still load over the network, so wait before the screenshot. In Playwright, pass `{ waitUntil: 'networkidle' }` to `setContent`. In Puppeteer, pass `{ waitUntil: 'load' }` and then run `await page.evaluate(() => document.fonts.ready)`. Its types [do not allow `networkidle0` for `setContent`](/blog/puppeteer-waituntil).

### node-html-to-image

[node-html-to-image](https://github.com/frinyvonnick/node-html-to-image) wraps Puppeteer, so you pass a string and get a file:

```js
import nodeHtmlToImage from 'node-html-to-image'

await nodeHtmlToImage({ output: './card.png', html: '<html><body>Hello</body></html>' })
```

It fills Handlebars templates too, which suits receipts and badges. Version 6.2.0 depends on Puppeteer 25, so it still downloads a browser.

### sharp does not render HTML

sharp turns SVG into PNG without a browser, which is tempting for a receipt. It cannot draw HTML: we put a `<div>` inside an SVG `<foreignObject>`, and sharp 0.33.2 left that area empty without an error. Draw the receipt with SVG `<text>` and `<rect>`, or use a browser.

## 3. A hosted URL screenshot

If the HTML is already a public web page, a hosted service can render it and send back the image. With [Shotsnap](/):

```js
import { takeScreenshot } from 'shotsnap'

const png = await takeScreenshot({ pageUrl: 'https://example.com', screenWidth: 1200, screenHeight: 630 })
```

There is no browser on your side. Shotsnap renders **URLs, not HTML strings**: it cannot take a snippet you built in memory, only a page reachable on the public internet. The endpoint behind it is free with a limit of 7 requests per 10 minutes per IP address, then HTTP 429; the [free screenshot API](/free-screenshot-api/) page has the details.

## Which one to pick

| You have | Use |
| --- | --- |
| A DOM node in the user's browser | html-to-image |
| An HTML string or template on the server | Puppeteer or Playwright with `setContent` |
| A public URL, low volume, no browser wanted | A hosted URL screenshot such as Shotsnap |
| A public URL at volume, or pages behind a login | Your own headless browser |

For social cards (Open Graph images) generated from templates, the second option is the usual choice, and on serverless platforms the browser's size becomes the main problem; see [screenshots on AWS Lambda](/blog/screenshots-aws-lambda).

## FAQ

### How do I convert an HTML file to PNG?

Open the file in Chrome, open DevTools, press Ctrl+Shift+P (Cmd+Shift+P on a Mac) and run Capture full size screenshot. Chrome saves a PNG.

### How do I convert HTML to an image in Node.js?

Load the HTML into headless Chrome with Puppeteer or Playwright using page.setContent, then call page.screenshot. Browser libraries such as html2canvas need a DOM and do not run in Node.js on their own.

### Can Shotsnap render an HTML string?

No. Shotsnap captures public URLs. For HTML strings, use a headless browser with setContent.

## Related posts

- [Headless Chrome from the command line: screenshots, PDF and HTML](/blog/what-is-headless-chrome)
- [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots)
- [Website screenshots on AWS Lambda without bundling Chrome](/blog/screenshots-aws-lambda)
- [Generating Open Graph images from HTML with a headless browser](/blog/og-image-generator)
- [All posts](/blog/)

<script setup>
import HtmlToPng from '../.vitepress/theme/HtmlToPng.vue'
</script>
