---
title: "Headless Chrome Command Line Screenshot: --window-size and Flags"
titleTemplate: false
description: "Take a screenshot with headless Chrome from the command line: --screenshot, --window-size, --virtual-time-budget and --hide-scrollbars, tested on Chrome 157."
headline: "What is headless Chrome, and how do you take a screenshot with it?"
date: "2026-11-28"
updated: "2026-12-08"
keyword: "headless chrome command line screenshot"
faq: [{"q": "What is headless Chrome?", "a": "It is Chrome running without a visible window, controlled from the command line or from code. Since Chrome 112 it is the real Chrome browser; the older separate implementation is now chrome-headless-shell."}, {"q": "How do I take a screenshot with headless Chrome from the command line?", "a": "Run google-chrome --headless --screenshot=shot.png --window-size=1280,720 followed by the URL. Without a file name the image is saved as screenshot.png in the current folder."}, {"q": "What size is a headless Chrome screenshot without --window-size?", "a": "780x493 pixels with Chrome 157 in our run, and 800x600 with chrome-headless-shell. Set --window-size to get the size you want."}, {"q": "How do I wait for JavaScript before a headless Chrome screenshot?", "a": "Add --virtual-time-budget with a number of milliseconds. Chrome then lets timers and network work run in virtual time before it captures the page."}]
---

# What is headless Chrome, and how do you take a screenshot with it?

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time></p>

<p class="lead">Headless Chrome is the normal Chrome browser running without a visible window. It loads pages, runs JavaScript and renders exactly as desktop Chrome does, and you control it from the command line or from code. To save a screenshot from the command line, one line is enough:</p>

```bash
google-chrome --headless --screenshot=shot.png --window-size=1280,720 https://example.com
```

That wrote a 1280x720 PNG with Chrome 157 on Linux. Leave out `--window-size` and the image came out 780x493, so always set it. The flags below cover the rest: scale, scrollbars, waiting for JavaScript and transparent backgrounds. Google keeps the full list in the [Chrome Headless command-line reference](https://developer.chrome.com/docs/automation-and-testing/headless-cli).

## Starting it

Pass `--headless` to the Chrome binary. [Chrome's headless docs](https://developer.chrome.com/docs/chromium/headless) give:

```bash
google-chrome --headless                          # Linux
open -a "Google Chrome" --args --headless         # macOS
start chrome --headless                           # Windows
```

## Command-line screenshot flags

We ran every flag in this table with Chrome 157 on Linux and checked the output file.

| Flag | What it did in our run |
| --- | --- |
| `--screenshot` | Saved `screenshot.png` in the current folder. `--screenshot=shot.png` picks the name, and a `.jpg` name wrote a JPEG. |
| `--window-size=1280,720` | Set the viewport, so the image was exactly 1280x720. Use it for phone sizes too, such as `412,892`. |
| `--force-device-scale-factor=2` | Rendered at 2x: `--window-size=1280,720` gave a 2560x1440 image, like a Retina screen. |
| `--hide-scrollbars` | Removed the scrollbar strip on the right edge of a page taller than the window. |
| `--virtual-time-budget=5000` | Let timers run in virtual time first. Text that a script changed after 3 seconds showed up with this flag and was missing without it. |
| `--timeout=1000` | Stops waiting for the page after that many milliseconds and captures what is there. |
| `--default-background-color=00000000` | Gave a transparent background (an RGBA PNG) on a page that sets no background colour. |

Older guides add `--disable-gpu`. None of our runs needed it.

There is no flag for a full-page screenshot. Either set a tall `--window-size`, such as `1280,5000`, or use `fullPage: true` in Puppeteer or Playwright.

## PDFs and HTML from the command line

The same binary does two more one-shot jobs and exits:

```bash
google-chrome --headless --print-to-pdf=page.pdf https://example.com
google-chrome --headless --dump-dom https://example.com > page.html
```

- `--print-to-pdf` wrote a one-page PDF.
- `--dump-dom` printed the HTML after JavaScript ran, which is useful for pages that build their content in the browser. `--virtual-time-budget` works here too.

The flags are fine for a one-off capture. For waiting on a specific element, clicking, or many pages in a row, drive the browser from code with Puppeteer, Playwright or Selenium.

## Old headless and new headless

Chrome used to have two headless implementations. The old one was a separate, lighter browser that shared little code with real Chrome. In Chrome 112 the new headless mode (`--headless=new`) arrived, which is the real Chrome browser without a window. Since Chrome 132.0.6793.0, `--headless` means the new mode, and the old one ships only as a separate binary, `chrome-headless-shell`. [chrome-headless-shell: what it is](/blog/chrome-headless-shell) covers when the old one is still the better pick.

## From code

```js
// Puppeteer: headless is the default
const browser = await puppeteer.launch()               // new headless Chrome
const shell = await puppeteer.launch({ headless: 'shell' }) // chrome-headless-shell
```

```js
// Selenium WebDriver for Node.js
const options = new chrome.Options().addArguments('--headless=new')
```

Tested code for each: [Selenium headless Chrome screenshots](/blog/selenium-headless-chrome-screenshot) and [Playwright vs Puppeteer](/blog/playwright-vs-puppeteer-screenshots).

## What it costs to run

Headless is still a whole browser. You install it (Puppeteer and Playwright download their own builds), it uses memory for every open page, and on Linux servers it needs a set of system libraries. On serverless platforms the binary's size is the first obstacle; [screenshots on AWS Lambda](/blog/screenshots-aws-lambda) goes through the numbers.

## Do you need it for screenshots?

You need your own headless browser when you capture:

- pages behind a login, or on localhost or a private network
- full pages, single elements, or pages after clicks and form input
- many pages, more than a free service allows

You can skip it when you only need an image of a public URL at a given size, now and then. [Shotsnap](/) does that from Node.js with one call, and its endpoint works from any language:

```bash
curl -o example.png "https://shotsnap.vercel.app/api/screenshot?page=https%3A%2F%2Fexample.com&width=1280&height=720"
```

It runs the browser on a hosted service instead of on your machine, free with a limit of 7 requests per 10 minutes per IP address, then HTTP 429. The [free screenshot API](/free-screenshot-api/) page has the details.

## FAQ

### What is headless Chrome?

It is Chrome running without a visible window, controlled from the command line or from code. Since Chrome 112 it is the real Chrome browser; the older separate implementation is now chrome-headless-shell.

### How do I take a screenshot with headless Chrome from the command line?

Run `google-chrome --headless --screenshot=shot.png --window-size=1280,720` followed by the URL. Without a file name the image is saved as `screenshot.png` in the current folder.

### What size is a headless Chrome screenshot without --window-size?

780x493 pixels with Chrome 157 in our run, and 800x600 with [chrome-headless-shell](/blog/chrome-headless-shell). Set `--window-size` to get the size you want.

### How do I wait for JavaScript before a headless Chrome screenshot?

Add `--virtual-time-budget` with a number of milliseconds. Chrome then lets timers and network work run in virtual time before it captures the page.

## Related posts

- [Selenium with headless Chrome: screenshots that work](/blog/selenium-headless-chrome-screenshot)
- [Playwright vs Puppeteer for screenshots](/blog/playwright-vs-puppeteer-screenshots)
- [chrome-headless-shell: what it is and when to use it](/blog/chrome-headless-shell)
- [All posts](/blog/)
