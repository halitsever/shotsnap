<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { command, windowSize, type Output, type Settings, type System } from './chrome-command'

const s = reactive<Settings>({ url: 'https://example.com', system: 'linux', output: 'png', size: '1280 x 720', retina: false, wait: false, transparent: false })
const SYSTEMS: [System, string][] = [['mac', 'Mac'], ['linux', 'Linux'], ['windows', 'Windows']]
const OUTPUTS: [Output, string][] = [['png', 'PNG image'], ['jpg', 'JPG image'], ['webp', 'WebP image'], ['pdf', 'PDF file'], ['html', 'HTML after JavaScript']]
const image = computed(() => s.output !== 'pdf' && s.output !== 'html')
const line = computed(() => command(s))
const badSize = computed(() => image.value && !windowSize(s.size))
const copied = ref(false)

onMounted(() => {
  if (/Mac/.test(navigator.userAgent)) s.system = 'mac'
  else if (/Windows/.test(navigator.userAgent)) s.system = 'windows'
})

async function copy() {
  try {
    await navigator.clipboard.writeText(line.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 1500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="cc">
    <label class="cc-label" for="cc-url">Page address</label>
    <input id="cc-url" v-model="s.url" type="text" inputmode="url" spellcheck="false" autocapitalize="off" autocomplete="off">
    <div class="cc-row" role="group" aria-label="Your system">
      <button v-for="[id, name] in SYSTEMS" :key="id" type="button" :aria-pressed="s.system === id" @click="s.system = id">{{ name }}</button>
    </div>
    <pre aria-live="polite"><code>{{ line }}</code></pre>
    <button type="button" class="cc-copy" @click="copy">{{ copied ? 'Copied' : 'Copy command' }}</button>
    <div class="cc-row cc-fields">
      <label>Save as <select v-model="s.output"><option v-for="[id, name] in OUTPUTS" :key="id" :value="id">{{ name }}</option></select></label>
      <label v-if="image">Size <input v-model="s.size" class="cc-size" type="text" :aria-invalid="badSize"></label>
    </div>
    <p v-if="badSize" class="cc-note">Write the size as width x height, for example 412 x 892. Until then the command uses 1280 x 720.</p>
    <label class="cc-check"><input v-model="s.wait" type="checkbox"> Wait for JavaScript (up to 5 s of page time)</label>
    <template v-if="image">
      <label class="cc-check"><input v-model="s.retina" type="checkbox"> Twice as sharp (2x)</label>
      <label v-if="s.output !== 'jpg'" class="cc-check"><input v-model="s.transparent" type="checkbox"> Transparent background</label>
    </template>
    <p v-if="s.system === 'windows'" class="cc-note">This is for the Command Prompt. In PowerShell, put <code>&amp;</code> and a space in front.</p>
  </div>
</template>

<style scoped>
.cc { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); font-size: 15px; }
.cc-label { display: block; margin-bottom: 8px; font-weight: 600; }
.cc input[type='text'], .cc select { height: 40px; padding: 0 12px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 16px; }
.cc #cc-url { width: 100%; }
.cc .cc-size { width: 130px; }
.cc select { appearance: auto; }
.cc-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.cc-fields { gap: 12px 20px; margin-top: 16px; }
.cc-fields label { display: flex; align-items: center; gap: 8px; }
.cc button { min-height: 40px; padding: 0 14px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-weight: 500; }
.cc button:hover, .cc button[aria-pressed='true'] { border-color: var(--vp-c-brand-1); }
.cc button[aria-pressed='true'] { color: var(--vp-c-brand-1); }
.cc .cc-copy { border-color: var(--vp-c-brand-1); background: var(--vp-c-brand-1); color: var(--vp-c-bg); }
.cc pre { margin: 12px 0; padding: 12px 14px; border-radius: 8px; background: #16181d; color: #d7dae0; font-size: 13px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.cc pre code { padding: 0; background: none; color: inherit; }
.cc-check { display: flex; align-items: center; gap: 10px; min-height: 40px; }
.cc-fields + .cc-check { margin-top: 8px; }
.cc-check input { flex: none; width: 18px; height: 18px; accent-color: var(--vp-c-brand-1); }
.cc .cc-note { margin: 10px 0 0; font-size: 14px; }
.cc :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
@media (max-width: 560px) { .cc { padding: 14px; } }
</style>
