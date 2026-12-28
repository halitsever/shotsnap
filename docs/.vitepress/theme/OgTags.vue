<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { empty, problems, read, write } from './og-tags'

const start = { ...empty(), title: 'How to scroll up in tmux', description: 'Three ways to read what has left the screen, with the keys for each.', url: 'https://example.com/tmux-scroll', image: 'https://example.com/og/tmux-scroll.png', alt: 'Card with the title of the post', type: 'article', site: 'Example' }
const fields = reactive({ ...start })
const source = ref('')
const copied = ref(false)

const inputs = [
  ['title', 'Title'],
  ['description', 'Description'],
  ['url', 'Address of the page'],
  ['image', 'Address of the image'],
  ['alt', 'What the image shows'],
  ['site', 'Name of the site'],
] as const

const result = computed(() => (source.value.trim() ? read(source.value, (html) => new DOMParser().parseFromString(html, 'text/html')) : null))
const nothing = computed(() => !!result.value && !result.value.found)
const notes = computed(() => {
  const now = problems(fields)
  /** Remarks about the pasted source stay until it changes, the rest follows the fields. */
  const pasted = result.value && !nothing.value ? result.value.notes.filter((n) => /name=|times/.test(n.text)) : []
  return [...now, ...pasted]
})
const code = computed(() => write(fields))
const host = computed(() => fields.url.trim().match(/^https?:\/\/([^/\s]+)/i)?.[1].replace(/^www\./, '') ?? 'example.com')

watch(result, (r) => {
  if (r?.found) Object.assign(fields, r.fields)
})

function clear() {
  source.value = ''
  Object.assign(fields, empty())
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
  <div class="ot">
    <label class="ot-label" for="ot-source">Check a page: paste its source here</label>
    <textarea id="ot-source" v-model="source" rows="3" spellcheck="false" autocomplete="off" placeholder="<head> ... </head>"></textarea>
    <p v-if="nothing" class="ot-alert" role="status">There is no Open Graph tag in this text.</p>
    <p class="ot-or">Or fill in the fields:</p>
    <div class="ot-fields">
      <label v-for="[key, label] in inputs" :key="key">
        <span class="ot-label">{{ label }}</span>
        <input v-model="fields[key]" type="text" autocomplete="off" :spellcheck="key !== 'url' && key !== 'image'" />
      </label>
      <label>
        <span class="ot-label">Type</span>
        <input v-model="fields.type" type="text" list="ot-types" autocomplete="off" spellcheck="false" />
        <datalist id="ot-types"><option v-for="t in ['website', 'article', 'profile', 'book', 'video.movie', 'video.other', 'music.song']" :key="t" :value="t" /></datalist>
      </label>
      <button type="button" class="ot-clear" @click="clear">Clear all</button>
    </div>

    <div class="ot-card" aria-label="How a link preview could look">
      <div class="ot-pic">{{ fields.image.trim() ? 'Your image, 1200 x 630' : 'No image' }}</div>
      <div class="ot-text">
        <span>{{ host }}</span>
        <strong>{{ fields.title || 'No title' }}</strong>
        <span v-if="fields.description">{{ fields.description }}</span>
      </div>
    </div>

    <ul v-if="notes.length" class="ot-notes" aria-live="polite">
      <li v-for="n in notes" :key="n.text" :class="n.tone"><strong>{{ n.tone === 'bad' ? 'Fix' : 'Check' }}</strong> {{ n.text }}</li>
    </ul>
    <p v-else class="ot-good" aria-live="polite">Every required tag is there.</p>

    <pre><code>{{ code || 'Fill in a field to see its tag.' }}</code></pre>
    <button type="button" class="ot-btn" :disabled="!code" @click="copy">{{ copied ? 'Copied' : 'Copy tags' }}</button>
  </div>
</template>

<style scoped>
.ot { margin: 24px 0 8px; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.ot-label { display: block; margin-bottom: 6px; font-size: 14px; font-weight: 600; }
.ot textarea, .ot input { width: 100%; min-height: 42px; padding: 8px 12px; border: 1px solid var(--vp-c-border); border-radius: 8px; background: var(--vp-c-bg); font-size: 16px; }
.ot textarea { display: block; resize: vertical; font-family: var(--vp-font-family-mono); font-size: 14px; line-height: 1.6; }
.ot textarea:focus-visible, .ot input:focus-visible, .ot button:focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 1px; }
.ot-or { margin: 16px 0 12px !important; }
.ot-fields { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 16px; align-items: end; }
.ot-clear { justify-self: start; min-height: 42px; padding: 0 14px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 15px; }
.ot-card { max-width: 420px; margin-top: 20px; overflow: hidden; border: 1px solid var(--vp-c-divider); border-radius: 10px; background: var(--vp-c-bg); }
.ot-pic { display: grid; place-items: center; aspect-ratio: 1.91; background: var(--vp-c-default-soft); color: var(--vp-c-text-2); font-size: 14px; }
.ot-text { display: grid; gap: 2px; padding: 12px 14px; font-size: 14px; line-height: 1.45; overflow-wrap: anywhere; }
.ot-text strong { font-size: 16px; }
.ot-text span { color: var(--vp-c-text-2); }
.ot-notes { margin: 16px 0 0 !important; padding: 0 !important; list-style: none !important; }
.ot-notes li { margin: 0; padding: 8px 0; border-top: 1px solid var(--vp-c-divider); font-size: 15px; line-height: 1.5; }
.bad strong { color: var(--vp-c-danger-1); }
.warn strong { color: var(--vp-c-warning-1); }
.ot-good { margin: 16px 0 0 !important; color: var(--vp-c-success-1); font-weight: 600; }
.ot-alert { margin: 8px 0 0 !important; padding: 10px 14px; border-radius: 8px; background: var(--vp-c-danger-soft); }
.ot pre { margin: 16px 0 12px; padding: 12px; overflow-x: auto; border-radius: 8px; background: var(--vp-c-bg); font-size: 13px; line-height: 1.7; }
.ot-btn { min-height: 42px; padding: 0 18px; border-radius: 8px; background: var(--vp-c-brand-3); color: var(--vp-c-white); font-weight: 600; }
.ot-btn:disabled { opacity: 0.5; }
@media (max-width: 560px) {
  .ot { padding: 14px; }
  .ot-fields { grid-template-columns: 1fr; }
}
</style>
