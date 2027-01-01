<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { COLORS, FONTS, HEIGHT, WIDTH, contrast, draw, fileNames, tags, zip, type Layout } from './og-maker'

const MAX = 200
const titles = ref('How to scroll up in tmux')
const card = reactive({ text: 'Three ways, with the keys for each', site: 'example.com', layout: 'left' as Layout, font: FONTS[0][1], back: COLORS[0][1], back2: COLORS[0][1], ink: COLORS[0][2] })
const gradient = ref(false)
const type = ref<'png' | 'jpg'>('png')
const folder = ref('https://example.com/og')
const shown = ref(0)
const logo = shallowRef<ImageBitmap | HTMLImageElement | null>(null)
const photo = shallowRef<ImageBitmap | HTMLImageElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const cut = ref(false)
const busy = ref('')
const error = ref('')
const copied = ref(false)

const layouts: [Layout, string][] = [['left', 'Left'], ['center', 'Centered'], ['bar', 'Left with a bar']]
const list = computed(() => titles.value.split('\n').map((t) => t.trim()).filter(Boolean).slice(0, MAX))
const extra = computed(() => titles.value.split('\n').filter((t) => t.trim()).length - list.value.length)
const names = computed(() => fileNames(list.value, type.value))
const current = computed(() => Math.min(shown.value, Math.max(list.value.length - 1, 0)))
const title = computed(() => list.value[current.value] ?? '')
const code = computed(() => tags(title.value, names.value[current.value] ?? `card.${type.value}`, folder.value))
const weak = computed(() => Math.min(contrast(card.ink, card.back), contrast(card.ink, card.back2)) < 4.5)

function paint() {
  const ctx = canvas.value?.getContext('2d')
  if (ctx) cut.value = draw(ctx, { ...card, title: title.value }, logo.value, photo.value)
}
onMounted(paint)
watch([card, title, logo, photo], paint, { flush: 'post' })
watch([() => card.back, gradient], () => {
  if (!gradient.value) card.back2 = card.back
})
watch(code, () => (copied.value = false))

function choose([, back, ink]: (typeof COLORS)[number]) {
  gradient.value = false
  Object.assign(card, { back, back2: back, ink })
}

async function load(event: Event, target: 'logo' | 'photo') {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  const place = target === 'logo' ? logo : photo
  error.value = ''
  if (!file) return
  const address = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = address
    await image.decode()
    /** An SVG without a size reports 0 in some browsers. */
    if (!image.width || !image.height) throw new Error('no size')
    place.value = image
  } catch {
    place.value = null
    input.value = ''
    error.value = `The browser can't read ${file.name} as a picture.`
  }
}

function remove(target: 'logo' | 'photo') {
  const place = target === 'logo' ? logo : photo
  place.value = null
}

function save(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

const render = (text: string) =>
  new Promise<Blob>((resolve, reject) => {
    const c = document.createElement('canvas')
    c.width = WIDTH
    c.height = HEIGHT
    draw(c.getContext('2d')!, { ...card, title: text }, logo.value, photo.value)
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), type.value === 'png' ? 'image/png' : 'image/jpeg', 0.9)
  })

async function download() {
  error.value = ''
  try {
    if (list.value.length < 2) return save(await render(title.value), names.value[0] ?? `card.${type.value}`)
    const files = []
    for (const [i, text] of list.value.entries()) {
      busy.value = `${i + 1} of ${list.value.length}`
      files.push({ name: names.value[i], data: new Uint8Array(await (await render(text)).arrayBuffer()) })
    }
    save(new Blob([zip(files) as BlobPart], { type: 'application/zip' }), 'og-images.zip')
  } catch {
    error.value = 'The browser could not make the file. Try fewer titles at once.'
  } finally {
    busy.value = ''
  }
}

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value)
    copied.value = true
  } catch {}
}
</script>

<template>
  <div class="om">
    <canvas ref="canvas" :width="WIDTH" :height="HEIGHT" role="img" :aria-label="`Preview of the card: ${title}`"></canvas>
    <div v-if="list.length > 1" class="om-step">
      <button type="button" :disabled="current === 0" @click="shown = current - 1">Previous</button>
      <span aria-live="polite">{{ current + 1 }} of {{ list.length }}</span>
      <button type="button" :disabled="current === list.length - 1" @click="shown = current + 1">Next</button>
    </div>
    <p v-if="cut" class="om-alert">This text is too long for the card and ends in three dots.</p>
    <p v-if="weak" class="om-alert">The text is hard to read on this background. Choose a lighter or a darker color.</p>

    <label class="om-wide"><span>Title, or one title per line to make many</span><textarea v-model="titles" rows="3"></textarea></label>
    <p v-if="extra > 0" class="om-alert">Only the first {{ MAX }} titles are used.</p>
    <div class="om-grid">
      <label><span>Second line</span><input v-model="card.text" type="text" /></label>
      <label><span>Site name</span><input v-model="card.site" type="text" /></label>
      <label><span>Layout</span><select v-model="card.layout"><option v-for="[id, name] in layouts" :key="id" :value="id">{{ name }}</option></select></label>
      <label><span>Font</span><select v-model="card.font"><option v-for="[name, css] in FONTS" :key="name" :value="css">{{ name }}</option></select></label>
    </div>
    <div class="om-colors" role="group" aria-label="Colors">
      <button v-for="c in COLORS" :key="c[0]" type="button" :aria-pressed="card.back === c[1] && card.ink === c[2]" @click="choose(c)"><i :style="{ background: c[1], color: c[2] }">A</i>{{ c[0] }}</button>
    </div>
    <details>
      <summary>Own colors, logo and background picture</summary>
      <div class="om-grid">
        <label><span>Background</span><input v-model="card.back" type="color" /></label>
        <div><label class="om-check"><input v-model="gradient" type="checkbox" /> Gradient to</label><input v-model="card.back2" type="color" aria-label="Second color of the gradient" :disabled="!gradient" /></div>
        <label><span>Text color</span><input v-model="card.ink" type="color" /></label>
        <div><label><span>Logo</span><input type="file" accept="image/*" @change="load($event, 'logo')" /></label><button v-if="logo" type="button" @click="remove('logo')">Remove logo</button></div>
        <div><label><span>Background picture</span><input type="file" accept="image/*" @change="load($event, 'photo')" /></label><button v-if="photo" type="button" @click="remove('photo')">Remove picture</button></div>
      </div>
    </details>

    <div class="om-row">
      <button type="button" class="om-main" :disabled="!list.length || !!busy" @click="download">{{ busy || (list.length > 1 ? `Download ${list.length} images (ZIP)` : 'Download image') }}</button>
      <label class="om-type"><span>Type</span><select v-model="type"><option value="png">PNG</option><option value="jpg">JPEG</option></select></label>
    </div>
    <p v-if="error" class="om-alert" role="alert">{{ error }}</p>

    <label class="om-wide"><span>Folder where the images will be online</span><input v-model="folder" type="text" spellcheck="false" autocomplete="off" /></label>
    <pre><code>{{ code }}</code></pre>
    <button type="button" @click="copy">{{ copied ? 'Copied' : 'Copy tags' }}</button>
  </div>
</template>

<style scoped>
.om { margin: 24px 0 8px; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.om canvas { display: block; width: 100%; height: auto; border: 1px solid var(--vp-c-divider); border-radius: 8px; }
.om label > span { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 600; }
.om input[type='text'], .om select, .om textarea { width: 100%; min-height: 42px; padding: 8px 12px; border: 1px solid var(--vp-c-border); border-radius: 8px; background: var(--vp-c-bg); color: var(--vp-c-text-1); font-size: 16px; }
.om textarea { display: block; resize: vertical; line-height: 1.5; }
.om input[type='color'] { width: 64px; height: 42px; padding: 3px; border: 1px solid var(--vp-c-border); border-radius: 8px; background: var(--vp-c-bg); }
.om .om-check { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; font-size: 14px; font-weight: 600; }
.om-check input { width: 18px; height: 18px; accent-color: var(--vp-c-brand-1); }
.om input[type='color']:disabled { opacity: 0.4; }
.om input[type='file'] { display: block; width: 100%; min-height: 42px; padding: 8px 0; font-size: 14px; }
.om :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 1px; }
.om-wide { display: block; margin-top: 16px; }
.om-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 16px; margin-top: 14px; }
.om-grid > * { min-width: 0; }
.om button { min-height: 42px; padding: 0 14px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 15px; }
.om button:disabled { opacity: 0.5; }
.om-step { display: flex; align-items: center; justify-content: center; gap: 16px; margin-top: 12px; font-size: 15px; }
.om-colors { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.om .om-colors button { display: inline-flex; align-items: center; gap: 8px; padding: 0 12px 0 6px; }
.om .om-colors button[aria-pressed='true'] { border-color: var(--vp-c-brand-1); box-shadow: inset 0 0 0 1px var(--vp-c-brand-1); }
.om-colors i { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 5px; font-style: normal; font-weight: 700; }
.om details { margin-top: 14px; }
.om summary { min-height: 32px; font-size: 15px; font-weight: 600; cursor: pointer; }
.om-row { display: flex; flex-wrap: wrap; align-items: end; gap: 12px; margin-top: 18px; }
.om .om-main { padding: 0 20px; border-color: transparent; background: var(--vp-c-brand-3); color: var(--vp-c-white); font-weight: 600; }
.om .om-type { width: 120px; }
.om-alert { margin: 12px 0 0 !important; padding: 10px 14px; border-radius: 8px; background: var(--vp-c-warning-soft); font-size: 15px; line-height: 1.5; }
.om pre { margin: 12px 0; padding: 12px; overflow-x: auto; border-radius: 8px; background: var(--vp-c-bg); font-size: 13px; line-height: 1.7; }
@media (max-width: 560px) {
  .om { padding: 14px; }
  .om-grid { grid-template-columns: 1fr; }
}
</style>
