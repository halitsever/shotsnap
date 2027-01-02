---
title: "Retry-After Header: How to Read It, and Who Waits for It"
titleTemplate: false
description: "Retry-After says how long to wait after a 429 or 503, in seconds or as a date. Which clients follow it, tested, and why it can be null in the browser."
headline: "Reading and sending the Retry-After HTTP header"
date: "2026-11-28"
updated: "2027-01-02"
keyword: "retry-after header"
faq: [{"q": "What is the Retry-After header?", "a": "An HTTP response header that tells the client how long to wait before the next request, either as a number of seconds or as an HTTP date. RFC 9110 defines it."}, {"q": "Is Retry-After in seconds or milliseconds?", "a": "In seconds. Retry-After: 120 means two minutes. OpenAI can add a header of its own, retry-after-ms, that counts in milliseconds."}, {"q": "Is Retry-After required on a 429 response?", "a": "No. RFC 6585 says a 429 response may include it. Many servers send it, some do not, and clients need a fallback wait for the second case."}, {"q": "Does fetch wait for Retry-After automatically?", "a": "No. fetch returns the 429 or 503 response to your code. Reading the header and waiting is up to you. In our test axios did not wait either, and curl only with --retry."}]
---

# Reading and sending the Retry-After HTTP header

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2027-01-02">2 January 2027</time></p>

<p class="lead">Retry-After says how long to wait before the next request. The value is a number of seconds, or a date. You get it with error 429, with 503 and with some redirects.</p>

Got an answer with this header in front of you? [Paste it here](/blog/http-429-too-many-requests), and see the time of the next try.

## The definition

[RFC 9110, section 10.2.3](https://www.rfc-editor.org/rfc/rfc9110#section-10.2.3) defines `Retry-After` as either an HTTP date or a number of seconds:

```txt
Retry-After: 120
Retry-After: Fri, 31 Dec 2027 23:59:59 GMT
```

- With a **503**, it says how long the service is expected to be unavailable.
- With a **3xx redirect**, it says how long the client should wait before following it.
- With a **429**, [RFC 6585](https://www.rfc-editor.org/rfc/rfc6585#section-4) says the response *may* include it to say how long to wait before a new request.

[MDN's Retry-After reference](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Retry-After) describes the same two forms.

The seconds count from the moment of the answer. The date is always in GMT.

## Which clients wait by themselves

We set up a small server that answers the first request with a 429 and `Retry-After: 3`, and watched what came next:

| Client | What it did |
| --- | --- |
| `fetch` in Node.js 26 | Returned the 429 |
| `fetch` in Chrome 159 | Returned the 429 |
| Page opened in Chrome | Showed it, no second try |
| axios | Threw an error |
| `curl` | Showed it, no second try |
| `curl --retry 2` | Waited 3 seconds, tried again |

`curl --retry` understood the date form too. In Python, the `Retry` class of [urllib3](https://urllib3.readthedocs.io/en/stable/reference/urllib3.util.html) follows the header after a 413, 429 or 503.

## Retry-After is null in the browser

You see the header under Network, but `response.headers.get('retry-after')` gives `null`. The browser hides it when the API is on another address. The API has to allow it:

```txt
Access-Control-Expose-Headers: Retry-After
```

With that line, Chrome gave us the value. Without it, we got `null`. If the API isn't yours, call it from your own server.

## Parsing both forms in JavaScript

```js
/** Seconds or an HTTP date; null when the header is missing or unreadable. */
function retryAfterMs(value) {
  if (!value) return null
  if (/^\d+$/.test(value.trim())) return Number(value) * 1000
  const date = Date.parse(value)
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now())
}
```

Three details in there:

1. The seconds form is a plain non-negative integer. Decimal or negative values are not valid, so the regular expression rejects them.
2. `Date.parse` reads the HTTP date format (`Sat, 28 Nov 2026 11:03:59 GMT`). The result can be in the past if the clocks disagree, hence `Math.max(0, ...)`.
3. Anything unreadable returns `null`, so the caller falls back to its own backoff.

We tested it against a local Express server that answered `Retry-After: 2` and then an HTTP date one second ahead. The waits came out as 2 seconds and 0.8 seconds; dates only carry whole seconds, so the second wait is a little shorter than the nominal one second.

## A retry loop that uses it

```js
async function fetchWithRetry(url, { tries = 4, fallbackMs = 1000, maxWaitMs = 60_000 } = {}) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url)
    if (![429, 503].includes(res.status) || attempt === tries) return res
    const hinted = retryAfterMs(res.headers.get('retry-after'))
    const wait = Math.min(hinted ?? fallbackMs * 2 ** (attempt - 1), maxWaitMs)
    await new Promise((resolve) => setTimeout(resolve, wait))
  }
}
```

`maxWaitMs` protects you from a header that says "come back in a day" while a user is waiting on a page. When the hint is longer than you are willing to wait, it is usually better to give up and show a message than to hang.

Some SDKs already retry by themselves. Check what yours does before you add a second layer on top. Only repeat requests that may safely arrive twice: a GET is fine, a payment is not.

## When there is no Retry-After

Plenty of servers leave it out. Shotsnap's [free screenshot API](/free-screenshot-api/) is one: on 28 November 2026, its 429 response carried `cache-control`, `content-type`, `server` and `x-vercel-mitigated: deny`, but no `Retry-After`. The limit is documented instead: 7 requests per 10 minutes per IP address, in fixed windows. A client that knows the window can wait until it resets; one that does not should back off exponentially and stop after a few attempts.

## Sending Retry-After from your own server

In Express, with `limiter` standing in for whatever rate limiter you use:

```js
app.use((req, res, next) => {
  const blockedFor = limiter.secondsUntilReset(req.ip)   // your rate limiter
  if (blockedFor > 0) return res.status(429).set('Retry-After', String(blockedFor)).send('Too Many Requests')
  next()
})
```

Prefer seconds over a date: the client does not need a synced clock to use it. Send the real time left in the window rather than a constant, and keep the body short and readable, since humans read it in logs.

## Related headers

`RateLimit` and `RateLimit-Policy` are an IETF HTTPAPI working group draft for describing a quota before you run out. Several APIs already send older `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset` headers. None of them replace `Retry-After` on the response that actually refuses you. What they hold differs by API: see [the x-ratelimit headers](https://projects.halit.org/temp-mail-plus-api/blog/x-ratelimit-headers).

## FAQ

### What is the Retry-After header?

An HTTP response header that tells the client how long to wait before the next request, either as a number of seconds or as an HTTP date. RFC 9110 defines it.

### Is Retry-After in seconds or milliseconds?

In seconds. `Retry-After: 120` means two minutes. OpenAI can add a header of its own, `retry-after-ms`, that counts in milliseconds.

### Is Retry-After required on a 429 response?

No. RFC 6585 says a 429 response may include it. Many servers send it, some do not, and clients need a fallback wait for the second case.

### Does fetch wait for Retry-After automatically?

No. fetch returns the 429 or 503 response to your code. Reading the header and waiting is up to you. In our test axios did not wait either, and curl only with `--retry`.

## Related posts

- [Error 429: too many requests, and when to try again](/blog/http-429-too-many-requests)
- [Free website screenshot API: no key, one URL](/free-screenshot-api/)
- [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots)
- [All posts](/blog/)
