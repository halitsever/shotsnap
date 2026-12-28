<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

interface Result { label: string; ext: string; blob: Blob }
interface Picture { id: number; name: string; size: number; type: string; width: number; height: number; moving: boolean; results: Result[] }

const MAX = 20
const pictures = ref<Picture[]>([])
const errors = ref<string[]>([])
const busy = ref(false)
const over = ref(false)
const noWebp = ref(false)
let id = 0

const size = (n: number) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1000))} KB` : `${(n / 1e6).toFixed(1)} MB`)

function change(result: Blob, before: number) {
  const part = Math.round((result.size / before - 1) * 100)
  if (part === 0) return 'same size'
  return part < 0 ? `${-part}% smaller` : part > 200 ? `${(result.size / before).toFixed(1)} times the size` : `${part}% larger`
}

const encode = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((done) => canvas.toBlob((blob) => done(blob?.type === type ? blob : null), type, quality))

function draw(source: CanvasImageSource, width: number, height: number, background?: string) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const g = canvas.getContext('2d', { willReadFrequently: true })!
  if (background) {
    g.fillStyle = background
    g.fillRect(0, 0, width, height)
  }
  g.drawImage(source, 0, 0)
  return { canvas, g }
}

/** Some browsers write quality 1 without any loss, others don't. Compare the pixels to find out. */
async function lossless(canvas: HTMLCanvasElement, g: CanvasRenderingContext2D) {
  const blob = await encode(canvas, 'image/webp', 1)
  if (!blob) return null
  const again = await createImageBitmap(blob)
  const a = g.getImageData(0, 0, canvas.width, canvas.height).data
  const b = draw(again, canvas.width, canvas.height).g.getImageData(0, 0, canvas.width, canvas.height).data
  again.close()
  const x = new Uint32Array(a.buffer)
  const y = new Uint32Array(b.buffer)
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return null
  return blob
}

/** An animated WebP carries an ANIM chunk, an animated PNG an acTL chunk, both near the start. */
async function moves(file: File) {
  const head = String.fromCharCode(...new Uint8Array(await file.slice(0, 4096).arrayBuffer()))
  return file.type === 'image/gif' || (head.startsWith('RIFF') && head.includes('ANIM')) || head.includes('acTL')
}

async function read(file: File) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const width = img.naturalWidth
    const height = img.naturalHeight
    if (!width || !height) throw new Error('size')
    const { canvas, g } = draw(img, width, height)
    const png = await encode(canvas, 'image/png')
    if (!png) throw new Error('large')
    const results: Result[] = [{ label: 'PNG', ext: 'png', blob: png }]
    const exact = await lossless(canvas, g)
    if (exact) results.push({ label: 'WebP, no loss', ext: 'webp', blob: exact })
    const lossy = await encode(canvas, 'image/webp', 0.8)
    if (lossy) results.push({ label: 'WebP, quality 80', ext: 'webp', blob: lossy })
    else noWebp.value = true
    const jpg = await encode(draw(img, width, height, '#fff').canvas, 'image/jpeg', 0.8)
    if (jpg) results.push({ label: 'JPG, quality 80', ext: 'jpg', blob: jpg })
    pictures.value.push({ id: ++id, name: file.name || 'image', size: file.size, type: file.type.replace('image/', '').replace('+xml', '').toUpperCase(), width, height, moving: await moves(file), results })
  } catch {
    errors.value.push(`${file.name || 'This file'} can't be opened as an image in this browser, or it is too large.`)
  } finally {
    URL.revokeObjectURL(url)
  }
}

async function add(list: Iterable<File> | null | undefined) {
  const files = [...(list ?? [])]
  if (!files.length || busy.value) return
  busy.value = true
  errors.value = []
  const room = MAX - pictures.value.length
  if (files.length > room) errors.value.push(`${MAX} images fit at once. Clear the list to add more.`)
  for (const file of files.slice(0, room)) await read(file)
  busy.value = false
}

function pick(e: Event) {
  const input = e.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  input.value = ''
  add(files)
}

function drop(e: DragEvent) {
  over.value = false
  add(e.dataTransfer?.files)
}

function paste(e: ClipboardEvent) {
  const files = [...(e.clipboardData?.files ?? [])].filter((f) => f.type.startsWith('image/'))
  if (files.length) add(files)
}

function save(picture: Picture, result: Result) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(result.blob)
  link.download = `${picture.name.replace(/\.[^.]+$/, '')}.${result.ext}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}

/** Browsers drop downloads that start in the same moment. */
async function saveAll(label: string) {
  for (const picture of pictures.value) {
    const result = picture.results.find((r) => r.label === label)
    if (result) save(picture, result)
    await new Promise((done) => setTimeout(done, 250))
  }
}

/** A drawn card with flat colour and text, close to a screenshot. */
async function sample() {
  const { canvas, g } = draw(document.createElement('canvas'), 1200, 630, '#ffffff')
  g.fillStyle = '#3451b2'
  g.fillRect(0, 0, 1200, 110)
  g.fillStyle = '#1f2328'
  g.font = '600 56px sans-serif'
  g.fillText('Example page', 60, 220)
  g.font = '28px sans-serif'
  for (let i = 0; i < 9; i++) g.fillText('Text, lines and flat colour, like most screenshots have.', 60, 290 + i * 38)
  const png = await encode(canvas, 'image/png')
  if (png) add([new File([png], 'example.png', { type: 'image/png' })])
}

function clear() {
  pictures.value = []
  errors.value = []
}

onMounted(() => window.addEventListener('paste', paste))
onBeforeUnmount(() => window.removeEventListener('paste', paste))
</script>

<template>
  <div class="if" :class="{ over }" @dragover.prevent="over = true" @dragleave="over = false" @drop.prevent="drop">
    <p class="if-start"><strong>Drop PNG, WebP, JPG or other images here</strong></p>
    <div class="if-row">
      <label class="if-btn main"><input type="file" accept="image/*" multiple @change="pick" />Choose images</label>
      <button v-if="!pictures.length" type="button" class="if-btn" @click="sample">Try an example</button>
      <button v-else type="button" class="if-btn" @click="clear">Clear</button>
    </div>
    <div aria-live="polite">
      <p v-if="busy" class="if-info">Reading</p>
      <p v-for="e in errors" :key="e" class="if-error">{{ e }}</p>
    </div>
    <div v-if="pictures.length > 1" class="if-row all">
      <button type="button" class="if-btn" @click="saveAll('PNG')">Save all as PNG</button>
      <button v-if="!noWebp" type="button" class="if-btn" @click="saveAll('WebP, quality 80')">Save all as WebP</button>
    </div>
    <section v-for="p in pictures" :key="p.id" class="if-one">
      <p class="if-name">{{ p.name }}</p>
      <p class="if-info">{{ p.type }}, {{ p.width }} x {{ p.height }}, {{ size(p.size) }}</p>
      <p v-if="p.moving" class="if-info">This looks animated. Only one frame is converted.</p>
      <div v-for="r in p.results" :key="r.label" class="if-line">
        <span>{{ r.label }}</span>
        <span class="if-size"><b>{{ size(r.blob.size) }}</b><small>{{ change(r.blob, p.size) }}</small></span>
        <button type="button" class="if-btn" :aria-label="`Save ${p.name} as ${r.label}`" @click="save(p, r)">Save</button>
      </div>
    </section>
    <p v-if="noWebp" class="if-info">This browser can open WebP but not write it. Use Chrome, Edge or Firefox to make a WebP.</p>
  </div>
</template>

<style scoped>
.if { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.if.over { border-color: var(--vp-c-brand-1); }
.if p { margin: 0; }
.if .if-start { padding: 12px 0 16px; text-align: center; }
.if-row { display: flex; flex-wrap: wrap; justify-content: center; gap: 10px; }
.if-row.all { justify-content: flex-start; margin-top: 20px; }
.if-btn { position: relative; display: inline-flex; align-items: center; min-height: 42px; padding: 0 16px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 15px; font-weight: 500; cursor: pointer; }
.if-btn.main { border-color: transparent; background: var(--vp-c-brand-3); color: var(--vp-c-white); }
.if-btn input { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; }
.if-btn:hover { border-color: var(--vp-c-brand-1); }
.if-btn:focus-visible, .if-btn:focus-within { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.if-one { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--vp-c-divider); }
.if-name { font-weight: 600; overflow-wrap: anywhere; }
.if .if-info { margin: 2px 0 8px; color: var(--vp-c-text-2); font-size: 15px; }
.if-line { display: grid; grid-template-columns: 1fr auto auto; align-items: center; gap: 16px; padding: 8px 0; font-size: 15px; }
.if-size { display: grid; text-align: right; font-variant-numeric: tabular-nums; line-height: 1.35; }
.if-size small { color: var(--vp-c-text-2); font-size: 13px; }
.if .if-error { margin-top: 12px; padding: 10px 14px; border-radius: 8px; background: var(--vp-c-danger-soft); }
@media (max-width: 560px) { .if { padding: 14px; } .if-line { gap: 10px; } }
</style>
