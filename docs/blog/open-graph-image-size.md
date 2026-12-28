---
title: "OG Image Size: 1200x630, Limits and an Image Checker"
titleTemplate: false
description: "The right OG image size is 1200x630 pixels. Drop in your image to check it against the Facebook, LinkedIn, WhatsApp and X limits, or resize it."
headline: "OG image size: check your file against the platform limits"
date: "2026-11-28"
updated: "2026-12-28"
keyword: "og image size"
faq: [{"q": "What is the best OG image size?", "a": "1200x630 pixels, saved under 600 KB. That meets the published rules of Facebook, LinkedIn and WhatsApp, and X only trims about 5 percent of the height."}, {"q": "What are the og:image dimensions for a square image?", "a": "No platform here asks for a square one. A 1080x1080 image is narrower than LinkedIn's minimum, and a crop to 1.91:1 takes 48 percent off its height."}, {"q": "What is the minimum og:image size?", "a": "Facebook accepts 200x200 pixels and shows a small preview below 600x315. LinkedIn asks for at least 1200x627, WhatsApp for a width of 300 pixels or more."}, {"q": "How large can an og:image file be?", "a": "Facebook allows 8 MB, LinkedIn 5 MB, and WhatsApp asks for less than 600 KB. Stay under 600 KB and one file works everywhere."}]
---

# OG image size: check your file against the platform limits

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2026-12-28">28 December 2026</time></p>

<p class="lead">Make your og:image 1200 x 630 pixels and keep the file under 600 KB. Drop in the image you have to see what each platform's rules say about it:</p>

<OgImageCheck />

## The limits, platform by platform

| Platform | Size in pixels | File |
| --- | --- | --- |
| Facebook | 1200 x 630 or more | 8 MB at most |
| LinkedIn | 1200 x 627 or more | 5 MB at most |
| WhatsApp | 300 wide or more | under 600 KB |
| X, large card | 300 x 157 to 4096 x 4096 | under 5 MB |

The [Open Graph protocol](https://ogp.me/) itself sets no size. These rules come from the platforms, read on 28 December 2026:

- **[Facebook](https://developers.facebook.com/documentation/sharing/webmasters/images)** accepts images from 200 x 200 pixels. Below 600 x 315 the preview is much smaller. It asks for a ratio close to 1.91:1, which it shows without cropping.
- **[LinkedIn](https://www.linkedin.com/help/linkedin/answer/a521928)** recommends 1.91:1 too. An image less than 401 pixels wide becomes a thumbnail.
- **[WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/link-previews)** wants a width of no more than four times the height. The page's `<head>` must also sit in the first 300 KB of the HTML.
- **X** uses 2:1 for its large card, so it trims a 1200 x 630 image by about 5% of the height. It does not support SVG. The page with these rules now redirects to the developer home page, so the numbers here come from a staff member [quoting it in X's forum](https://devcommunity.x.com/t/images-are-cropped-on-twitter-post/98040/2) in 2017.

## Why 1200 x 630

600 x 315 is the smallest size that gets a large preview on Facebook. 1200 x 630 is exactly twice that, so it stays sharp on high resolution screens. It also clears LinkedIn's minimum by three pixels of height.

## The og:image tags

```html
<meta property="og:image" content="https://example.com/og/post.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="Title of the post on a dark background" />
<meta name="twitter:card" content="summary_large_image" />
```

Use an absolute HTTPS URL. With `og:image:width` and `og:image:height` in place, Facebook can show the image on the first share, without downloading and processing it first.

## Keep it light

WhatsApp has the strictest limit, 600 KB. A card made of text and flat colour fits in a few dozen kilobytes: the 1200 x 630 PNG card in [our OG image generator post](/blog/og-image-generator) came to 22 KB. A photo is bigger; in [our PNG and WebP tests](/blog/webp-vs-png), a photo-heavy screenshot was 547 KB as PNG and 120 KB as JPEG at quality 80. For photos, JPEG keeps the file well under the limit.

## Design for the crop

Previews are shown at many sizes, sometimes cropped to a square or shown as a small thumbnail next to the title. Keep text large, keep it away from the edges, and do not repeat the page title in tiny type; the platform shows the title next to the image anyway.

## Getting exactly 1200 x 630

- **From a template:** render HTML at a 1200 x 630 viewport and take a screenshot, as in [generating Open Graph images from HTML](/blog/og-image-generator).
- **From a screenshot of a page:** Shotsnap's [free screenshot API](/free-screenshot-api/) returns images at twice the requested viewport, so `width=600&height=315` gives a 1200 x 630 PNG. The endpoint allows 7 requests per 10 minutes per IP address, so create the image once and host the file rather than pointing og:image at the endpoint.
- **From an existing image:** the checker above makes a 1200 x 630 JPEG. In Node.js, resize and crop to 1200 x 630, for example with sharp: `sharp(input).resize(1200, 630, { fit: 'cover' }).toFile('og.png')`.

## After you publish

Open the image URL by itself and check that it answers 200 with an image content type. Meta caches images by URL, so its guide says to give a changed image a new URL and to keep the old file online for posts that still reference it. Its Sharing Debugger fetches a page again and shows the preview before anyone shares it; note also that, per the same guide, its crawler only accepts gzip and deflate encodings.

## FAQ

### What is the best OG image size?

1200x630 pixels, saved under 600 KB. That meets the published rules of Facebook, LinkedIn and WhatsApp, and X only trims about 5 percent of the height.

### What are the og:image dimensions for a square image?

No platform here asks for a square one. A 1080x1080 image is narrower than LinkedIn's minimum, and a crop to 1.91:1 takes 48 percent off its height.

### What is the minimum og:image size?

Facebook accepts 200x200 pixels and shows a small preview below 600x315. LinkedIn asks for at least 1200x627, WhatsApp for a width of 300 pixels or more.

### How large can an og:image file be?

Facebook allows 8 MB, LinkedIn 5 MB, and WhatsApp asks for less than 600 KB. Stay under 600 KB and one file works everywhere.

## Related posts

- [Open Graph tags: what they do, and a box that writes them](/blog/open-graph-tags)
- [Generating Open Graph images from HTML with a headless browser](/blog/og-image-generator)
- [WebP vs PNG: see both sizes for your image and convert it](/blog/webp-vs-png)
- [Free website screenshot API: no key, one URL](/free-screenshot-api/)
- [All posts](/blog/)

<script setup>
import OgImageCheck from '../.vitepress/theme/OgImageCheck.vue'
</script>
