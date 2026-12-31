<script setup lang="ts">
import { computed, onBeforeUnmount, reactive, ref } from 'vue'
import { toImage, type Result } from './html-image'

const SAMPLE = `<style>
  body { margin: 0; font-family: system-ui, sans-serif }
  .card { padding: 32px; background: #14532d; color: #fff }
  h1 { margin: 0 0 8px; font-size: 32px }
  p { margin: 0; opacity: .85 }
</style>
<div class="card">
  <h1>Order #1042</h1>
  <p>3 items, ready for pickup</p>
</div>`

const html = ref(SAMPLE)
const o = reactive({ width: 600, height: '' as number | '', scale: 2, type: 'png' as 'png' | 'jpeg', white: false })
const busy = ref(false)
const error = ref('')
const result = ref<Result | null>(null)
const url = ref('')
const file = computed(() => `image.${o.type === 'jpeg' ? 'jpg' : 'png'}`)
const doneFile = ref('image.png')

function clear() {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ''
  result.value = null
}
onBeforeUnmount(clear)

async function open(event: Event) {
  const picked = (event.target as HTMLInputElement).files?.[0]
  if (picked) html.value = await picked.text()
}

async function run() {
  error.value = ''
  clear()
  const width = Math.round(Number(o.width))
  const height = Math.round(Number(o.height) || 0)
  if (!html.value.trim()) return void (error.value = 'Paste some HTML first.')
  if (!(width >= 1 && width <= 8000) || height < 0) return void (error.value = 'Enter a width between 1 and 8000 pixels.')
  busy.value = true
  try {
    const r = await toImage(html.value, { ...o, width, height })
    result.value = r
    doneFile.value = file.value
    url.value = URL.createObjectURL(r.blob)
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'The browser could not draw this HTML.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="hp">
    <label class="hp-label" for="hp-html">Your HTML and CSS</label>
    <textarea id="hp-html" v-model="html" rows="10" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off"></textarea>
    <label class="hp-file">Or open a file <input type="file" accept=".html,.htm,text/html" @change="open"></label>
    <div class="hp-row">
      <label>Width <input v-model="o.width" type="number" min="1" max="8000" inputmode="numeric"></label>
      <label>Height <input v-model="o.height" type="number" min="1" inputmode="numeric" placeholder="auto"></label>
      <label>Scale <select v-model.number="o.scale"><option :value="1">1x</option><option :value="2">2x</option><option :value="3">3x</option></select></label>
      <label>Save as <select v-model="o.type"><option value="png">PNG</option><option value="jpeg">JPG</option></select></label>
    </div>
    <label v-if="o.type === 'png'" class="hp-check"><input v-model="o.white" type="checkbox"> White background instead of transparent</label>
    <button type="button" class="hp-main" :disabled="busy" @click="run">{{ busy ? 'Drawing…' : 'Make the image' }}</button>
    <div aria-live="polite">
      <p v-if="error" class="hp-error">{{ error }}</p>
      <template v-if="result">
        <p class="hp-done"><a :href="url" :download="doneFile">Download {{ doneFile }}</a> {{ result.width }} x {{ result.height }} pixels, {{ Math.max(1, Math.round(result.blob.size / 1024)) }} KB</p>
        <img :src="url" alt="Your HTML as an image">
        <p v-if="result.missing.length">Not in the image, because the address is relative or the other site does not allow it: <code>{{ result.missing.slice(0, 5).join(', ').slice(0, 300) }}</code></p>
        <p v-if="result.scripts">Your HTML has JavaScript. It does not run here, so anything it draws is missing. Use Puppeteer or Playwright for that.</p>
      </template>
    </div>
    <p class="hp-note">Everything happens in your browser. The HTML is not uploaded.</p>
  </div>
</template>

<style scoped>
.hp { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); font-size: 15px; }
.hp p { margin: 12px 0 0; line-height: 1.6; overflow-wrap: anywhere; }
.hp-label { display: block; margin-bottom: 8px; font-weight: 600; }
.hp textarea { display: block; width: 100%; padding: 12px 14px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font: 14px/1.55 var(--vp-font-family-mono); resize: vertical; }
.hp-file { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; margin-top: 12px; }
.hp-file input { max-width: 100%; font-size: 14px; }
.hp-row { display: flex; flex-wrap: wrap; gap: 12px 18px; margin-top: 14px; }
.hp-row label { display: flex; align-items: center; gap: 8px; }
.hp-row input { width: 86px; }
.hp-row input, .hp select { height: 40px; padding: 0 10px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 16px; }
.hp select { appearance: auto; }
.hp-check { display: flex; align-items: center; gap: 10px; min-height: 40px; margin-top: 8px; }
.hp-check input { flex: none; width: 18px; height: 18px; accent-color: var(--vp-c-brand-1); }
.hp .hp-main { min-height: 44px; margin-top: 12px; padding: 0 18px; border-radius: 8px; background: var(--vp-c-brand-1); color: var(--vp-c-bg); font-weight: 600; }
.hp .hp-main:disabled { opacity: 0.6; }
.hp .hp-error { font-weight: 600; }
.hp .hp-done a { margin-right: 10px; font-weight: 600; }
.hp img { max-width: 100%; margin-top: 12px; border: 1px solid var(--vp-c-divider); }
.hp .hp-note { color: var(--vp-c-text-2); font-size: 14px; }
.hp :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
@media (max-width: 560px) { .hp { padding: 14px; } }
</style>
