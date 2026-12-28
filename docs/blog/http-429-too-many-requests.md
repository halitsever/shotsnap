---
title: "Error 429 Too Many Requests: When Can You Try Again?"
titleTemplate: false
description: "Error 429 means you sent too many requests in a short time. Paste the answer of the server to see when you can try again, and fix it as visitor or developer."
headline: "Error 429: too many requests, and when to try again"
date: "2026-11-28"
updated: "2026-12-28"
keyword: "429 too many requests"
faq: [{"q": "How do I fix error 429?", "a": "Stop reloading, wait a few minutes and try once. Turn off your VPN or use another network, because the limit often counts by IP address. Developers read the Retry-After header and wait that long."}, {"q": "Does error 429 mean I am banned?", "a": "No. It is a limit for a period of time. A ban usually shows up as error 403."}, {"q": "What does 429 Too Many Requests mean?", "a": "The server is rate limiting you: you sent more requests than it allows in a period of time. RFC 6585 defines the status. Waiting and sending fewer requests fixes it."}, {"q": "How long does a 429 error last?", "a": "Until the server's window resets. If the response has a Retry-After header, it tells you how long to wait. Without one, back off and try again later."}, {"q": "Is a 429 error my fault or the server's?", "a": "It is a limit the server applies on purpose, usually per IP address, account or API key. Other users behind the same IP address can use up a shared limit too."}]
---

# Error 429: too many requests, and when to try again

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time>, updated <time datetime="2026-12-28">28 December 2026</time></p>

<p class="lead">Error 429 means that you, or someone on your network, sent too many requests in a short time. The site works and you are not banned. Wait a little and try again. How long? If you have the answer of the server, paste it here:</p>

<RetryClock />

The text stays in your browser.

## Error 429 on a website, in an app or a game

1. **Stop reloading.** Many limits count every try, so each reload can make it longer.
2. **Wait a few minutes**, then try once.
3. **Close other tabs** of the same site, and extensions that reload or check it.
4. **Turn off your VPN**, or switch from Wi-Fi to mobile data. Limits often count by IP address, and you share that address with others.
5. **Still there after an hour?** Look at the status page of the service. The limit may sit on your account, or the service itself has a problem.

Clearing cookies rarely helps when the limit counts by IP address.

## Where the waiting time is written

| Header | What it holds |
| --- | --- |
| `Retry-After` | Seconds, or a date |
| `x-ratelimit-reset` | GitHub: a Unix time |
| `x-ratelimit-reset-requests` | OpenAI: a time such as `6m0s` |
| `anthropic-ratelimit-requests-reset` | Claude API: a date |
| `RateLimit` | New standard, still a draft |

Take `Retry-After` first when it is there. The OpenAI and Claude reset headers say when the *whole* limit is back, and OpenAI tells you [not to plan a retry with them](https://developers.openai.com/api/docs/guides/rate-limits). GitHub sends [403 or 429](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) for the same limit.

**Some 429 errors don't go away by waiting.** OpenAI also uses the code for billing errors, and the [Claude API](https://platform.claude.com/docs/en/api/rate-limits) for a reached spend limit. Read the message in the body. If it talks about quota, credits or spending, look at your account.

## A real 429 answer

Shotsnap's [free screenshot API](/free-screenshot-api/) allows 7 requests per 10 minutes per IP address. We sent requests one after another on 28 November 2026; numbers 1 to 7 returned PNG images and number 8 returned this:

```txt
HTTP/2 429
cache-control: private, no-store, max-age=0
content-type: text/plain; charset=utf-8
server: Vercel
x-vercel-mitigated: deny
content-length: 75
```

with the body `Too Many Requests`. Two details matter for client code. The body is text, not an image. And there is no `Retry-After` header, so the client has to know the window, 10 minutes here, from the documentation.

## Fix it in your code

**Check the status before using the body.** A 429 body is an error message. Writing it to `screenshot.png` gives you a broken file. With curl, `-f` makes it fail instead:

```bash
curl -f -o shot.png "https://shotsnap.vercel.app/api/screenshot?page=https%3A%2F%2Fexample.com&width=1280&height=720"
```

**Wait, then retry a few times at most.** Read `Retry-After` when the server sends it, and otherwise wait longer after each failure (exponential backoff):

```js
/** Seconds or an HTTP date; null when the header is missing or unreadable. */
function retryAfterMs(value) {
  if (!value) return null
  if (/^\d+$/.test(value.trim())) return Number(value) * 1000
  const date = Date.parse(value)
  return Number.isNaN(date) ? null : Math.max(0, date - Date.now())
}

async function fetchWithRetry(url, { tries = 4, fallbackMs = 1000 } = {}) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url)
    if (res.status !== 429 || attempt === tries) return res
    const wait = retryAfterMs(res.headers.get('retry-after')) ?? fallbackMs * 2 ** (attempt - 1)
    await new Promise((resolve) => setTimeout(resolve, wait))
  }
}
```

We ran it against a local Express server that answered 429 twice, first with `Retry-After: 2` and then with an HTTP date one second ahead. The helper waited 2 seconds, then 0.8 seconds (dates only have whole-second precision), and got its 200 after 3.3 seconds.

**Spread requests out.** If you know the limit, pace yourself under it instead of hitting it and retrying. For Shotsnap that means no more than 7 screenshots per 10 minutes from one IP address, about 1,000 a day.

**Cache results.** The same URL rarely needs a new screenshot every minute. Shotsnap's successful responses already carry `Cache-Control: public, immutable, max-age=86400`.

**Do not retry in a tight loop.** Every retry inside the window is another request counted against you, and some limiters extend the block for clients that keep hammering.

## Using the shotsnap npm package

The [shotsnap](/) package checks the status code. While rate limited, `takeScreenshot` rejects with a `ShotsnapError` whose message is `Screenshot API answered HTTP 429 Too Many Requests`, and with `saveFile: true` it writes nothing. The error has the `status` and the raw `retryAfter` header, which is `null` on this endpoint:

```js
import { takeScreenshot, ShotsnapError } from 'shotsnap'

try {
  await takeScreenshot({ pageUrl: 'https://example.com', saveFile: true, fileName: 'example.png' })
} catch (error) {
  if (!(error instanceof ShotsnapError) || error.status !== 429) throw error
  // No Retry-After here, so wait out the 10 minute window.
}
```

Version 0.2.2 did not check it. We called `takeScreenshot` with `saveFile: true` while rate limited: it returned a 75-byte Buffer holding the text `Too Many Requests` and wrote that to the PNG file. On that version, check that the result starts with the PNG signature, the bytes `89 50 4E 47 0D 0A 1A 0A`.

## When your own server sends it

If your own API returns 429s that users report:

- Say what the limit is, in the docs and ideally in the response.
- Send `Retry-After` so clients can wait the right amount instead of guessing.
- Pick the key on purpose. Per-IP limits punish everyone behind one office or mobile carrier address; per-key limits need sign-up.
- Return 429 rather than 403 or 500 so clients know a retry later can work.

## When the limit is too low for you

A free shared endpoint is meant for a handful of screenshots. If you need hundreds an hour, run the browser yourself: [Puppeteer or a hosted API](/puppeteer-screenshot.html) compares the two, and [screenshots on AWS Lambda](/blog/screenshots-aws-lambda) covers serverless.

## FAQ

### How do I fix error 429?

Stop reloading, wait a few minutes and try once. Turn off your VPN or use another network, because the limit often counts by IP address. Developers read the Retry-After header and wait that long.

### Does error 429 mean I am banned?

No. It is a limit for a period of time. A ban usually shows up as error 403.

### What does 429 Too Many Requests mean?

The server is rate limiting you: you sent more requests than it allows in a period of time. RFC 6585 defines the status. Waiting and sending fewer requests fixes it.

### How long does a 429 error last?

Until the server's window resets. If the response has a Retry-After header, it tells you how long to wait. Without one, back off and try again later.

### Is a 429 error my fault or the server's?

It is a limit the server applies on purpose, usually per IP address, account or API key. Other users behind the same IP address can use up a shared limit too.

## Related posts

- [The Retry-After header: reading it and sending it](/blog/retry-after-header)
- [Free website screenshot API: no key, one URL](/free-screenshot-api/)
- [Website screenshots on AWS Lambda without bundling Chrome](/blog/screenshots-aws-lambda)
- [All posts](/blog/)

<script setup>
import RetryClock from '../.vitepress/theme/RetryClock.vue'
</script>
