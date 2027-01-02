---
title: "What Is chrome-headless-shell? Chrome's Old Headless Mode Explained"
titleTemplate: false
description: "chrome-headless-shell is Chrome's old headless mode as its own binary: what the .exe is, where to download it, the sandbox error, Puppeteer and Playwright."
headline: "chrome-headless-shell: what it is and how to download it"
date: "2026-11-28"
updated: "2026-12-22"
keyword: "chrome headless shell"
faq: [{"q": "What is chrome-headless-shell?", "a": "It is Chrome's old headless mode, published as a standalone binary through Chrome for Testing since Chrome 120. Since Chrome 132 it is the only way to get the old mode."}, {"q": "What is chrome-headless-shell.exe?", "a": "The Windows build of the same binary. Puppeteer, Playwright or a tool built on them downloads it and starts it to load pages in the background. It stops when the script closes the browser."}, {"q": "Where do I download chrome-headless-shell?", "a": "From Chrome for Testing. npx @puppeteer/browsers install chrome-headless-shell@stable downloads and unpacks it for your platform; the zips for Linux, macOS and Windows are also listed in Chrome for Testing's JSON endpoints. There is no npm or apt package of that name."}, {"q": "How do I use chrome-headless-shell with Puppeteer?", "a": "Launch with headless: 'shell'. Puppeteer's default, headless: true, uses the new headless Chrome."}, {"q": "Why does chrome-headless-shell fail with No usable sandbox?", "a": "Recent Ubuntu releases block unprivileged user namespaces through AppArmor unless a profile allows them. Ubuntu ships one for installed Chrome; a downloaded chrome-headless-shell has none."}]
---

# chrome-headless-shell: what it is and how to download it

<p class="post-meta">By <a href="https://halit.org">Halit Sever</a> · <time datetime="2026-11-28">28 November 2026</time></p>

<p class="lead">chrome-headless-shell is the old headless Chrome, shipped as its own binary. It is not the Chrome browser you know but a lighter program built on Chromium's content module, and Google recommends it for jobs like automated screenshots and scraping. If you found <code>chrome-headless-shell.exe</code> or a <code>chromium_headless_shell</code> folder on your machine, a Puppeteer or Playwright install put it there.</p>

## Why it exists

Chrome used to contain two headless implementations. `--headless` started the old one, a separate, lighter browser that shared little code with real Chrome. In Chrome 112 a new headless mode arrived (`--headless=new`) that is the real Chrome browser without a window.

To keep both available, Google split the old one out. Per [Chrome's chrome-headless-shell announcement](https://developer.chrome.com/blog/chrome-headless-shell), the standalone binary has been published through Chrome for Testing since Chrome 120. [Chrome's headless docs](https://developer.chrome.com/docs/chromium/headless) add that since Chrome 132.0.6793.0 the old mode is available **only** as `chrome-headless-shell`; `--headless` in Chrome now always means the new mode.

## How it differs from headless Chrome

| | chrome-headless-shell | Chrome with `--headless` |
| --- | --- | --- |
| What it is | A wrapper around Chromium's `//content` module | The real Chrome browser without a window |
| Dependencies | Substantially fewer; no X11 or Wayland, no D-Bus | Those of desktop Chrome |
| Recommended for | Automated screenshots, scraping | High-accuracy end-to-end tests, extension tests |
| Matches what users see | Close, not identical | Yes |

Those recommendations come from Google's announcement. The shell is further from the Chrome your visitors use, but it needs less to run.

## The names you see: .exe, chromium_headless_shell, headless_shell

The same program turns up under several names:

- **`chrome-headless-shell`**, and **`chrome-headless-shell.exe`** on Windows, is the binary Google publishes through Chrome for Testing. Puppeteer downloads it into its cache folder (`~/.cache/puppeteer` by default) the first time you install it.
- **`chromium_headless_shell-<revision>`** is the folder Playwright downloads it into, inside `ms-playwright` (`~/.cache/ms-playwright` on Linux, `~/Library/Caches/ms-playwright` on macOS, `%USERPROFILE%\AppData\Local\ms-playwright` on Windows). On our machine, `chromium_headless_shell-1248` held `chrome-headless-shell-linux64/chrome-headless-shell`, which reported itself as Google Chrome for Testing 156.
- **`headless_shell`** is the name of the Chromium build target, and the binary name in older builds and in Docker images such as `chromedp/headless-shell`. The license file in Playwright's folder is still called `LICENSE.headless_shell`.

A `chrome-headless-shell.exe` process in Task Manager belongs to a test runner, scraper or screenshot tool built on Puppeteer or Playwright. It should exit when the script calls `browser.close()`; ones that stay usually come from scripts that crashed before that line. If you never installed such a tool, check where the file lives before you trust it.

## How much smaller it is

Measured on Linux, on disk:

| Build | Size |
| --- | --- |
| Playwright `chromium_headless_shell-1248` | 273 MB |
| Playwright full `chromium-1248` | 403 MB |
| Google Chrome 157, installed from the .deb | 452 MB |

The bigger saving is in system packages: the shell skips X11, Wayland and D-Bus, so container images need fewer libraries.

## Download chrome-headless-shell for Linux, Windows or Mac

There is no `chrome-headless-shell` package on npm or in apt; npm answers 404 for that name. Google publishes the binary through Chrome for Testing, as one zip per platform. The Puppeteer browsers tool picks the right zip, unpacks it and prints the path to the binary:

```bash
npx @puppeteer/browsers install chrome-headless-shell@stable
npx @puppeteer/browsers install chrome-headless-shell@stable --platform win64
```

`--platform` takes `linux`, `linux_arm`, `mac`, `mac_arm`, `win32` or `win64`, so a Linux CI machine can fetch the Windows build too. Files go into the current folder unless you pass `--path`. `@stable` can be `@beta` or a major version such as `@159`.

To fetch the zip without Node, read the current version from Chrome for Testing's [last-known-good-versions-with-downloads.json](https://googlechromelabs.github.io/chrome-for-testing/last-known-good-versions-with-downloads.json). Every download URL follows one pattern:

```text
https://storage.googleapis.com/chrome-for-testing-public/<version>/<platform>/chrome-headless-shell-<platform>.zip
```

On 22 December 2026 the Stable version there was 159.0.8154.112, with these zips:

| Platform | File | Download size |
| --- | --- | --- |
| Linux x64 | `chrome-headless-shell-linux64.zip` | 132 MB |
| Linux ARM64 | `chrome-headless-shell-linux-arm64.zip` | 130 MB |
| macOS Apple silicon | `chrome-headless-shell-mac-arm64.zip` | 106 MB |
| macOS Intel | `chrome-headless-shell-mac-x64.zip` | 112 MB |
| Windows 64-bit | `chrome-headless-shell-win64.zip` | 130 MB |
| Windows 32-bit | `chrome-headless-shell-win32.zip` | 120 MB |

Playwright users don't need any of this: `npx playwright install --only-shell` downloads the shell build that matches their Playwright version (see below).

## Running it

The binary takes the same screenshot flags as Chrome:

```bash
./chrome-headless-shell --screenshot=shot.png --window-size=1280,720 https://example.com
```

Without `--window-size` the shell gave an 800x600 image, where Chrome 157 gave 780x493. [Headless Chrome command-line screenshots](/blog/what-is-headless-chrome) lists the other flags; `--virtual-time-budget` and `--hide-scrollbars` work the same in the shell.

## "No usable sandbox!" on Ubuntu

On our Ubuntu 26.04 based machine the downloaded shell stopped at once:

```text
FATAL:content/browser/zygote_host/zygote_host_impl_linux.cc:130] No usable sandbox!
```

Recent Ubuntu releases block unprivileged user namespaces through AppArmor unless a profile allows them (`kernel.apparmor_restrict_unprivileged_userns = 1`). Installed Chrome worked on the same machine because Ubuntu's apparmor package ships a profile, `/etc/apparmor.d/chrome`, that allows `userns` for `/opt/google/chrome/chrome`. A shell downloaded into a cache folder has no such profile. The error links to [Chromium's AppArmor notes](https://chromium.googlesource.com/chromium/src/+/main/docs/security/apparmor-userns-restrictions.md), and the clean fix is a profile like Chrome's that names the shell's path. `--no-sandbox` also makes it run, but it turns off a security layer, so keep it to containers that only load pages you trust.

## Puppeteer and Playwright

**Puppeteer** selects it with the `headless` option:

```js
await puppeteer.launch({ headless: true })     // new headless Chrome, the default
await puppeteer.launch({ headless: 'shell' })  // chrome-headless-shell
await puppeteer.launch({ headless: false })    // a visible window
```

**Playwright** uses a chromium headless shell for headless runs by default, according to its [browsers docs](https://playwright.dev/docs/browsers). To use the new headless mode instead, launch with `channel: 'chromium'`. On CI, `npx playwright install --only-shell` downloads only the shell, and `--no-shell` skips it when you use the new mode.

## Which one for screenshots

- **Screenshots of public pages, many of them, in containers:** the shell. Fewer dependencies and Google's own recommendation for this job.
- **Screenshots that must match what a real Chrome user sees,** or pages that behave differently for automated browsers: new headless Chrome.
- **Serverless functions:** packaged builds such as `@sparticuz/chromium` are built for this; see [screenshots on AWS Lambda](/blog/screenshots-aws-lambda).

## Or no browser at all

[Shotsnap](/) takes the browser off your side entirely: the URL goes to a hosted service and a PNG comes back. It fits occasional captures of public URLs, free with a limit of 7 requests per 10 minutes per IP address, then HTTP 429. See the [free screenshot API](/free-screenshot-api/) page.

## FAQ

### What is chrome-headless-shell?

It is Chrome's old headless mode, published as a standalone binary through Chrome for Testing since Chrome 120. Since Chrome 132 it is the only way to get the old mode.

### What is chrome-headless-shell.exe?

The Windows build of the same binary. Puppeteer, Playwright or a tool built on them downloads it and starts it to load pages in the background. It stops when the script closes the browser.

### Where do I download chrome-headless-shell?

From Chrome for Testing. `npx @puppeteer/browsers install chrome-headless-shell@stable` downloads and unpacks it for your platform; the zips for Linux, macOS and Windows are also listed in Chrome for Testing's JSON endpoints. There is no npm or apt package of that name.

### How do I use chrome-headless-shell with Puppeteer?

Launch with `headless: 'shell'`. Puppeteer's default, `headless: true`, uses the new headless Chrome.

### Why does chrome-headless-shell fail with No usable sandbox?

Recent Ubuntu releases block unprivileged user namespaces through AppArmor unless a profile allows them. Ubuntu ships one for installed Chrome; a downloaded chrome-headless-shell has none.

## Related posts

- [Headless Chrome from the command line: screenshots, PDF and HTML](/blog/what-is-headless-chrome)
- [Playwright vs Puppeteer, with a code converter](/blog/playwright-vs-puppeteer-screenshots)
- [Website screenshots on AWS Lambda without bundling Chrome](/blog/screenshots-aws-lambda)
- [WebP vs PNG: see both sizes for your image and convert it](/blog/webp-vs-png)
- [Error 429: too many requests, and when to try again](/blog/http-429-too-many-requests)
- [All posts](/blog/)
