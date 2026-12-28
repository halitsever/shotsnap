---
title: "Open Graph Protocol: Tags, Examples and a Generator"
titleTemplate: false
description: "The Open Graph protocol in plain words: the four required tags, examples for a page and an article, and a box that writes your tags or checks a page's source."
headline: "Open Graph tags: what they do, and a box that writes them"
date: "2026-12-28"
keyword: "open graph protocol"
faq: [{"q": "What is the Open Graph protocol?", "a": "A set of meta tags in the head of a page. They tell apps like Facebook, LinkedIn and Slack which title, text and picture to show when someone shares the link."}, {"q": "Which Open Graph tags are required?", "a": "Four: og:title, og:type, og:image and og:url. og:description, og:site_name and og:locale are optional, and the protocol recommends them."}, {"q": "Do Open Graph tags help SEO?", "a": "Google doesn't list them as a ranking factor. It does read them: og:title can become the title in the results, og:site_name the site name, and og:image the picture."}, {"q": "Is it property or name?", "a": "property, as in meta property=\"og:title\". The tags for X are different, they use name, as in meta name=\"twitter:card\"."}, {"q": "Can a page have more than one og:image?", "a": "Yes, repeat the tag. The first one wins when an app can only show one. Put og:image:width, height and alt right after the image they belong to."}]
---

# Open Graph tags: what they do, and a box that writes them

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-12-28">28 December 2026</time></p>

<p class="lead">Open Graph tags decide what people see when your link is shared: the title, a short text and a picture. Fill in the fields and copy the tags into the head of your page, or paste the source of a page to check it.</p>

<OgTags />

Everything happens in your browser. The box reads text only, it doesn't open your page or load the image. To check the picture itself, use the [Open Graph image checker](/blog/open-graph-image-size).

## The four required tags

The [Open Graph protocol](https://ogp.me/) asks for these on every page:

| Tag | What goes in |
| --- | --- |
| `og:title` | The title, without your site name |
| `og:type` | `website`, or `article` for a post |
| `og:image` | Full address of the picture |
| `og:url` | Full address of the page, the canonical one |

Three more are optional and recommended: `og:description` with one or two sentences, `og:site_name`, and `og:locale` such as `en_GB`. Without it, the language counts as `en_US`. If you set an image, the protocol also wants `og:image:alt`, a description of what the picture shows.

## Examples

A home page:

```html
<meta property="og:title" content="Shotsnap" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://projects.halit.org/shotsnap/" />
<meta property="og:image" content="https://example.com/og/home.png" />
<meta property="og:image:alt" content="A web page turned into an image" />
```

A blog post. The protocol has extra tags for articles, and they start with `article:` instead of `og:`:

```html
<meta property="og:title" content="How to scroll up in tmux" />
<meta property="og:type" content="article" />
<meta property="og:url" content="https://example.com/tmux-scroll" />
<meta property="og:image" content="https://example.com/og/tmux-scroll.png" />
<meta property="article:published_time" content="2026-12-28" />
```

## Do Open Graph tags matter for SEO?

Google doesn't list them as a ranking factor. It does use them for how a result looks:

- **Title.** `og:title` is one of the [sources for the title link](https://developers.google.com/search/docs/appearance/title-link), next to the title element and the headings.
- **Site name.** On the home page, Google [also considers](https://developers.google.com/search/docs/appearance/site-names) `og:site_name`. Structured data of the type WebSite is the stronger signal.
- **Picture.** `og:image` is one way to [name your preferred image](https://developers.google.com/search/docs/appearance/google-images). Here Google's advice clashes with the usual social card: it asks you to avoid logos and images with a lot of text.

## Mistakes the box finds

- **A relative image address.** `/og.png` works in an `img` tag. An app that reads your page from outside needs `https://` and your domain.
- **`name` instead of `property`.** Some apps forgive it. The protocol only knows `property`.
- **The same tag twice.** A theme and a plugin often both add tags. The first one from the top counts.
- **No `og:url`.** The protocol uses this address as the permanent ID of the page, so leave out tracking parameters.

One mistake no source check can find: tags that JavaScript adds later. In the browser's inspector they look fine. Use **View source** instead, because that is closer to what an app gets when it fetches your page.

## The tags for X

X reads its own tags, and they use `name`:

```html
<meta name="twitter:card" content="summary_large_image" />
```

This line asks for the large picture. The box adds it when you set an image.

## FAQ

### What is the Open Graph protocol?

A set of meta tags in the head of a page. They tell apps like Facebook, LinkedIn and Slack which title, text and picture to show when someone shares the link.

### Which Open Graph tags are required?

Four: og:title, og:type, og:image and og:url. og:description, og:site_name and og:locale are optional, and the protocol recommends them.

### Do Open Graph tags help SEO?

Google doesn't list them as a ranking factor. It does read them: og:title can become the title in the results, og:site_name the site name, and og:image the picture.

### Is it property or name?

property, as in `meta property="og:title"`. The tags for X are different, they use name, as in `meta name="twitter:card"`.

### Can a page have more than one og:image?

Yes, repeat the tag. The first one wins when an app can only show one. Put og:image:width, height and alt right after the image they belong to.

## Related posts

- [Open Graph image size, with a checker for your file](/blog/open-graph-image-size)
- [Generating Open Graph images from HTML with a headless browser](/blog/og-image-generator)
- [WebP vs PNG: see both sizes for your image and convert it](/blog/webp-vs-png)
- [All posts](/blog/)

<script setup>
import OgTags from '../.vitepress/theme/OgTags.vue'
</script>
