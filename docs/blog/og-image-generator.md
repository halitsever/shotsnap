---
title: "OG Image Generator: One Card or 200 at Once, Free"
titleTemplate: false
description: "Free OG image generator: type a title, pick colors and download a 1200x630 PNG or JPEG. Paste a list of titles to get them all in a ZIP. No sign-up or watermark."
headline: "Make an OG image from your title, or a whole list at once"
date: "2026-11-28"
updated: "2027-01-01"
keyword: "og image generator"
faq: [{"q": "What size should an Open Graph image be?", "a": "1200x630 pixels. That is the common choice for a large link preview and a ratio of 1.91:1. The Open Graph protocol itself does not fix a size."}, {"q": "How do I make OG images for many pages at once?", "a": "Paste one title per line into the generator. It draws a card for each line, up to 200, and puts them all in one ZIP file."}, {"q": "Is there a watermark, and is anything uploaded?", "a": "No to both. Your browser draws the cards on your own device. The titles, logo and pictures are not sent anywhere."}, {"q": "PNG or JPEG for an OG image?", "a": "PNG keeps text sharp and is small when the background is one color. With a gradient or a photo behind the text, JPEG makes a much smaller file."}, {"q": "Why does my old OG image still show?", "a": "Platforms keep a copy of the preview. Give the new image a new file name, or ask the platform's own debugger to fetch the page again."}]
---

# Make an OG image from your title, or a whole list at once

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2027-01-01">1 January 2027</time></p>

<p class="lead">The OG image is the picture people see when someone shares your link. Type a title, choose the colors and download the card. Your browser draws it, so nothing is uploaded.</p>

<OgMaker />

## Images for a whole site

Put one title on each line, for example the list of your blog posts. The buttons under the preview go through the cards, and the download is a ZIP with one image per title. The file names come from the titles: `How to scroll up in tmux` becomes `how-to-scroll-up-in-tmux.png`. Two titles that give the same name get a number.

Long titles get smaller letters until they fit on four lines. Look through the cards before you upload them, and shorten a title that ends in three dots.

## Add the image to your page

Upload the file and put the tags in the `<head>` of the page:

```html
<meta property="og:image" content="https://example.com/og/how-to-scroll-up-in-tmux.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="How to scroll up in tmux" />
<meta name="twitter:card" content="summary_large_image" />
```

- The address has to be complete, with `https://`. A path such as `/og/card.png` does not work everywhere.
- The size tags let a platform lay out the preview before it has the image. The [Open Graph protocol](https://ogp.me/) lists them as optional.
- The other tags, such as `og:title`, are in [the Open Graph tag maker](/blog/open-graph-tags).

## What makes a card readable

- **Few words.** In a chat the card is often only as wide as a phone. Six to ten words in large letters work there, a paragraph doesn't.
- **Strong contrast.** The generator warns you below 4.5 to 1, the value WCAG asks for in normal text.
- **Space at the edges.** Some apps cut the sides or round the corners. The cards here keep 80 pixels free on the left and the right.
- **Small file.** The card above is a 50 KB PNG. With a gradient behind the text the same card is 559 KB, so choose JPEG for gradients and photos. [The OG image size checker](/blog/open-graph-image-size) compares your file with each platform's limit.

## Generate them in code with Puppeteer

A site that gets new pages every day needs the images without anyone clicking. Write the card as HTML at exactly the output size, then take a screenshot of it:

```js
import puppeteer from 'puppeteer-core'

const title = 'How to scroll up in tmux'
const html = `<!doctype html><html><head><style>
  body { margin: 0; width: 1200px; height: 630px; display: flex; flex-direction: column; justify-content: center;
         padding: 0 80px; box-sizing: border-box; background: #111827; color: #f9fafb; font-family: system-ui, sans-serif; }
  h1 { font-size: 72px; line-height: 1.1; margin: 0 0 24px; }
  p { font-size: 32px; color: #9ca3af; margin: 0; }
</style></head><body><h1>${title}</h1><p>projects.halit.org</p></body></html>`

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome' })
const page = await browser.newPage()
await page.setViewport({ width: 1200, height: 630 })
await page.setContent(html, { waitUntil: 'load' })
await page.screenshot({ path: 'og.png' })
await browser.close()
```

On our machine it rendered in 244 ms and wrote a 1200x630 PNG of 22 KB. Before you use it on a real site:

- **Escape the title** before putting it into HTML, since titles can contain `<` and `&`.
- **Wait for web fonts** with `await page.evaluate(() => document.fonts.ready)` if the template loads any, or the first render may use a fallback font.
- **Keep the browser open** between images. Launching Chrome costs far more than rendering one card.
- **Generate at build time** where you can. A static site knows every title in advance, and a file on disk needs no browser in production.

## Other ways to make them

| Approach | How it works | Trade-off |
| --- | --- | --- |
| Headless browser (above) | real HTML and CSS, screenshot | needs Chrome where it runs |
| SVG to PNG libraries | build the card as SVG, rasterise | limited layout, no full CSS |
| Edge image functions | a framework turns JSX into an image on request | supports a subset of CSS |
| A design tool export | one image per page by hand | does not scale |

Running Chrome inside serverless functions is the hard part of the first approach; [screenshots on AWS Lambda](/blog/screenshots-aws-lambda) covers the packaging problem.

## Using a screenshot of the page itself

Some sites skip the template and use a screenshot of the page as its preview. Shotsnap's [free screenshot API](/free-screenshot-api/) can do that with a URL, and because it returns twice the viewport, a 600x315 viewport gives exactly 1200x630:

```txt
https://shotsnap.vercel.app/api/screenshot?page=https%3A%2F%2Fexample.com&width=600&height=315
```

That suits internal tools and link directories. For a public site, a designed card with a large title is usually easier to read at preview size than a shrunken page. Also keep the limit in mind: the free endpoint allows 7 requests per 10 minutes per IP address, so generate each image once and store it instead of pointing `og:image` at the endpoint.

## Checking the result

After deploying, look at the page source for the tags, open the image URL directly to confirm it answers 200 with an image content type, and use a platform's share preview or debugging tool to see the card as that platform renders it. Platforms cache previews, so a fixed image can take a while to show up for links that were already shared.

## FAQ

### What size should an Open Graph image be?

1200x630 pixels. That is the common choice for a large link preview and a ratio of 1.91:1. The Open Graph protocol itself does not fix a size.

### How do I make OG images for many pages at once?

Paste one title per line into the generator. It draws a card for each line, up to 200, and puts them all in one ZIP file.

### Is there a watermark, and is anything uploaded?

No to both. Your browser draws the cards on your own device. The titles, logo and pictures are not sent anywhere.

### PNG or JPEG for an OG image?

PNG keeps text sharp and is small when the background is one color. With a gradient or a photo behind the text, JPEG makes a much smaller file.

### Why does my old OG image still show?

Platforms keep a copy of the preview. Give the new image a new file name, or ask the platform's own debugger to fetch the page again.

## Related posts

- [Open Graph tags: what they do, and a box that writes them](/blog/open-graph-tags)
- [Three ways to convert HTML to an image in Node.js](/blog/html-to-image-nodejs)
- [WebP vs PNG: see both sizes for your image and convert it](/blog/webp-vs-png)
- [Website screenshots on AWS Lambda without bundling Chrome](/blog/screenshots-aws-lambda)
- [All posts](/blog/)

<script setup>
import OgMaker from '../.vitepress/theme/OgMaker.vue'
</script>
