<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch, computed } from 'vue'
import {
  ZoomIn,
  ZoomOut,
  ScanLine,
  Rotate3D,
  RotateCcw,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
} from './icons'
import { map, names, defaultBack, animated, isFloor, type Zone } from './anatomy'
import type { makeView } from './anatomyRenderer'
const emit = defineEmits(['close', 'open', 'flat'])
const props = defineProps<{ id: string; preview?: boolean; posed?: boolean; animate?: boolean }>()
const regions = computed(() => map[props.id])
const angle = ref(regions.value.angle),
  focus = ref<Zone | null>(null),
  progress = ref(0),
  motion = ref(false),
  playing = ref(false)
const canvas = ref<HTMLCanvasElement>(),
  ready = ref(false),
  fallback = ref(false)
const closeup = ref(false),
  highlight = ref(true)
const cycleMs = ref(0)
const slow = ref(false)
const previewAngle: Record<string, number> = {
  strict: 58,
  pike: 62,
  air: 52,
  hinge: 122,
  reach: -31,
  bridge: 64,
  hollow: 70,
  crunch: 63,
  wallPush: 66,
  calfRaise: 125,
}
const canMove = computed(() => animated.includes(props.id))
let view: Awaited<ReturnType<typeof makeView>> | undefined
let frame = 0,
  animation = 0,
  disposed = false,
  observer: ResizeObserver | undefined
const reverse = computed(() => Math.cos((angle.value * Math.PI) / 180) < 0)
function draw() {
  if (frame || !view || disposed) return
  frame = requestAnimationFrame(() => {
    frame = 0
    try {
      view?.paint(
        angle.value,
        focus.value,
        progress.value,
        motion.value,
        closeup.value,
        highlight.value,
      )
      ready.value = true
    } catch {
      fallback.value = true
    }
  })
}
onMounted(async () => {
  const el = canvas.value!
  try {
    if (!el.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })) {
      fallback.value = true
      return
    }
    const lib = await import('./anatomyRenderer')
    if (disposed) return
    view = await lib.makeView(el, props.id)
    if (disposed) {
      view.dispose()
      return
    }
    cycleMs.value = view.frame?.duration ?? 0
    observer = new ResizeObserver(draw)
    observer.observe(el)
    if (props.posed) {
      motion.value = true
      progress.value = view.frame?.poster ?? (props.id === 'reach' ? 1 : 0.86)
      angle.value = view.frame?.angle ?? previewAngle[props.id] ?? 50
    }
    if (props.animate && canMove.value) {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches)
        seek(view.frame ? view.frame.poster * view.frame.duration : 1500)
      else toggle()
    }
    draw()
  } catch {
    fallback.value = true
  }
})
watch([angle, focus, progress, motion, closeup, highlight], draw)
onBeforeUnmount(() => {
  disposed = true
  observer?.disconnect()
  cancelAnimationFrame(frame)
  cancelAnimationFrame(animation)
  view?.dispose()
})
let drag = 0,
  origin = 0
function begin(e: PointerEvent) {
  origin = drag = e.clientX
  canvas.value?.setPointerCapture(e.pointerId)
}
function turn(e: PointerEvent) {
  if (canvas.value?.hasPointerCapture(e.pointerId)) {
    angle.value -= (e.clientX - drag) * 1.2
    drag = e.clientX
  }
}
function tap(e: PointerEvent) {
  if (props.preview && Math.abs(e.clientX - origin) < 5) emit('open')
}
function select(zone: Zone) {
  highlight.value = true
  focus.value = focus.value === zone ? null : zone
  if (!motion.value)
    angle.value = focus.value ? (defaultBack.includes(zone) ? 160 : 18) : regions.value.angle
  const el = canvas.value
  const dialog = el?.closest('dialog')
  if (el && dialog && el.getBoundingClientRect().top < dialog.getBoundingClientRect().top + 72) {
    dialog.scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
}
const elapsed = ref(0)
const supine = computed(() => ['bridge', 'hollow', 'crunch'].includes(props.id))
const horizontal = computed(() => motion.value && isFloor(props.id))
const duration = computed(
  () => cycleMs.value || (props.id === 'strict' ? 6000 : props.id === 'hollow' ? 7500 : 4200),
)
const timeline = computed(() => elapsed.value % duration.value)
function poseAt(ms: number) {
  elapsed.value = ms
  const phase = timeline.value
  progress.value = cycleMs.value
    ? phase / cycleMs.value
    : props.id === 'hollow'
      ? phase < 2000
        ? (1 - Math.cos((phase * Math.PI) / 2000)) / 2
        : phase < 5500
          ? 1
          : (1 + Math.cos(((phase - 5500) * Math.PI) / 2000)) / 2
      : props.id === 'strict'
        ? phase < 3000
          ? (1 - Math.cos((phase * Math.PI) / 3000)) / 2
          : phase < 4000
            ? 1
            : phase < 5400
              ? (1 + Math.cos(((phase - 4000) * Math.PI) / 1400)) / 2
              : 0
        : (1 - Math.cos((phase * Math.PI) / 2100)) / 2
}
function seek(time: number) {
  pause()
  if (!motion.value) {
    motion.value = true
    angle.value = view?.frame?.angle ?? 75
  }
  poseAt(time)
}
function pause() {
  playing.value = false
  cancelAnimationFrame(animation)
}
function reset() {
  pause()
  elapsed.value = 0
  motion.value = false
  progress.value = 0
  focus.value = null
  closeup.value = false
  highlight.value = true
  angle.value = regions.value.angle
}
function toggle() {
  if (playing.value) {
    pause()
    return
  }
  if (!motion.value) {
    motion.value = true
    angle.value = view?.frame?.angle ?? 75
  }
  playing.value = true
  let start = performance.now()
  let last = 0
  function step(ms: number) {
    if (disposed || !playing.value || document.hidden) {
      pause()
      return
    }
    if (ms - last >= 1000 / 30 - 1) {
      last = ms
      poseAt(elapsed.value + Math.max(0, ms - start) * (slow.value ? 0.5 : 1))
      start = ms
    }
    animation = requestAnimationFrame(step)
  }
  animation = requestAnimationFrame(step)
}
function hide() {
  if (document.hidden) pause()
}
onMounted(() => document.addEventListener('visibilitychange', hide))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', hide))
watch(fallback, (failed) => {
  if (failed) {
    emit('flat')
    pause()
    observer?.disconnect()
    cancelAnimationFrame(frame)
    view?.dispose()
    view = undefined
  }
})
</script>
<template>
  <div class="atlas" :class="{ preview }">
    <div class="figure" :class="{ floor: !fallback && horizontal, fallback, 'glass-stage': !preview }">
      <canvas
        v-if="!fallback"
        ref="canvas"
        :aria-label="
          'Silhouette en 3D · ' + [...regions.main, ...regions.assist].map((k) => names[k]).join(', ')
        "
        role="img"
        @webglcontextlost="fallback = !disposed"
        @pointerdown="begin"
        @pointermove="turn"
        @pointerup="tap"
      />
      <img v-else :src="'/anatomy/' + id + '.webp'" alt="Silhouette vue de face et de dos" />
      <span v-if="!ready && !fallback" role="status">Chargement…</span>
      <svg
        class="orbit"
        v-if="!fallback && !closeup && (!motion || posed)"
        viewBox="0 0 220 34"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <ellipse
          cx="110"
          cy="17"
          rx="107"
          ry="15"
          fill="none"
          stroke="currentColor"
          stroke-opacity=".32"
        />
        <path d="M1 17h7m204 0h7M110 28v6" stroke="currentColor" />
        <circle
          :cx="110 + 107 * Math.sin((angle * Math.PI) / 180)"
          :cy="17 + 15 * Math.cos((angle * Math.PI) / 180)"
          r="2.8"
          fill="var(--hot)"
        />
      </svg>
      <template v-if="ready && !fallback && !preview">
        <div class="layers">
          <button
            aria-label="Cibles musculaires"
            :aria-pressed="highlight"
            @click="
              () => {
                highlight = !highlight
                focus = null
              }
            "
          >
            <ScanLine :size="16" />Cibles
          </button>
          <button
            class="ic"
            :aria-label="closeup ? 'Réduire la vue' : 'Agrandir la vue'"
            @click="closeup = !closeup"
          >
            <ZoomOut v-if="closeup" /><ZoomIn v-else />
          </button>
        </div>
        <span v-if="motion && id === 'breath'" class="breathing">{{
          progress < 0.42 ? 'Inspire' : 'Expire'
        }}</span>
        <button class="ic reset" aria-label="Vue initiale" @click="reset">
          <RotateCcw :size="18" />
        </button>
        <button class="ic left" aria-label="Tourner à gauche" @click="angle -= 45">
          <ChevronLeft />
        </button>
        <button class="ic right" aria-label="Tourner à droite" @click="angle += 45">
          <ChevronRight />
        </button>
        <div class="ctrl">
          <button :aria-pressed="!reverse" @click="angle = 0">
            {{ horizontal ? (supine ? 'Pieds' : 'Tête') : 'Face' }}</button><button
            :aria-pressed="reverse"
            @click="angle = 180"
          >
            {{ horizontal ? (supine ? 'Tête' : 'Pieds') : 'Dos' }}
          </button>
        </div>
      </template>
    </div>
    <template v-if="!preview">
      <div class="tools3d" v-if="ready && !fallback">
        <button v-if="canMove" class="play3d" @click="toggle">
          <Pause v-if="playing" :size="15" fill="currentColor" /><Play
            v-else
            :size="15"
            fill="currentColor"
          />{{ playing ? 'Pause' : motion ? 'Reprendre' : 'Voir le geste' }}
        </button>
        <input
          v-if="motion"
          type="range"
          min="0"
          :max="duration - 1"
          :value="timeline"
          aria-label="Décomposer le geste"
          @input="seek(Number(($event.target as HTMLInputElement).value))"
        />
        <button
          v-if="motion"
          class="speed"
          type="button"
          :aria-label="(slow ? '0,5×' : '1×') + ' · Lecture au ralenti'"
          :aria-pressed="slow"
          @click="slow = !slow"
        >
          {{ slow ? '0,5×' : '1×' }}
        </button>
        <div v-else><Rotate3D :size="18" /> Glisse pour tourner</div>
      </div>
      <p v-else-if="fallback" class="muted">Vues de face et de dos. La rotation nécessite WebGL 2.</p>
      <p>{{ regions.action }}</p>
      <div class="group" v-for="(zones, i) in [regions.main, regions.assist]" :key="i">
        <template v-if="zones.length"
          ><h3 :class="{ support: i }">{{ i ? 'En complément' : 'Zones principales' }}</h3>
          <p v-if="fallback" class="static-zones">{{ zones.map((k) => names[k]).join(' · ') }}</p>
          <div v-else class="choices">
            <button v-for="key in zones" :key="key" :aria-pressed="focus === key" @click="select(key)">
              {{ names[key] }}
            </button>
          </div></template
        >
      </div>
      <p
        class="muted"
        v-if="
          regions.main.includes('hip') ||
          regions.main.includes('ribs') ||
          regions.main.includes('upper') ||
          regions.assist.includes('hip') ||
          regions.assist.includes('upper')
        "
      >
        Les muscles profonds sont repérés en surface. Les couleurs indiquent les régions concernées.
      </p>
    </template>
  </div>
</template>
<style scoped>
.figure {
  container-type: inline-size;
  position: relative;
  --light: 50% 38%;
  color: white;
  border-radius: 14px;
  overflow: hidden;
  display: grid;
  place-items: center;
}
.figure::before {
  content: '';
  position: absolute;
  bottom: 1.9%;
  width: 48%;
  height: 4%;
  background: radial-gradient(ellipse, #080808cf, transparent 65%);
}
.orbit {
  position: absolute;
  height: 8%;
  width: min(72%, 25dvh);
  bottom: 0.5%;
  pointer-events: none;
  color: #b8bcbd;
}
.figure.floor .ctrl {
  display: flex;
}
.figure.floor::before {
  width: 93%;
  bottom: calc(48% - min(16cqw, 125px));
}
.figure.floor .left,
.figure.floor .right {
  top: 10%;
}
.figure.floor .reset {
  top: auto;
  bottom: 6px;
  right: 6px;
}
.figure canvas,
.figure img {
  height: clamp(280px, 44dvh, 520px);
  width: 100%;
  display: block;
  position: relative;
  touch-action: pan-y;
  cursor: grab;
  object-fit: contain;
  min-width: 0;
}
.figure img {
  cursor: default;
}
.figure canvas:active {
  cursor: grabbing;
}
.figure > span,
.figure button,
.ctrl {
  position: absolute;
}
.figure > button {
  width: 44px;
  height: 44px;
  border-radius: 100%;
}
.figure > button:hover {
  background: #ffffff18;
}
.left {
  left: 2px;
}
.right {
  right: 2px;
}
.reset {
  right: 4px;
  top: 4px;
}
.ctrl {
  left: 6px;
  bottom: 8px;
  display: grid;
}
.ctrl button {
  position: static;
  font-size: 13px;
  width: 50px;
  color: #c5c6c7;
}
.ctrl button[aria-pressed='true'] {
  color: white;
  text-decoration: underline;
  text-underline-offset: 5px;
  text-decoration-color: var(--hot);
  text-decoration-thickness: 2px;
}
.tools3d,
.tools3d div,
.group h3,
.play3d {
  display: flex;
  align-items: center;
  gap: 8px;
}
.tools3d {
  justify-content: space-between;
  margin-top: 12px;
  min-height: 32px;
  color: #555957;
  font-size: 13px;
}
.tools3d div {
  margin-left: auto;
}
.play3d {
  flex: none;
  padding: 0 17px;
  border-radius: 32px;
  background: var(--ink);
  color: white;
  font-size: 14px;
}
.tools3d .speed {
  border-radius: 24px;
  min-width: 46px;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  background: color-mix(in srgb, var(--ink) 6%, transparent);
}
.tools3d .speed[aria-pressed='true'] {
  background: var(--ink);
  color: var(--hot);
}
.figure .breathing {
  position: absolute;
  bottom: 15%;
  right: 5%;
  color: var(--hot);
  font-size: 14px;
  font-weight: 650;
}
.tools3d input {
  flex: 1;
  min-width: 0;
  accent-color: var(--action);
  margin: 0 10px;
}
.group {
  margin: 18px 0;
}
.group h3 {
  font-size: 14px;
  font-weight: 580;
  letter-spacing: -0.01em;
}
.group h3::before {
  content: '';
  width: 9px;
  height: 9px;
  background: #d81a1b;
  border-radius: 50%;
}
.group h3.support::before {
  background: #ff8873;
}
.choices {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.choices button {
  font-size: 14px;
  font-weight: 560;
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 8px 13px;
}
.choices button[aria-pressed='true'] {
  background: var(--ink);
  color: white;
  border-color: var(--ink);
}
.fallback::before {
  display: none;
}
.atlas p {
  font-size: 15px;
  margin-top: 17px;
}
.atlas p.static-zones {
  margin-top: 4px;
}
.preview,
.preview .figure,
.preview .figure canvas,
.preview .figure img {
  width: 100%;
  height: 100%;
  min-height: 0;
}
.preview .figure {
  border-radius: 0;
  background: transparent;
}
.preview .orbit {
  width: 85%;
  max-width: 230px;
}
.preview .figure canvas {
  cursor: grab;
}
@media (max-width: 365px) {
  .play3d {
    padding: 0 12px;
  }
  .tools3d div {
    font-size: 12px;
  }
}
.layers {
  position: absolute;
  top: 7px;
  left: 8px;
  display: flex;
  align-items: center;
  gap: 4px;
}
.layers button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border-radius: 22px;
  position: static;
  background: #0a1a2852;
  -webkit-backdrop-filter: var(--frost);
  backdrop-filter: var(--frost);
  box-shadow: var(--glass-rim);
  min-height: 44px;
  font-size: 12px;
}
/* En position debout la loupe en haut masquait le poignet levé ou le visage. */
.figure:not(.floor) .layers {
  inset: 0;
  pointer-events: none;
}
.figure:not(.floor) .layers button {
  pointer-events: auto;
  position: absolute;
  top: 7px;
  left: 8px;
}
.figure:not(.floor) .layers .ic {
  inset: auto 8px 8px auto;
}
.layers button:first-child {
  padding: 0 12px;
}
.layers button[aria-pressed='true'] {
  color: var(--hot);
}
.figure.floor .left,
.figure.floor .right {
  top: calc(80% - 22px);
  background: #06141e6b;
}
.figure.floor .ctrl {
  left: 50%;
  transform: translateX(-50%);
  gap: 4px;
}
.figure.floor .reset {
  top: 4px;
  bottom: auto;
}
.figure canvas {
  filter: drop-shadow(0 0 12px #63e4ff24);
}
.orbit {
  z-index: 0;
}
.ctrl button {
  background: #09182259;
  -webkit-backdrop-filter: var(--frost);
  backdrop-filter: var(--frost);
  box-shadow: var(--glass-rim);
  border-radius: 22px;
}
@media (min-width: 601px) {
  .figure canvas,
  .figure img {
    height: clamp(345px, 53dvh, 580px);
  }
}
</style>
