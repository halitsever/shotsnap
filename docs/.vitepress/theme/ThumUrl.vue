<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { DEVICES, thumUrl, type Format, type Options } from './thum-url'

const o = reactive<Options>({ page: 'https://example.com', width: '', height: '', wait: '', device: '', format: 'png', fullPage: false })
const FORMATS: [Format, string][] = [['png', 'PNG'], ['jpg', 'JPG'], ['base64', 'Base64 text (JPG)'], ['gif', 'GIF with loading animation']]
// phone captures without a wait are sometimes blank
watch(() => o.device, (device) => {
  if (device && !o.wait) o.wait = '3'
})
const url = computed(() => thumUrl(o))
const tag = computed(() => `<img src="${url.value.replace(/&/g, '&amp;').replace(/"/g, '%22')}" alt="">`)
const copied = ref('')

async function copy(name: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = name
    setTimeout(() => (copied.value = ''), 1500)
  } catch {
    copied.value = ''
  }
}
</script>

<template>
  <div class="tu">
    <label class="tu-label" for="tu-page">Page address</label>
    <input id="tu-page" v-model="o.page" type="text" inputmode="url" spellcheck="false" autocapitalize="off" autocomplete="off">
    <pre aria-live="polite"><code>{{ url }}</code></pre>
    <div class="tu-row">
      <button type="button" class="tu-main" @click="copy('url', url)">{{ copied === 'url' ? 'Copied' : 'Copy URL' }}</button>
      <button v-if="o.format !== 'base64'" type="button" @click="copy('tag', tag)">{{ copied === 'tag' ? 'Copied' : 'Copy img tag' }}</button>
      <a :href="url" target="_blank" rel="noopener noreferrer nofollow">Open it</a>
    </div>
    <div class="tu-row tu-fields">
      <label>Screen <select v-model="o.device"><option v-for="[id, name] in DEVICES" :key="id" :value="id">{{ name }}</option></select></label>
      <label>Format <select v-model="o.format"><option v-for="[id, name] in FORMATS" :key="id" :value="id">{{ name }}</option></select></label>
      <label>Image width <input v-model="o.width" type="text" inputmode="numeric" placeholder="600"></label>
      <label v-if="!o.fullPage">Page height <input v-model="o.height" type="text" inputmode="numeric" placeholder="1200"></label>
      <label>Wait, seconds <input v-model="o.wait" type="text" inputmode="numeric" placeholder="0"></label>
    </div>
    <label class="tu-check"><input v-model="o.fullPage" type="checkbox"> Full page</label>
    <p v-if="o.device" class="tu-note">Phone screens sometimes come back blank without a wait, so keep 3 seconds or more.</p>
    <p class="tu-note">The address is built on this page. Nothing goes to thum.io until you open it.</p>
  </div>
</template>

<style scoped>
.tu { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); font-size: 15px; }
.tu-label { display: block; margin-bottom: 8px; font-weight: 600; }
.tu input[type='text'], .tu select { height: 40px; padding: 0 12px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 16px; }
.tu #tu-page { width: 100%; }
.tu .tu-fields input { width: 84px; }
.tu select { appearance: auto; max-width: 100%; }
.tu-row { display: flex; flex-wrap: wrap; gap: 8px; }
.tu-fields { gap: 12px 20px; margin-top: 16px; }
.tu-fields label { display: flex; align-items: center; gap: 8px; }
.tu button, .tu a { display: inline-flex; align-items: center; min-height: 40px; padding: 0 14px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); color: inherit; font-weight: 500; text-decoration: none; }
.tu button:hover, .tu a:hover { border-color: var(--vp-c-brand-1); }
.tu .tu-main { border-color: var(--vp-c-brand-1); background: var(--vp-c-brand-1); color: var(--vp-c-bg); }
.tu pre { margin: 12px 0; padding: 12px 14px; border-radius: 8px; background: #16181d; color: #d7dae0; font-size: 13px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.tu pre code { padding: 0; background: none; color: inherit; }
.tu-check { display: flex; align-items: center; gap: 10px; min-height: 40px; margin-top: 8px; }
.tu-check input { flex: none; width: 18px; height: 18px; accent-color: var(--vp-c-brand-1); }
.tu .tu-note { margin: 8px 0 0; font-size: 14px; }
.tu :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
@media (max-width: 560px) { .tu { padding: 14px; } }
</style>
