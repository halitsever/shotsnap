<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import { check, crop, fileSize, tags, verdict, type Image as Info } from './og-image'

const info = ref<Info | null>(null)
const name = ref('')
const src = ref('')
const error = ref('')
const over = ref(false)
const copied = ref(false)
const fixed = ref<{ url: string; bytes: number } | null>(null)
let turn = 0

const samples: [string, number, number][] = [
  ['1200 x 630', 1200, 630],
  ['Square, 1080 x 1080', 1080, 1080],
  ['Small, 480 x 252', 480, 252],
]

const rows = computed(() => (info.value ? check(info.value) : []))
const headline = computed(() => (info.value ? verdict(rows.value) : ''))
const exact = computed(() => info.value?.width === 1200 && info.value?.height === 630)
const code = computed(() => {
  if (!info.value) return ''
  if (fixed.value) return tags(1200, 630, 'jpg')
  const { width, height, type } = info.value
  const ext = ({ JPEG: 'jpg', 'unknown type': 'png' } as Record<string, string>)[type] ?? type.toLowerCase()
  return tags(width, height, ext)
})
const upscaled = computed(() => !!info.value && Math.max(1200 / info.value.width, 630 / info.value.height) > 1.05)
const lost = computed(() => (info.value ? crop(info.value.width, info.value.height, 1200 / 630) : null))

function clear() {
  if (src.value) URL.revokeObjectURL(src.value)
  if (fixed.value) URL.revokeObjectURL(fixed.value.url)
  src.value = ''
  fixed.value = null
  info.value = null
  error.value = ''
}
onBeforeUnmount(clear)

async function load(file: Blob, label: string) {
  const mine = ++turn
  clear()
  name.value = label
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  try {
    await img.decode()
  } catch {
    URL.revokeObjectURL(url)
    if (mine === turn) error.value = `${label} is not an image this browser can open.`
    return
  }
  if (mine !== turn) return URL.revokeObjectURL(url)
  if (!img.naturalWidth || !img.naturalHeight) {
    URL.revokeObjectURL(url)
    error.value = `${label} does not say how large it is.`
    return
  }
  src.value = url
  const type = file.type.replace(/^image\//, '').replace(/\+xml$/, '').toUpperCase() || 'unknown type'
  info.value = { width: img.naturalWidth, height: img.naturalHeight, bytes: file.size, type }
}

function pick(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) load(file, file.name)
  input.value = ''
}

function drop(e: DragEvent) {
  over.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) load(file, file.name)
}

function sample([, width, height]: [string, number, number]) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#1d3b6f'
  ctx.fillRect(0, 0, width, height)
  ctx.strokeStyle = '#f5b942'
  ctx.lineWidth = Math.round(width / 80)
  ctx.strokeRect(ctx.lineWidth, ctx.lineWidth, width - 2 * ctx.lineWidth, height - 2 * ctx.lineWidth)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${Math.round(width / 11)}px system-ui, sans-serif`
  ctx.fillText(`${width} x ${height}`, width / 2, height / 2)
  canvas.toBlob((blob) => blob && load(blob, 'Sample'), 'image/png')
}

/** Centre crop to 1200 x 630 on a white background, so transparent areas do not turn black. */
async function makeCopy() {
  const mine = turn
  const img = new Image()
  img.src = src.value
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 630
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, 1200, 630)
  ctx.imageSmoothingQuality = 'high'
  const scale = Math.max(1200 / img.naturalWidth, 630 / img.naturalHeight)
  const w = img.naturalWidth * scale
  const h = img.naturalHeight * scale
  ctx.drawImage(img, (1200 - w) / 2, (630 - h) / 2, w, h)
  canvas.toBlob(
    (blob) => {
      if (blob && mine === turn) fixed.value = { url: URL.createObjectURL(blob), bytes: blob.size }
    },
    'image/jpeg',
    0.85,
  )
}

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    copied.value = true
    setTimeout(() => (copied.value = false), 2000)
  } catch {}
}
</script>

<template>
  <div class="oc">
    <label class="oc-drop" :class="{ over }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="drop">
      <input type="file" accept="image/*" @change="pick" />
      <strong>Choose an image or drop it here</strong>
      <span>It stays in your browser. Nothing is uploaded.</span>
    </label>
    <div class="oc-samples">
      <span>No file at hand?</span>
      <button v-for="s in samples" :key="s[0]" type="button" @click="sample(s)">{{ s[0] }}</button>
    </div>

    <div aria-live="polite">
      <p v-if="error" class="oc-error" role="alert">{{ error }}</p>
      <template v-if="info">
        <p class="oc-verdict">{{ headline }}</p>
        <p class="oc-file">{{ name }}: {{ info.width }} x {{ info.height }} pixels, {{ (info.width / info.height).toFixed(2) }}:1, {{ fileSize(info.bytes) }}, {{ info.type }}</p>
        <ul class="oc-rows">
          <li v-for="r in rows" :key="r.name" :class="r.tone">
            <strong>{{ r.name }}</strong>
            <span class="oc-tone">{{ { ok: 'Good', warn: 'Check', bad: 'Fix' }[r.tone] }}</span>
            <span class="oc-text">{{ r.text }}</span>
          </li>
        </ul>
        <div class="oc-shots">
          <figure><img :src="src" alt="Your image cropped to 1.91:1" class="oc-wide" /><figcaption>Large preview, 1.91:1</figcaption></figure>
          <figure><img :src="src" alt="Your image cropped to a square" class="oc-square" /><figcaption>Square thumbnail</figcaption></figure>
        </div>
        <template v-if="!exact || info.bytes >= 600000 || info.type === 'SVG'">
          <button v-if="!fixed" type="button" class="oc-btn" @click="makeCopy">Make a 1200 x 630 JPEG</button>
          <p v-else class="oc-fixed"><a :href="fixed.url" download="og.jpg" class="oc-btn">Download og.jpg</a> <span>{{ fileSize(fixed.bytes) }}</span></p>
          <p class="oc-note">
            <template v-if="lost && lost.share >= 0.02">The copy loses {{ Math.round(lost.share * 100) }}% off the {{ lost.side }}. </template>
            <template v-if="upscaled && info.type !== 'SVG'">Your image is smaller than 1200 x 630, so the copy is stretched and looks soft.</template>
          </p>
        </template>
        <div class="oc-code">
          <pre><code>{{ code }}</code></pre>
          <button type="button" @click="copy">{{ copied ? 'Copied' : 'Copy tags' }}</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.oc { margin: 24px 0 8px; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.oc-drop { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 28px 16px; border: 2px dashed var(--vp-c-border); border-radius: 10px; background: var(--vp-c-bg); text-align: center; cursor: pointer; }
.oc-drop:hover, .oc-drop.over, .oc-drop:focus-within { border-color: var(--vp-c-brand-1); }
.oc-drop input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.oc-drop span { font-size: 14px; color: var(--vp-c-text-2); }
.oc-samples { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; font-size: 14px; color: var(--vp-c-text-2); }
.oc-samples button, .oc-code button { min-height: 36px; padding: 0 12px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); color: var(--vp-c-text-1); font-size: 14px; }
.oc-samples button:hover, .oc-code button:hover { border-color: var(--vp-c-brand-1); }
.oc-error { margin: 16px 0 0 !important; padding: 12px 14px; border-radius: 8px; background: var(--vp-c-danger-soft); }
.oc-verdict { margin: 20px 0 4px !important; font-size: 20px; font-weight: 600; }
.oc-file { margin: 0 !important; font-size: 14px; color: var(--vp-c-text-2); overflow-wrap: anywhere; }
.oc-rows { margin: 16px 0 0 !important; padding: 0 !important; list-style: none !important; }
.oc-rows li { display: grid; grid-template-columns: 110px 60px 1fr; gap: 4px 12px; margin: 0; padding: 10px 0; border-top: 1px solid var(--vp-c-divider); font-size: 15px; line-height: 1.5; }
.oc-tone { font-weight: 600; }
.ok .oc-tone { color: var(--vp-c-success-1); }
.warn .oc-tone { color: var(--vp-c-warning-1); }
.bad .oc-tone { color: var(--vp-c-danger-1); }
.oc-shots { display: flex; gap: 16px; margin: 12px 0 16px; align-items: flex-end; }
.oc-shots figure { margin: 0; }
.oc-shots figure:first-child { flex: 1; max-width: 360px; }
.oc-shots img { display: block; object-fit: cover; border: 1px solid var(--vp-c-divider); border-radius: 8px; }
.oc-wide { width: 100%; aspect-ratio: 1.91; }
.oc-square { width: 88px; height: 88px; }
.oc-shots figcaption { margin-top: 6px; font-size: 13px; color: var(--vp-c-text-2); }
.oc-btn { display: inline-flex; align-items: center; height: 42px; padding: 0 18px; border-radius: 8px; background: var(--vp-c-brand-3); color: var(--vp-c-white) !important; font-weight: 600; text-decoration: none !important; }
.oc-btn:hover { background: var(--vp-c-brand-2); }
.oc-fixed { display: flex; align-items: center; gap: 12px; margin: 0 !important; }
.oc-note { margin: 8px 0 0 !important; font-size: 14px; color: var(--vp-c-text-2); }
.oc-code { margin-top: 16px; }
.oc-code pre { margin: 0 0 8px; padding: 12px; overflow-x: auto; border-radius: 8px; background: var(--vp-c-bg); font-size: 13px; line-height: 1.6; }
@media (max-width: 560px) {
  .oc { padding: 14px; }
  .oc-rows li { grid-template-columns: 1fr auto; }
  .oc-text { grid-column: 1 / -1; }
}
</style>
