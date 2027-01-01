---
title: "Website Screenshot Guides for Node.js | Shotsnap"
titleTemplate: false
description: "Guides to website screenshots from code: headless Chrome, Puppeteer waitUntil, WebP vs PNG, OG images, 429 rate limits, serverless, thum.io and mShots."
---

# Shotsnap blog

<p class="lead">Practical notes on turning web pages into images: running a headless browser yourself, the hosted screenshot URLs people use instead, and where Shotsnap fits. The code in these posts was run before it was published, and the numbers come from those runs.</p>

## [image.thum.io screenshot URLs: a builder and the options, tested](/blog/thum-io-alternative)

Build an image.thum.io screenshot URL with full page, wait, width or a phone screen. Options tested without a key, plus prices and free alternatives.

## [WordPress mShots API: free website thumbnails](/blog/wordpress-mshots-api)

How the s.wordpress.com/mshots/v1 screenshot URL works: the w, h, vpw and vph parameters, the placeholder image, the 24-hour refresh and its limits.

## [HTML to PNG: online, in Chrome or in Node.js](/blog/html-to-image-nodejs)

Paste HTML and download it as a PNG or JPG, in your browser. Then the same job with Chrome DevTools, html-to-image, Puppeteer, Playwright or node-html-to-image.

## [Headless Chrome from the command line: screenshots, PDF and HTML](/blog/what-is-headless-chrome)

Paste an address and copy the headless Chrome command for a PNG, JPG, WebP, PDF or HTML file. With --window-size and the other flags tested on Chrome 159.

## [Selenium with headless Chrome: screenshots that work](/blog/selenium-headless-chrome-screenshot)

Take screenshots with Selenium and headless Chrome in Python and Node.js: the --headless=new flag, why --window-size is not the viewport, and full pages.

## [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots)

Playwright vs Puppeteer, measured on the same page: start time, screenshots, browsers and languages. Paste Puppeteer code to get the Playwright version.

## [chrome-headless-shell: what it is and when to use it](/blog/chrome-headless-shell)

chrome-headless-shell is Chrome's old headless mode as its own binary: what the .exe is, where to download it, the sandbox error, Puppeteer and Playwright.

## [Website screenshots on AWS Lambda without bundling Chrome](/blog/screenshots-aws-lambda)

Why headless Chrome is hard on AWS Lambda: the 250 MB package limit, @sparticuz/chromium, container images, and calling a hosted screenshot URL instead.

## [Error 429: too many requests, and when to try again](/blog/http-429-too-many-requests)

Error 429 means you sent too many requests in a short time. Paste the answer of the server to see when you can try again, and fix it as visitor or developer.

## [Reading and sending the Retry-After HTTP header](/blog/retry-after-header)

How the Retry-After header works with 429, 503 and redirects: its two formats, how to parse both in JavaScript, and what to do when a server leaves it out.

## [Base64 to image: see it, save it, and find out why it is broken](/blog/base64-to-image)

Paste Base64 to see the image or PDF inside and save it. If it looks broken, the page says why: cut off, spaces for plus signs, encoded twice and more.

## [WebP vs PNG: see both sizes for your image and convert it](/blog/webp-vs-png)

Drop in an image to see its size as PNG, WebP and JPG, and save the one you want. With measured screenshots, and when PNG is still the better choice.

## [Puppeteer waitUntil values, measured on 16 kinds of pages](/blog/puppeteer-waituntil)

Tick what your page has and see when Puppeteer's waitUntil values load, domcontentloaded, networkidle0 and networkidle2 return, measured in Chrome.

## [Make an OG image from your title, or a whole list at once](/blog/og-image-generator)

Free OG image generator: type a title, pick colors and download a 1200x630 PNG or JPEG. Paste a list of titles to get them all in a ZIP. No sign-up or watermark.

## [Open Graph tags: what they do, and a box that writes them](/blog/open-graph-tags)

The Open Graph protocol in plain words: the four required tags, examples for a page and an article, and a box that writes your tags or checks a page's source.

## [OG image size: check your file against the platform limits](/blog/open-graph-image-size)

The right OG image size is 1200x630 pixels. Drop in your image to check it against the Facebook, LinkedIn, WhatsApp and X limits, or resize it.
