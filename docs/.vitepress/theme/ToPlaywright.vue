<script setup lang="ts">
import { computed, ref } from 'vue'
import { toPlaywright } from './to-playwright'

const SAMPLE = `import puppeteer from 'puppeteer'

const browser = await puppeteer.launch({ headless: 'new' })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 2 })
await page.goto('https://example.com', { waitUntil: 'networkidle0' })
await page.waitForSelector('h1', { visible: true })
await page.screenshot({ path: 'page.png', fullPage: true })
await browser.close()`

const source = ref(SAMPLE)
const copied = ref(false)
const result = computed(() => toPlaywright(source.value))
const summary = computed(() => {
  const { changes, notes } = result.value
  if (!source.value.trim()) return 'Paste some Puppeteer code first.'
  if (!changes && !notes.length) return 'Nothing here needs a change.'
  const made = changes === 1 ? '1 change made' : `${changes} changes made`
  if (!notes.length) return `${made}.`
  const look = `ook at ${notes.length === 1 ? 'this' : `these ${notes.length}`} yourself:`
  return changes ? `${made}. L${look}` : `L${look}`
})

async function copy() {
  try {
    await navigator.clipboard.writeText(result.value.code)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="pw">
    <label for="pw-in">Puppeteer code</label>
    <textarea id="pw-in" v-model="source" rows="10" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea>
    <div aria-live="polite">
      <p>{{ summary }}</p>
      <ul v-if="result.notes.length"><li v-for="n in result.notes" :key="n">{{ n }}</li></ul>
    </div>
    <template v-if="result.code">
      <div class="pw-head"><strong>Playwright code</strong> <button type="button" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button></div>
      <pre tabindex="0"><code>{{ result.code }}</code></pre>
    </template>
    <p class="pw-note">The code is changed in your browser. It is not uploaded.</p>
  </div>
</template>

<style scoped>
.pw { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); font-size: 15px; }
.pw label { display: block; margin-bottom: 8px; font-weight: 600; }
.pw textarea, .pw pre { display: block; width: 100%; margin: 0; padding: 12px 14px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font: 14px/1.55 var(--vp-font-family-mono); }
.pw textarea { font-size: 16px; resize: vertical; }
.pw pre { max-height: 420px; overflow: auto; }
.pw pre code { padding: 0; background: none; color: inherit; font: inherit; }
.pw p { margin: 14px 0 0; line-height: 1.6; }
.pw ul { margin: 8px 0 0; padding-left: 20px; }
.pw li { overflow-wrap: anywhere; }
.pw-head { display: flex; align-items: center; justify-content: space-between; margin: 18px 0 8px; }
.pw-head button { min-height: 40px; padding: 0 16px; border-radius: 8px; background: var(--vp-c-brand-1); color: var(--vp-c-bg); font-weight: 600; }
.pw .pw-note { color: var(--vp-c-text-2); font-size: 14px; }
.pw :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
@media (min-width: 700px) { .pw textarea { font-size: 14px; } }
@media (max-width: 560px) { .pw { padding: 14px; } }
</style>
