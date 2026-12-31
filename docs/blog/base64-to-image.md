---
title: "Base64 to Image or PDF: Decode, Check and Save"
titleTemplate: false
description: "Paste Base64 to see the image or PDF inside and save it. If it looks broken, the page says why: cut off, spaces for plus signs, encoded twice and more."
headline: "Base64 to image: see it, save it, and find out why it is broken"
date: "2026-12-29"
keyword: "base64 to image"
faq: [{"q": "How do I convert Base64 to an image?", "a": "Paste the text into the box on this page. The image appears, and the button saves it with the right ending. A data: part at the start may stay."}, {"q": "Can I turn Base64 into a PDF?", "a": "Yes, in the same box. A PDF in Base64 starts with JVBERi0. The page recognises it and saves it as .pdf."}, {"q": "How do I convert an image to Base64?", "a": "Choose File to Base64 and pick the image. You can copy it as a data URI, as plain Base64, as an img tag or for CSS."}, {"q": "Why is the Base64 text larger than the image?", "a": "Base64 writes three bytes as four characters. That makes it about a third larger."}, {"q": "Is my image uploaded?", "a": "No. Your browser does all of it, and nothing is sent."}]
---

# Base64 to image: see it, save it, and find out why it is broken

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-12-29">29 December 2026</time></p>

<p class="lead">Base64 is a file written as text. Paste it here and you get the file back, whether it is an image or a PDF. The text may come from HTML, CSS or JSON, with or without <code>data:</code> in front.</p>

<Base64Image />

## What is inside? Look at the first letters

The start of the text gives the type away, even without a `data:` part:

| Starts with | It is |
| --- | --- |
| `iVBORw0KGgo` | PNG |
| `/9j/` | JPG |
| `R0lGOD` | GIF |
| `UklGR` | WebP |
| `JVBERi0` | PDF |
| `UEsDB` | ZIP, Word or Excel |
| `137,80,78,71` | A PNG as numbers, not Base64 |

## Why the image is broken

I took a working PNG, damaged its Base64 in different ways and put each one into an `<img>` in Chrome 159:

| What was wrong | In Chrome |
| --- | --- |
| No `data:image/png;base64,` in front | Broken |
| Spaces instead of `+` | Broken |
| `-` and `_` instead of `+` and `/` | Broken |
| The `data:` part twice | Broken |
| The last 3 characters missing | Broken |
| 40 percent missing at the end | Loads, but incomplete |
| Line breaks in the text | Fine |
| `image/jpeg` written, PNG inside | Fine |

The sixth line is the sneaky one. Chrome reports the image as loaded, so an `onerror` handler doesn't notice that part of the picture is missing. Text columns in databases and log files often cut long values. Compare the length on both sides.

The spaces come from forms and web addresses, where `+` stands for a space. Send the text through [encodeURIComponent](https://projects.halit.org/temp-mail-plus-api/blog/encodeuricomponent), or in a JSON body.

## You get 137,80,78,71 from Puppeteer

`page.screenshot()` [returns a Uint8Array](https://pptr.dev/api/puppeteer.page.screenshot), and that type ignores the word in the brackets:

```js
const shot = await page.screenshot()
shot.toString('base64')              // "137,80,78,71,13,10,…"
Buffer.from(shot).toString('base64') // "iVBORw0KGgo…"
```

There is no error, only an image that never shows. Puppeteer can also do it itself, with `page.screenshot({ encoding: 'base64' })`. In Playwright you get a Buffer, so `toString('base64')` works there.

## Decode it in a script

First remove everything up to the comma. The programs below don't know what `data:` means.

### Terminal, Mac and Linux

```sh
sed 's/^data:[^,]*,//' image.txt | base64 -d > image.png
```

With the `data:` part left in, `base64 -d` stopped with an error on both systems.

### Node.js

```js
import fs from 'node:fs'

const text = fs.readFileSync('image.txt', 'utf8')
fs.writeFileSync('image.png', Buffer.from(text.split(',').pop(), 'base64'))
```

### Python

```python
import base64

text = open("image.txt").read()
with open("image.png", "wb") as f:
    f.write(base64.b64decode(text.split(",")[-1]))
```

## Image to Base64

Use the button above, or the terminal. Linux breaks the lines after 76 characters unless you tell it not to:

```sh
base64 -i image.png       # Mac
base64 -w0 image.png      # Linux
```

It makes sense for small icons and for APIs that only take text. For photos on a website it doesn't: the text is a third larger than the file, and the browser can't keep the image for the next page. Make the image smaller first, for example [as WebP](/blog/webp-vs-png).

## FAQ

### How do I convert Base64 to an image?

Paste the text into the box on this page. The image appears, and the button saves it with the right ending. A data: part at the start may stay.

### Can I turn Base64 into a PDF?

Yes, in the same box. A PDF in Base64 starts with JVBERi0. The page recognises it and saves it as .pdf.

### How do I convert an image to Base64?

Choose File to Base64 and pick the image. You can copy it as a data URI, as plain Base64, as an img tag or for CSS.

### Why is the Base64 text larger than the image?

Base64 writes three bytes as four characters. That makes it about a third larger.

### Is my image uploaded?

No. Your browser does all of it, and nothing is sent.

## Related posts

- [WebP vs PNG: see both sizes and convert](/blog/webp-vs-png)
- [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots)
- [Three ways to convert HTML to an image in Node.js](/blog/html-to-image-nodejs)

<script setup>
import Base64Image from '../.vitepress/theme/Base64Image.vue'
</script>
