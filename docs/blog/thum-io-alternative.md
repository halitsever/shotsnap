---
title: "thum.io Screenshot API: URL Builder, Wait and Full Page"
titleTemplate: false
description: "Build an image.thum.io screenshot URL with full page, wait, width or a phone screen. Options tested without a key, plus prices and free alternatives."
headline: "image.thum.io screenshot URLs: a builder and the options, tested"
date: "2026-11-28"
keyword: "image.thum.io screenshot api"
faq: [{"q": "Is the thum.io screenshot API free?", "a": "Partly. Its home page offers up to 1,000 impressions a month free without signing up. Beyond that it bills per 10,000 hits with a monthly minimum."}, {"q": "How do I make thum.io wait before the screenshot?", "a": "Put wait/ and a number of seconds before the page address, for example image.thum.io/get/wait/5/https://example.com. In our test wait/10 made the request take about 12 seconds instead of 2."}, {"q": "Does thum.io support full-page screenshots?", "a": "Yes, with fullpage/ before the page address. The docs list it for the Better plan, but on 30 December 2026 it also worked without an account."}, {"q": "Can thum.io click a button or run JavaScript?", "a": "Its documentation has no option for either. We tried click/ and javascript/ in the URL: the request succeeds, but the words are ignored and you get the normal screenshot."}, {"q": "Can thum.io return the page source?", "a": "No option for it is documented, and source/ in the URL is ignored. Fetch the page yourself, or use headless Chrome with --dump-dom to get the HTML after JavaScript."}]
---

# image.thum.io screenshot URLs: a builder and the options, tested

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2026-12-30">30 December 2026</time></p>

<p class="lead">thum.io takes a screenshot from nothing but a URL: write https://image.thum.io/get/, then the options, then the page address. Fill in the page below and copy the finished URL. No key is needed to try it.</p>

<ThumUrl />

## The URL format

Options go between `/get/` and the page address, each followed by a slash:

```text
https://image.thum.io/get/width/600/crop/800/https://example.com
```

Three rules save most of the trouble:

- **Write the page address with `https://`.** `image.thum.io/get/example.com` answers 404 with the text "Invalid url in thumbnail request."
- **Encode an address that has its own `?`, `&` or `#`.** Pass it as a parameter: `get/width/600/?url=https%3A%2F%2Fexample.com%2F%3Fq%3D1`. The builder switches to this form by itself.
- **Check your spelling.** thum.io ignores a word it does not know. `foo/`, `click/a/` and a correct URL gave us the same image, byte for byte.

## The options, tested without a key

We called the options below on 30 December 2026 without an account. [thum.io's documentation](https://www.thum.io/documentation/api/url) lists some of them for its Better plan only. They worked for us all the same, but nothing promises that they will keep working.

Open to every plan:

| Option | What we got |
| --- | --- |
| none | 600x600 image of a 1200x1200 screen |
| `width/1200/` | 1200x1200 image |
| `crop/800/` | Top 800 px of the page, 600x400 image |
| `noanimate/` | A finished PNG on the first call |
| `allowJPG/` | JPG instead of PNG |
| `base64/` | The image as base64 text (JPG). Not in the docs |
| `maxAge/1/` | Accepted; asks for a new capture after 1 hour |

Documented for the Better plan:

| Option | What we got |
| --- | --- |
| `fullpage/` | The whole page, 600 px wide |
| `wait/10/` | Answer after 12 s instead of 2 s |
| `viewportWidth/1600/` | 800x600 image of a wider screen |
| `iphone14promax/` | 430x932 phone screen |

`iphoneX/`, `iphone12pro/` and `galaxys5/` worked too. The docs also list `iphone5/`, `iphone6/` and `iphone6plus/`, which we did not try, and `prefetch/`, which only tells you whether an image is ready. The PDF mode, `pdfSource/`, gave us an empty answer without a key.

## Wait before the screenshot

`wait/` takes a number of seconds and counts from the moment the page has loaded:

```text
https://image.thum.io/get/noanimate/wait/5/https://example.com
```

The same page took 2.1 seconds without it, 5.3 seconds with `wait/3/`, 12.3 with `wait/10/` and 22.5 with `wait/20/`. There is no option to wait for a certain element.

Use it with phone screens. Without a wait, 7 of our 26 phone captures came back as an empty white image. With 3 or 4 seconds, none of 15 did.

## Full-page screenshots

```text
https://image.thum.io/get/noanimate/fullpage/width/1200/https://example.com
```

`width/` sets the width of the image, and the height follows the page. `crop/` makes no sense here, so the builder drops it.

## Why your first request returns a GIF

Without `noanimate/`, the first call for a page returns an animated GIF: a loading spinner, then the page as it appears. We asked for the same URL again and got a PNG. That suits an `<img>` tag. A script that saves the file as `.png` ends up with a GIF inside, so add `noanimate/` there.

```bash
curl -f -o page.png "https://image.thum.io/get/noanimate/https://example.com"
```

## A broken page still answers 200

For a page that answers 404, and even for a host that does not exist, thum.io returns HTTP 200 and an image of the error page. The real result is in a response header:

| Page | HTTP status | `thum_status_code` |
| --- | --- | --- |
| Works | 200 | 200 |
| Not found | 200 | 404 |
| No such host | 200 | 0 |

Read that header before you store the image:

```bash
curl -s -o page.png -D - "https://image.thum.io/get/noanimate/https://example.com" | grep -i thum_status_code
```

## Clicking and running JavaScript

thum.io runs the page's own JavaScript, but it has no documented option to click a button, close a cookie banner or run your script. For that you need a browser you control. [Playwright and Puppeteer](/blog/playwright-vs-puppeteer-screenshots) both do it in a few lines, and [headless Chrome](/blog/what-is-headless-chrome) prints the HTML after JavaScript with `--dump-dom`.

## Plans and the free allowance

thum.io's home page lists, at the time of writing:

- up to 1,000 impressions a month free, without signing up
- **Good:** $2 per 10,000 screenshot hits, $1 monthly minimum, first 1,000 free
- **Better:** $1 per 10,000 hits, $20 monthly minimum, which is where the docs place full page, wait, viewport width and phone screens

Paid requests are authenticated either by referer (the page the image is embedded on) or by signed URLs with an expiry, with keys managed in its admin panel. Check thum.io's site for current prices before you build on it.

## Shotsnap's endpoint side by side

[Shotsnap](/) is an npm package that calls its own hosted endpoint. Both can be called without signing up:

| | thum.io | Shotsnap endpoint |
| --- | --- | --- |
| URL form | Options in the path, target last | Query string: `page`, `width`, `height` |
| Free use | 1,000 impressions a month without signup | 7 requests per 10 minutes per IP address, then HTTP 429 |
| Output | PNG or JPG, resized thumbnail | PNG at twice the requested viewport (800x600 gives 1600x1200) |
| Full page, delay, devices | Yes (documented for the Better plan) | Not available |
| Embeddable as `<img src>` | Yes | Yes |
| Node.js package | `thum.io`, which builds the URL (last release 2022) | `shotsnap`, which returns the image |

```text
https://shotsnap.vercel.app/api/screenshot?page=https%3A%2F%2Fexample.com&width=1280&height=720
```

The [free screenshot API](/free-screenshot-api/) page has a live URL builder and the exact limits. Shotsnap is a free shared endpoint with no uptime guarantee, so it suits scripts, previews and small tools rather than production traffic.

## Running the browser yourself

If you need full-page captures, waits, logins or more volume than any free tier gives, run headless Chrome yourself. [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots) has tested code for both, and [what is headless Chrome](/blog/what-is-headless-chrome) explains what you are installing. The trade-off is the browser: a few hundred megabytes on disk and its own memory, which matters most on [serverless platforms](/blog/screenshots-aws-lambda).

## FAQ

### Is the thum.io screenshot API free?

Partly. Its home page offers up to 1,000 impressions a month free without signing up. Beyond that it bills per 10,000 hits with a monthly minimum.

### How do I make thum.io wait before the screenshot?

Put wait/ and a number of seconds before the page address, for example `image.thum.io/get/wait/5/https://example.com`. In our test wait/10 made the request take about 12 seconds instead of 2.

### Does thum.io support full-page screenshots?

Yes, with fullpage/ before the page address. The docs list it for the Better plan, but on 30 December 2026 it also worked without an account.

### Can thum.io click a button or run JavaScript?

Its documentation has no option for either. We tried click/ and javascript/ in the URL: the request succeeds, but the words are ignored and you get the normal screenshot.

### Can thum.io return the page source?

No option for it is documented, and source/ in the URL is ignored. Fetch the page yourself, or use headless Chrome with --dump-dom to get the HTML after JavaScript.

## Related posts

- [WordPress mShots API: free website thumbnails](/blog/wordpress-mshots-api)
- [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots)
- [Website screenshots on AWS Lambda without bundling Chrome](/blog/screenshots-aws-lambda)
- [All posts](/blog/)

<script setup>
import ThumUrl from '../.vitepress/theme/ThumUrl.vue'
</script>
