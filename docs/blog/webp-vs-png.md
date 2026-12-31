---
title: "WebP vs PNG: Compare and Convert Your Own Image"
titleTemplate: false
description: "Drop in an image to see its size as PNG, WebP and JPG, and save the one you want. With measured screenshots, and when PNG is still the better choice."
headline: "WebP vs PNG: see both sizes for your image and convert it"
date: "2026-11-28"
updated: "2026-12-28"
keyword: "webp vs png"
faq: [{"q": "How do I convert WebP to PNG?", "a": "Drop the file into the box on this page and press Save next to PNG. On a Mac, Preview does it too, with File › Export."}, {"q": "Why do my images save as WebP?", "a": "Because the website sends that format. Your browser saves the file as it came. Convert it to PNG afterwards."}, {"q": "Is WebP smaller than PNG?", "a": "For screenshots, usually. In our tests lossy WebP at quality 80 was 54 to 85 percent smaller than PNG, and lossless WebP was 29 to 60 percent smaller than PNG with no quality loss."}, {"q": "Does WebP support transparency?", "a": "Yes. A Puppeteer screenshot with omitBackground: true kept its alpha channel as PNG and as WebP. JPEG has no alpha channel."}, {"q": "Should I use WebP or PNG for screenshots?", "a": "WebP for screenshots shown on the web, PNG when the image must be pixel exact, will be edited, or goes to tools that do not read WebP."}]
---

# WebP vs PNG: see both sizes for your image and convert it

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2026-12-28">28 December 2026</time></p>

<p class="lead">For a website, WebP is usually the smaller file. Take PNG when you want to edit the image, or when a program doesn't open WebP. How much you save depends on the picture, so try yours:</p>

<ImageFormats />

The images stay in your browser. Location data and other hidden details from the camera are not copied.

Your browser writes the files quickly, not as small as possible. The WebP without loss shows it most: one of our screenshots came to 205 KB in Chrome and 36 KB with the Node.js library sharp. For the smallest files, use the commands below.

## Which one to use

| You want to | Take |
| --- | --- |
| Show it on a website | WebP |
| Edit it again later | PNG |
| Send it by email or upload it to a form | PNG |
| Keep every pixel of a screenshot | PNG or lossless WebP |

Both can have a transparent background. WebP stops at 16,383 pixels on each side, so a very long screenshot may only fit in a PNG.

## WebP to PNG without a website

On a Mac, open the file in Preview, choose **File › Export** and pick PNG. Or use Terminal, where `sips` is already installed:

```sh
sips -s format png photo.webp --out photo.png
```

For a whole folder:

```sh
for f in *.webp; do sips -s format png "$f" --out "${f%.webp}.png"; done
```

On Linux and Windows, Google's own tools do both directions:

```sh
dwebp photo.webp -o photo.png
cwebp -q 80 photo.png -o photo.webp
cwebp -lossless photo.png -o photo.webp
```

A PNG made from a WebP doesn't get sharper. What the WebP lost is gone, and the file gets bigger.

## Our test with screenshots

Screenshots are mostly text, flat colour and sharp edges. So we took the same pages in PNG, WebP and JPEG and compared the files.

puppeteer-core 25.19.0 driving Google Chrome, a 1280x800 viewport, one screenshot of the visible area per format. Three pages: example.com (almost only text), the English Wikipedia article on PNG (text with a few images) and a Wikimedia Commons page dominated by a landscape photo. Lossless WebP was made from the PNG with sharp 0.35, since Puppeteer's WebP output is lossy.

```js
const png = await page.screenshot({ type: 'png' })
const webp = await page.screenshot({ type: 'webp', quality: 80 })
const jpeg = await page.screenshot({ type: 'jpeg', quality: 80 })
const losslessWebp = await sharp(png).webp({ lossless: true }).toBuffer()
```

### Results

| Page | PNG | WebP q80 | WebP q100 | JPEG q80 | Lossless WebP |
| --- | --- | --- | --- | --- | --- |
| example.com (text) | 85 KB | 39 KB | 103 KB | 59 KB | 34 KB |
| Wikipedia article | 263 KB | 108 KB | 205 KB | 155 KB | 133 KB |
| Photo page | 547 KB | 83 KB | 480 KB | 120 KB | 388 KB |

What stands out:

- **Lossless WebP beat PNG every time**: 29 to 60 percent smaller, with identical pixels. On the text page it was even smaller than lossy WebP.
- **Lossy WebP at quality 80 was the smallest overall** on mixed and photo pages, and smaller than JPEG at the same quality setting on all three.
- **Quality 100 is not lossless.** Puppeteer's WebP at quality 100 was bigger than the PNG on the text page and only a little smaller elsewhere. If you want no loss, encode lossless WebP; do not turn the quality up to 100.
- **Photos favour lossy formats a lot**: PNG was more than six times the size of WebP q80 on the photo page.

These are three pages on one machine, not a benchmark, but the pattern matches what the formats are built for.

## Transparency

We rendered a circle on a page with no background and took screenshots with `omitBackground: true`:

| Format | Alpha channel kept |
| --- | --- |
| PNG | yes |
| WebP | yes |
| JPEG | no |

So WebP can replace PNG for cut-out screenshots of components too. JPEG cannot.

## Quality and text

Lossy compression smears sharp edges first, and screenshots are full of them: small text, one-pixel borders, icons. For documentation, bug reports or visual regression tests where every pixel counts, use PNG or lossless WebP. For thumbnails, previews and social images, lossy WebP is the efficient choice.

## Support

Every current major browser displays WebP. The gaps are elsewhere: some image editors, older desktop apps, email clients and upload forms still expect PNG or JPEG. If the screenshot leaves the web, PNG is the safe default.

## What Shotsnap returns

Shotsnap's [free screenshot API](/free-screenshot-api/) returns PNG only, at twice the requested viewport (`width=800&height=600` gives 1600x1200). To serve it as WebP, convert after downloading:

```js
import sharp from 'sharp'

const res = await fetch('https://shotsnap.vercel.app/api/screenshot?page=https%3A%2F%2Fexample.com&width=800&height=600')
if (!res.ok) throw new Error(`HTTP ${res.status}`)
const png = Buffer.from(await res.arrayBuffer())
await sharp(png).webp({ quality: 80 }).toFile('example.webp')
```

The free endpoint allows 7 requests per 10 minutes per IP address and answers 429 after that, so convert and store the result rather than fetching the same screenshot again.

## FAQ

### How do I convert WebP to PNG?

Drop the file into the box on this page and press Save next to PNG. On a Mac, Preview does it too, with File › Export.

### Why do my images save as WebP?

Because the website sends that format. Your browser saves the file as it came. Convert it to PNG afterwards.

### Is WebP smaller than PNG?

For screenshots, usually. In our tests lossy WebP at quality 80 was 54 to 85 percent smaller than PNG, and lossless WebP was 29 to 60 percent smaller than PNG with no quality loss.

### Does WebP support transparency?

Yes. A Puppeteer screenshot with omitBackground: true kept its alpha channel as PNG and as WebP. JPEG has no alpha channel.

### Should I use WebP or PNG for screenshots?

WebP for screenshots shown on the web, PNG when the image must be pixel exact, will be edited, or goes to tools that do not read WebP.

## Related posts

- [Base64 to image, and why it is broken](/blog/base64-to-image)
- [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots)
- [Generating Open Graph images from HTML](/blog/og-image-generator)
- [Three ways to convert HTML to an image in Node.js](/blog/html-to-image-nodejs)
- [All posts](/blog/)

<script setup>
import ImageFormats from '../.vitepress/theme/ImageFormats.vue'
</script>
