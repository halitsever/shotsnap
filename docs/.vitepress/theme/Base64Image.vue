<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { decode, toBase64, typeOf } from './base64'

const SAMPLE = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAA8AgMAAADQw5Y7AAAADFBMVEU0UbIzUbD+/v91icsN5CHHAAAAAnRSTlP/COtsuHgAAAAJcEhZcwAACxMAAAsTAQCanBgAAACfSURBVHjaYwh1YMAJGEMZQhjwAFGGAHzSrAwO+KQZCUmPApoBu1V78Mgyr1q16gBuaS6g9ALc0q+A0qvxmg0xfRUSgEszgbkNuKS5wNwFuKStwNw1uKS1wNwVuKRfgbmrCUtjBejKh440AY9hBguKNGagokhjRglGWkKNUBRpzORAIDGRkhQJJWQC2YBAJhoF1AWU1SUEKioC1Rz+ShIA0bXBSXphb14AAAAASUVORK5CYII='
const text = ref('')
const over = ref(false)
const url = ref('')
const shape = ref('')
const broken = ref(false)
const made = ref<{ name: string; uri: string; before: number } | null>(null)
const form = ref('uri')
const copied = ref(false)

const found = computed(() => decode(text.value))
const file = computed(() => (typeof found.value === 'string' ? null : found.value))
const error = computed(() => (typeof found.value === 'string' ? found.value : ''))
const size = (n: number) => (n < 1000 ? `${n} bytes` : n < 1e6 ? `${(n / 1000).toFixed(1)} KB` : `${(n / 1e6).toFixed(1)} MB`)
const output = computed(() => {
  if (!made.value) return ''
  const uri = made.value.uri
  if (form.value === 'raw') return uri.slice(uri.indexOf(',') + 1)
  if (form.value === 'html') return `<img src="${uri}" alt="">`
  if (form.value === 'css') return `background-image: url("${uri}");`
  return uri
})

watch(file, (f) => {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = f ? URL.createObjectURL(new Blob([f.bytes as BlobPart], { type: f.type })) : ''
  shape.value = ''
  broken.value = false
})
watch(output, () => { copied.value = false })
onBeforeUnmount(() => url.value && URL.revokeObjectURL(url.value))

function loaded(e: Event) {
  const img = e.target as HTMLImageElement
  shape.value = `${img.naturalWidth} x ${img.naturalHeight}`
}

function save() {
  const link = document.createElement('a')
  link.href = url.value
  link.download = `file.${file.value!.ext}`
  link.click()
}

async function read(f: File | null | undefined) {
  if (!f) return
  const bytes = new Uint8Array(await f.arrayBuffer())
  const kind = typeOf(bytes)
  if (kind.ext === 'txt') {
    made.value = null
    text.value = new TextDecoder().decode(bytes)
    return
  }
  const type = kind.ext === 'bin' || kind.ext === 'zip' ? f.type || kind.type : kind.type
  made.value = { name: f.name, before: f.size, uri: `data:${type};base64,${toBase64(bytes)}` }
}

function pick(e: Event) {
  const input = e.target as HTMLInputElement
  read(input.files?.[0])
  input.value = ''
}

function drop(e: DragEvent) {
  over.value = false
  read(e.dataTransfer?.files[0])
}

async function copy() {
  try {
    await navigator.clipboard.writeText(output.value)
    copied.value = true
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div class="b6" :class="{ over }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="drop">
    <label class="b6-label" for="b6-text">Paste Base64 to get the image or PDF</label>
    <textarea id="b6-text" v-model="text" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="iVBORw0KGgo… or data:image/png;base64,…"></textarea>
    <div class="b6-row">
      <button v-if="!text" type="button" class="b6-btn" @click="text = SAMPLE">Try an example</button>
      <button v-else type="button" class="b6-btn" @click="text = ''">Clear</button>
      <label class="b6-btn"><input type="file" @change="pick" />File to Base64</label>
    </div>
    <div aria-live="polite">
      <p v-if="error" class="b6-error">{{ error }}</p>
      <template v-if="file">
        <p class="b6-name">{{ file.name }}</p>
        <p class="b6-info"><template v-if="shape">{{ shape }}, </template>{{ size(file.bytes.length) }}</p>
        <p v-if="!file.whole" class="b6-error">The end is missing. The text was cut off somewhere, so the file is incomplete. Copy it again in full.</p>
        <ul v-if="file.notes.length"><li v-for="n in file.notes" :key="n">{{ n }}</li></ul>
        <div v-if="file.image && !broken" class="b6-view"><img :src="url" alt="The decoded image" @load="loaded" @error="broken = true" /></div>
        <p v-if="broken" class="b6-info">This browser can't show the image, but you can save the file.</p>
        <button type="button" class="b6-btn main" @click="save">Save as .{{ file.ext }}</button>
      </template>
    </div>
    <div v-if="made" class="b6-made">
      <p class="b6-name">{{ made.name }}</p>
      <p class="b6-info">{{ size(made.before) }} as a file, {{ size(output.length) }} as text</p>
      <label class="b6-label" for="b6-form">Copy it as</label>
      <select id="b6-form" v-model="form"><option value="uri">Data URI</option><option value="raw">Base64 only</option><option value="html">HTML img tag</option><option value="css">CSS background</option></select>
      <textarea readonly rows="4" aria-label="Base64 output" :value="output.length > 20000 ? output.slice(0, 20000) + '…' : output"></textarea>
      <button type="button" class="b6-btn main" @click="copy">{{ copied ? 'Copied' : 'Copy' }}</button>
    </div>
  </div>
</template>

<style scoped>
.b6 { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.b6.over { border-color: var(--vp-c-brand-1); }
.b6 p { margin: 0; }
.b6-label { display: block; margin-bottom: 8px; font-weight: 600; }
.b6 textarea, .b6 select { width: 100%; padding: 10px 12px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); color: var(--vp-c-text-1); }
.b6 textarea { font: 14px/1.5 var(--vp-font-family-mono); word-break: break-all; resize: vertical; }
.b6 select { min-height: 44px; margin-bottom: 10px; appearance: auto; font-size: 16px; }
.b6-row { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 10px; }
.b6-btn { position: relative; display: inline-flex; align-items: center; min-height: 42px; padding: 0 16px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 15px; font-weight: 500; cursor: pointer; }
.b6-btn.main { margin-top: 14px; border-color: transparent; background: var(--vp-c-brand-3); color: var(--vp-c-white); }
.b6-btn input { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; }
.b6-btn:hover { border-color: var(--vp-c-brand-1); }
.b6-btn:focus-visible, .b6-btn:focus-within, .b6 textarea:focus-visible, .b6 select:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.b6 .b6-name { margin-top: 20px; font-weight: 600; overflow-wrap: anywhere; }
.b6 .b6-info { margin: 2px 0 8px; color: var(--vp-c-text-2); font-size: 15px; }
.b6 ul { margin: 10px 0; }
.b6-view { max-height: 420px; margin-top: 12px; padding: 12px; overflow: auto; border-radius: 8px; background: repeating-conic-gradient(#e3e5e8 0 25%, #fff 0 50%) 0 0 / 20px 20px; }
.b6-view img { max-width: 100%; margin: 0 auto; }
.b6 .b6-error { margin: 12px 0; padding: 10px 14px; border-radius: 8px; background: var(--vp-c-danger-soft); }
.b6-made { margin-top: 20px; border-top: 1px solid var(--vp-c-divider); }
@media (max-width: 560px) { .b6 { padding: 14px; } }
</style>
