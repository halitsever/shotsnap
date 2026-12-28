<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { readAnswer } from './retry-time'

const now = ref(0)
const pasted = ref(0)
const input = ref('')
let timer: ReturnType<typeof setInterval> | undefined

const answer = computed(() => readAnswer(input.value, pasted.value))
const left = computed(() => (answer.value.best ? Math.ceil((answer.value.best.at - now.value) / 1000) : 0))

watch(input, () => { pasted.value = now.value = Date.now() }, { flush: 'sync' })

function wait(seconds: number) {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor(seconds / 3600) % 24
  const m = Math.floor(seconds / 60) % 60
  const s = seconds % 60
  const parts = d ? [`${d} d`, `${h} h`] : h ? [`${h} h`, `${m} min`] : m ? [`${m} min`, `${s} s`] : [`${s} s`]
  return parts.join(' ')
}
const clock = (at: number) =>
  new Intl.DateTimeFormat('en-GB', { ...(Math.abs(at - now.value) > 72000000 ? { weekday: 'short', day: 'numeric', month: 'short' } : {}), hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(at)

const samples: [string, () => string][] = [
  ['Seconds', () => 'HTTP/2 429\nretry-after: 95'],
  ['GitHub', () => `HTTP/2 403\nx-ratelimit-limit: 60\nx-ratelimit-remaining: 0\nx-ratelimit-reset: ${Math.floor(Date.now() / 1000) + 1510}`],
  ['No time given', () => 'HTTP/2 429\ncontent-type: text/plain; charset=utf-8\n\nToo Many Requests'],
]

onMounted(() => {
  now.value = Date.now()
  input.value = samples[0][1]()
  timer = setInterval(() => { now.value = Date.now() }, 1000)
})
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <div class="rc">
    <label class="rc-label" for="rc-in">Paste the headers of the answer, for example from <code>curl -i</code></label>
    <textarea id="rc-in" v-model="input" rows="5" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="HTTP/2 429" />
    <div class="rc-row"><span>Examples:</span><button v-for="[name, make] in samples" :key="name" type="button" @click="input = make()">{{ name }}</button></div>
    <div v-if="answer.text" class="rc-out">
      <p v-if="answer.billing" class="rc-warn">This answer talks about money or a quota. Waiting may not help. Look at the credits and spend limits of your account.</p>
      <template v-if="answer.best">
        <p class="rc-big" role="timer">{{ left > 0 ? `Try again in ${wait(left)}` : 'You can try again now' }}</p>
        <p v-if="left > 0">At {{ clock(answer.best.at) }} on your clock, from <code>{{ answer.best.source }}</code>.</p>
        <p v-else><code>{{ answer.best.source }}</code> pointed to {{ clock(answer.best.at) }}, and that has passed.</p>
      </template>
      <template v-else>
        <p class="rc-big">The server gives no time</p>
        <p>Wait 1 minute and try once. If it fails, double the wait: 2 minutes, then 4, then 8.</p>
      </template>
      <ul v-if="answer.hints.some((h) => h.kind === 'full')">
        <li v-for="h in answer.hints.filter((x) => x.kind === 'full')" :key="h.source"><code>{{ h.source }}</code> says the whole limit is back at {{ clock(h.at) }}. A single request can work earlier.</li>
      </ul>
    </div>
  </div>
</template>

<style scoped>
.rc { margin: 24px 0; padding: 20px; border: 1px solid var(--vp-c-divider); border-radius: 12px; background: var(--vp-c-bg-soft); }
.rc-label { display: block; margin-bottom: 8px; font-weight: 600; }
.rc textarea { display: block; width: 100%; padding: 10px 12px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font: 14px/1.6 var(--vp-font-family-mono); resize: vertical; }
.rc-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; font-size: 15px; }
.rc button { min-height: 40px; padding: 0 14px; border: 1px solid var(--vp-c-divider); border-radius: 8px; background: var(--vp-c-bg); font-size: 15px; font-weight: 500; }
.rc button:hover { border-color: var(--vp-c-brand-1); }
.rc :focus-visible { outline: 2px solid var(--vp-c-brand-1); outline-offset: 2px; }
.rc-out { margin-top: 20px; }
.rc p { margin: 6px 0 0; }
.rc .rc-big { font-size: 24px; font-weight: 600; line-height: 1.35; font-variant-numeric: tabular-nums; }
.rc .rc-warn { margin-bottom: 14px; padding: 10px 14px; border-radius: 8px; background: var(--vp-c-warning-soft); }
.rc ul { margin: 14px 0 0; padding-left: 20px; font-size: 15px; overflow-wrap: anywhere; }
@media (max-width: 560px) { .rc { padding: 14px; } }
</style>
