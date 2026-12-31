---
title: "Puppeteer waitUntil: networkidle0, networkidle2 or load?"
titleTemplate: false
description: "Tick what your page has and see when Puppeteer's waitUntil values load, domcontentloaded, networkidle0 and networkidle2 return, measured in Chrome."
headline: "Puppeteer waitUntil values, measured on 16 kinds of pages"
date: "2026-11-28"
keyword: "puppeteer waituntil"
faq: [{"q": "What is the default waitUntil in Puppeteer?", "a": "load. page.goto resolves when the load event fires, which means images and stylesheets have loaded but data fetched later by scripts may not have."}, {"q": "What is the difference between networkidle0 and networkidle2?", "a": "networkidle0 waits until there are no network connections for at least 500 ms. networkidle2 allows up to two open connections for 500 ms, so it can return while an image or a data request is still loading."}, {"q": "Why does networkidle0 time out?", "a": "The page never goes quiet: polling, analytics beacons, long-lived connections or streaming keep a request open, so the 500 ms without traffic never happens."}]
---

# Puppeteer waitUntil values, measured on 16 kinds of pages

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2026-12-30">30 December 2026</time></p>

<p class="lead">Use <code>load</code>, which is the default, and then wait for the element you need. <code>networkidle2</code> often returns too early and <code>networkidle0</code> never returns on pages that keep talking to a server. Tick what your page has to see it:</p>

<WaitUntil />

The times come from Chrome 159 on a local test page, so only the differences matter, not the exact numbers.

## The four values

You pass one of these to `page.goto`, `page.waitForNavigation` or `page.reload` (puppeteer-core 26.3.0):

| Value | Resolves when |
| --- | --- |
| `domcontentloaded` | the `DOMContentLoaded` event fires: HTML parsed, images may still be loading |
| `load` (default) | the `load` event fires: images, stylesheets and scripts loaded |
| `networkidle2` | no more than 2 network connections for at least 500 ms |
| `networkidle0` | no network connections for at least 500 ms |

You can also pass an array, such as `['load', 'networkidle2']`, and Puppeteer waits for all of them. The default timeout is 30 seconds, after which `goto` throws.

## networkidle2 does not wait for your images

This surprised us. On the page with one slow image, `networkidle2` returned after 0.8 seconds and the image arrived at 1.4. The reason is in the rule: up to two open connections count as quiet, and one image is one connection.

Puppeteer waits only for the events you name. If you want both, name both:

```js
await page.goto(url, { waitUntil: ['load', 'networkidle2'] })
```

Even then a data request that starts after `load` can be missed, because it too is only one connection.

::: details How we measured
We built every mix of the four parts in the box, 16 pages, and loaded each one three times. Puppeteer's `networkidle2` and `networkidle0` are Chrome's `networkAlmostIdle` and `networkIdle` events, so we noted when Chrome 159 sent each event and took the middle value. We watched for 7 seconds. An earlier version of this post said that `networkidle2` came after the image. That was one page with other requests running, and it does not hold in general.
:::

## Wait for the content, not the network

Wait for the thing you want in the picture:

```js
await page.goto(url, { waitUntil: 'load' })
await page.waitForFunction(() => document.querySelector('#prices').textContent !== 'loading...')
await page.screenshot({ path: 'shop.png' })
```

When the element only appears once its data is ready, `waitForSelector` is the simpler version:

```js
await page.waitForSelector('.price-list li', { visible: true })
```

`waitForSelector('#prices')` alone is not enough if the element is there from the start with `loading...` in it. The wait then returns at once. Wait for a selector that only exists in the finished state, or check the text.

## Other things to wait for

**All images**, also those a script has added since:

```js
await page.evaluate(() =>
  Promise.all([...document.images].map(img => img.decode().catch(() => {})))
)
```

Images with `loading="lazy"` below the screen do not start until you scroll to them, and this line would wait for them forever. Scroll first, or remove the attribute.

**A spinner that goes away:**

```js
await page.waitForSelector('.spinner', { hidden: true })
```

**A new page after a click.** Start waiting before you click, or you can miss it:

```js
await Promise.all([page.waitForNavigation(), page.click('a.next')])
```

**A quiet network later on**, for example after a filter was clicked:

```js
await page.waitForNetworkIdle({ idleTime: 500, concurrency: 0 })
```

**Web fonts**, so that the picture has no fallback font:

```js
await page.evaluate(() => document.fonts.ready.then(() => true))
```

**A fixed time.** `page.waitForTimeout` no longer exists, so use a plain timer. It is the last choice, because it is too long on a fast day and too short on a slow one:

```js
await new Promise(resolve => setTimeout(resolve, 5000))
```

## Navigation timeout of 30000 ms exceeded

This is what you see when the event never comes. Check `waitUntil` first: with `networkidle0`, one request that repeats is enough. Change it to `load`. If the page is really that slow, raise the limit with `{ timeout: 60000 }`. A `timeout` of 0 turns the limit off, and then a broken page can hang your script.

## setContent is different

`page.setContent(html, options)` takes the same option, but its TypeScript type only allows `load` and `domcontentloaded` (checked in puppeteer-core 26.3.0). Passing `networkidle0` is a type error in TypeScript. In plain JavaScript version 25.19.0 still accepted it when we tried, but nothing promises that this stays. For HTML strings, wait for `load` and then for fonts or elements as above.

## Or skip the waiting

Shotsnap's [free screenshot API](/free-screenshot-api/) runs the browser for you: you pass a URL and a viewport and get a PNG of what the page shows at capture time. You do not get to choose a wait condition, which is the trade-off for not running Chrome yourself. For pages that need a specific element before the shot, run Puppeteer yourself; [Puppeteer or a hosted API](/puppeteer-screenshot.html) walks through the choice.

## FAQ

### What is the default waitUntil in Puppeteer?

load. page.goto resolves when the load event fires, which means images and stylesheets have loaded but data fetched later by scripts may not have.

### What is the difference between networkidle0 and networkidle2?

networkidle0 waits until there are no network connections for at least 500 ms. networkidle2 allows up to two open connections for 500 ms, so it can return while an image or a data request is still loading.

### Why does networkidle0 time out?

The page never goes quiet: polling, analytics beacons, long-lived connections or streaming keep a request open, so the 500 ms without traffic never happens.

## Related posts

- [Should you use Puppeteer or a hosted screenshot API?](/puppeteer-screenshot.html)
- [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots)
- [What is headless Chrome?](/blog/what-is-headless-chrome)
- [All posts](/blog/)

<script setup>
import WaitUntil from '../.vitepress/theme/WaitUntil.vue'
</script>
