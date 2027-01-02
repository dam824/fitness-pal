<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{ labels: readonly string[]; label: string; modelValue: number }>()
const emit = defineEmits<{ 'update:modelValue': [index: number] }>()
const track = ref<HTMLDivElement>()
const lens = ref<{ width: string; transform: string }>()
const overflow = ref(false)
const preview = ref<number>()
let observer: ResizeObserver | undefined
const buttons = () => Array.from(track.value!.querySelectorAll('button'))

function position() {
  const bar = track.value!
  const items = buttons()
  const item = items[preview.value ?? props.modelValue]
  if (!item) return
  const { offsetLeft: left, offsetWidth: width } = item
  lens.value = { width: width + 'px', transform: 'translateX(' + left + 'px)' }
  const last = items[items.length - 1]
  overflow.value = last.offsetLeft + last.offsetWidth > bar.clientWidth
  if (overflow.value && (left < bar.scrollLeft || left + width > bar.scrollLeft + bar.clientWidth))
    bar.scrollLeft = left - (bar.clientWidth - width) / 2
}

onMounted(() => {
  observer = new ResizeObserver(position)
  for (const element of [track.value!, ...buttons()]) observer.observe(element)
  position()
})
onBeforeUnmount(() => observer?.disconnect())
watch([() => props.modelValue, preview], position, { flush: 'post' })

// Preview the selection while dragging. Only filter the list when the finger lifts.
let startX = 0
let dragged = false
function start(e: PointerEvent) {
  if (!e.isPrimary || e.button !== 0) return
  dragged = false
  startX = e.clientX
  if (!overflow.value) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}
function move(e: PointerEvent) {
  const target = e.currentTarget as HTMLElement
  if (overflow.value || !e.isPrimary || !target.hasPointerCapture(e.pointerId)) return
  if (!dragged && Math.abs(e.clientX - startX) < 6) return
  dragged = true
  const items = buttons()
  const i = items.findIndex((b) => e.clientX < b.getBoundingClientRect().right)
  preview.value = i < 0 ? items.length - 1 : i
}
function finish() {
  if (preview.value !== undefined) emit('update:modelValue', preview.value)
  preview.value = undefined
}
function choose(event: MouseEvent, i: number) {
  if (!dragged || !event.detail) emit('update:modelValue', i)
}
function step(i: number) {
  const items = buttons()
  const next = (i + items.length) % items.length
  items[next].focus({ preventScroll: true })
  emit('update:modelValue', next)
}
</script>

<template>
  <div ref="track" class="slider" :class="{ overflow }" role="group" :aria-label="label">
    <span v-if="lens" aria-hidden="true" :style="lens" />
    <button
      v-for="(text, i) of labels"
      :key="text"
      type="button"
      :aria-pressed="modelValue === i"
      :class="{ selected: (preview ?? modelValue) === i }"
      @pointerdown="start"
      @pointermove="move"
      @pointerup="finish"
      @pointercancel="preview = undefined"
      @lostpointercapture="preview = undefined"
      @click="choose($event, i)"
      @keydown.left.prevent="step(i - 1)"
      @keydown.right.prevent="step(i + 1)"
    >
      {{ text }}
    </button>
  </div>
</template>

<style scoped>
.slider {
  position: relative;
  display: flex;
  padding-inline: 4px;
  min-width: 0;
  overflow-x: auto;
  scrollbar-width: none;
  border-radius: 99px;
  background: linear-gradient(170deg, #c0cbd037, #a6b6be3d);
  box-shadow:
    inset 0 1px 2px #334e5d12,
    inset 0 0 0 1px #597b8a09;
  -webkit-user-select: none;
  user-select: none;
}
.slider span {
  position: absolute;
  inset: 4px auto 4px 0;
  border-radius: inherit;
  background: linear-gradient(160deg, #fff, #ffffffbf);
  box-shadow:
    inset 0 0 0 1px #ffffffcc,
    0 1px 4px #2135491a,
    0 2px 6px #2135490a;
  transition:
    transform 260ms cubic-bezier(0.22, 1, 0.36, 1),
    width 220ms ease;
}
.slider button {
  position: relative;
  flex: 1 0 auto;
  min-width: 44px;
  padding-inline: clamp(7px, 2vw, 18px);
  font-size: clamp(13px, 3.36vw, 15px);
  white-space: nowrap;
  font-weight: 560;
  color: #4b5c65;
  letter-spacing: -0.018em;
  border-radius: inherit;
  transition: color 140ms;
  outline-offset: -3px;
}
.slider:not(.overflow) button {
  touch-action: pan-y pinch-zoom;
}
.slider button.selected {
  color: var(--action);
}
@media (forced-colors: active) {
  .slider button.selected {
    outline: 2px solid Highlight;
  }
}
</style>
