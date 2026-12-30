<script setup lang="ts">
import { computed, reactive } from 'vue'
import { code, rows, type Page } from './wait-until'

const page = reactive<Page>({ image: true, data: true, poll: false, stream: false })
const PARTS: [keyof Page, string][] = [
  ['image', 'A slow image (1.5 s)'],
  ['data', 'Data a script fetches after load (2.5 s)'],
  ['poll', 'A request every 300 ms'],
  ['stream', 'A connection that stays open'],
]
const list = computed(() => rows(page))
const snippet = computed(() => code(page))
const seconds = (ms: number) => (ms < 100 ? 'at once' : `${(ms / 1000).toFixed(1)} s`)
</script>

<template>
  <div class="wu">
    <fieldset>
      <legend>What does your page have?</legend>
      <label v-for="[id, text] in PARTS" :key="id"><input v-model="page[id]" type="checkbox"> {{ text }}</label>
    </fieldset>
    <ul aria-live="polite">
      <li v-for="row in list" :key="row.name">
        <code>{{ row.name }}</code>
        <strong>{{ row.ms === null ? 'never, times out' : seconds(row.ms) }}</strong>
        <span v-if="row.ms !== null" :class="row.missing.length ? 'wu-bad' : 'wu-ok'">{{ row.missing.length ? `too early: no ${row.missing.join(', no ')}` : 'page is complete' }}</span>
      </li>
    </ul>
    <p>Use this:</p>
    <pre><code>{{ snippet }}</code></pre>
  </div>
</template>

<style scoped>
.wu { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.wu fieldset { margin: 0; padding: 0; border: 0; }
.wu legend { margin-bottom: 4px; font-weight: 600; }
.wu label { display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: 15px; }
.wu input { flex: none; width: 18px; height: 18px; accent-color: var(--vp-c-brand-1); }
.wu ul { margin: 14px 0 0; padding: 0; list-style: none; }
.wu li { display: grid; grid-template-columns: 170px 140px 1fr; gap: 2px 12px; align-items: baseline; margin: 0; padding: 10px 0; border-top: 1px solid var(--vp-c-divider); font-size: 15px; }
.wu li code { padding: 0; background: none; }
.wu .wu-bad { color: var(--vp-c-danger-1); }
.wu .wu-ok { color: var(--vp-c-success-1); }
.wu p { margin: 16px 0 0; font-weight: 600; }
.wu pre { margin: 8px 0 0; padding: 12px 14px; border-radius: 8px; background: #16181d; color: #d7dae0; font-size: 13px; line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
.wu pre code { padding: 0; background: none; color: inherit; }
.wu :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
@media (max-width: 640px) { .wu { padding: 14px; } .wu li { grid-template-columns: 1fr auto; } .wu li span { grid-column: 1 / -1; } }
</style>
