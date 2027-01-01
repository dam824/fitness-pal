<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted, watch } from 'vue'
import {
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  Undo2,
  Plus,
  Check,
  Expand,
  X,
} from 'lucide-vue-next'
import { plan } from './sport'
import { stamp, tick, hit, type Run } from './clock'
import { moves } from './moves'
import { pose } from './anatomy'
import Anatomy from './Anatomy.vue'
import Demo from './Demo.vue'
import Sheet from './Sheet.vue'
const props = defineProps<{ run: Run; sound: boolean; fresh: boolean }>()
const emit = defineEmits(['sound', 'finish', 'discard', 'save'])
const r = props.run,
  p = plan(r.day, r.level, r.kind, r.assessment),
  step = computed(() => p.steps[r.index] || p.steps.at(-1)!)
const paused = ref(!props.fresh),
  demo = ref(''),
  quit = ref(false),
  resume = ref(false)
const showPose = computed(() => step.value.items.length === 1)
const phaseTrack = computed(() => {
  const bars: { name: string; seconds: number; elapsed: number }[] = []
  p.steps.forEach((v, i) => {
    const last = bars.at(-1)
    if (!last || last.name !== v.block) bars.push({ name: v.block, seconds: 0, elapsed: 0 })
    const bar = bars.at(-1)!
    bar.seconds += v.seconds
    bar.elapsed += i < r.index ? v.seconds : i === r.index ? r.elapsed / 1000 : 0
  })
  return bars
})
const free = computed(() => ['time', 'amrap'].includes(step.value.mode))
const rest = computed(() => step.value.mode === 'rest')
const completed = computed(() => step.value.mode === 'time' && r.laps.length === p.rounds)
const next = computed(() => p.steps.slice(r.index + 1).find((s) => s.mode !== 'rest'))
const left = computed(() => Math.ceil(step.value.seconds - r.elapsed / 1000))
const release = computed(
  () =>
    step.value.mode === 'strength' &&
    step.value.items[0].id === 'hollow' &&
    r.elapsed >= step.value.items[0].reps * 1000,
)
const mode = computed(() =>
  release.value ? 'Relâche' : rest.value ? 'Repos' : completed.value ? 'Arrivée' : step.value.block,
)
const minute = computed(() => step.value.block === 'EMOM')
const validated = computed(() => r.hits.includes(step.value.round))
let ac: AudioContext | undefined,
  lock: WakeLockSentinel | undefined,
  prev = 0,
  timer: number,
  ending = false
const hint = ref('')
function mark() {
  const at = r.index
  if (!paused.value) loop()
  if (at !== r.index) return
  if (!paused.value && !ending) {
    hit(r, p)
    beep(completed.value)
  }
}
async function wake() {
  if (!paused.value && navigator.wakeLock && !lock) {
    try {
      const a = await navigator.wakeLock.request('screen')
      lock = a
      a.onrelease = () => {
        if (lock === a) lock = undefined
      }
      if (paused.value) a.release()
    } catch {
      hint.value = 'Garde l’écran actif.'
    }
  } else if (!navigator.wakeLock) hint.value = 'Garde l’écran actif.'
}
function beep(last = false, force = false) {
  if (!props.sound && !force) return
  try {
    ac ??= new AudioContext()
    if (ac.state === 'suspended')
      ac.resume().catch(() => {
        hint.value = 'Son indisponible'
      })
    const os = ac.createOscillator(),
      v = ac.createGain()
    os.frequency.value = last ? 945 : 625
    v.gain.value = 0.18
    v.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + (last ? 0.55 : 0.23))
    os.connect(v).connect(ac.destination)
    os.start()
    os.stop(ac.currentTime + 0.6)
  } catch {
    hint.value = 'Son indisponible'
  }
}
function pause() {
  paused.value = true
  lock?.release().catch(() => {})
  lock = undefined
  emit('save')
}
function play() {
  prev = performance.now()
  paused.value = false
  wake()
  beep(true)
}
function show(id: string) {
  resume.value = !paused.value
  pause()
  demo.value = id
}
function closeDemo() {
  demo.value = ''
  if (resume.value) play()
}
function finish(full: boolean) {
  ending = true
  pause()
  emit('finish', full)
}
function skip() {
  if (!completed.value) r.skipped = true
  if (r.index === p.steps.length - 1) return finish(false)
  r.index++
  r.elapsed = 0
  emit('save')
}
function loop() {
  if (paused.value || ending) return
  const now = performance.now(),
    delta = now - prev,
    before = left.value,
    i = r.index
  prev = now
  const state = tick(r, p, delta)
  if (state === 'pause') return pause()
  if (state === 'end') {
    beep(true)
    finish(true)
    return
  }
  if (before !== left.value || i !== r.index) {
    if (i !== r.index || left.value <= 3) beep(i !== r.index)
    else if (release.value && left.value === 45 - step.value.items[0].reps) beep(true)
    emit('save')
  }
}
function hidden() {
  resume.value = false
  pause()
}
function visibility() {
  if (document.hidden) hidden()
}
function protect(e: BeforeUnloadEvent) {
  if (!ending && !paused.value) {
    e.preventDefault()
    e.returnValue = true
  }
}
function ask() {
  pause()
  quit.value = true
}
function back() {
  history.pushState({ player: true }, '')
  if (demo.value) closeDemo()
  else ask()
}
onMounted(() => {
  if (props.fresh) play()
  timer = window.setInterval(loop, 100)
  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pagehide', hidden)
  window.addEventListener('beforeunload', protect)
  if (!history.state?.player) history.pushState({ player: true }, '')
  window.addEventListener('popstate', back)
})
onUnmounted(() => {
  clearInterval(timer)
  lock?.release().catch(() => {})
  ac?.close().catch(() => {})
  document.removeEventListener('visibilitychange', visibility)
  window.removeEventListener('pagehide', hidden)
  window.removeEventListener('beforeunload', protect)
  window.removeEventListener('popstate', back)
})
watch(
  () => [...r.hits, ...r.laps],
  () => emit('save'),
)
</script>
<template>
  <div class="boxclock" :class="{ rest: rest || release, dense: step.items.length >= 3 }">
    <div class="clockbody">
      <div class="timearea">
        <header>
          <button class="ic" aria-label="Quitter" @click="ask"><X /></button
          ><strong
            >{{ p.title }} <span> / {{ stamp(r.active / 1000) }}</span></strong
          ><button
            class="ic"
            :aria-label="sound ? 'Couper le son' : 'Activer le son'"
            @click="
              () => {
                emit('sound')
                if (!sound) beep(true, true)
              }
            "
          >
            <Volume2 v-if="sound" /><VolumeX v-else />
          </button>
        </header>
        <div class="phases" aria-hidden="true">
          <div v-for="bar in phaseTrack" :key="bar.name" :style="{ flex: bar.seconds }">
            <i :style="{ width: (bar.elapsed / bar.seconds) * 100 + '%' }" />
          </div>
        </div>
        <div class="clocktitle" aria-live="polite">{{ paused ? 'Pause · ' : '' }}{{ mode }}</div>
        <div class="digits" role="timer">{{ stamp(completed ? r.laps.at(-1)! : left) }}</div>
        <div class="progress">
          <div :style="{ width: 100 * (1 - r.elapsed / 1000 / step.seconds) + '%' }" />
        </div>
        <div class="rounds">
          <template v-if="free"
            >{{ r.laps.length }} tour{{ r.laps.length > 1 ? 's' : '' }}
            <template v-if="p.rounds">/ {{ p.rounds }}</template
            ><template v-else> · {{ p.per }} reps par tour</template></template
          >
          <template v-else
            >{{
              step.block === 'Mobilité' ? 'Tour' : minute || step.block === 'Force' ? 'Minute' : 'Geste'
            }}
            {{ step.round }} / {{ step.total }}
            <template v-if="minute">
              · {{ r.hits.length }} validée{{ r.hits.length > 1 ? 's' : '' }}</template
            ></template
          >
        </div>
      </div>
      <div class="workarea">
        <div class="lineup" :class="{ single: step.items.length === 1 }">
          <small v-if="rest">{{ next ? 'À suivre · ' + next.block : 'Relâche le corps' }}</small>
          <template v-if="!completed">
            <button v-for="it in step.items" :key="it.id" class="gesture" @click="show(it.id)">
              <div class="stage" :class="{ live: showPose }">
                <Anatomy
                  v-if="showPose && !demo && !rest && !release && !paused"
                  :id="it.id"
                  preview
                  animate
                />
                <img v-else :src="pose(it.id)" alt="" />
                <Expand :size="17" />
              </div>
              <div>
                <strong>{{
                  it.id === 'strict' && p.kind === 'C' ? 'Pompes strictes' : moves[it.id]?.name || it.id
                }}</strong><span>{{ release ? 'Repose-toi' : it.dose }}</span>
              </div>
            </button>
          </template>
          <p v-else>Temps enregistré. Marche à ton rythme ou passe au retour au calme.</p>
          <small v-if="!rest && !completed">{{
            next
              ? 'Ensuite · ' +
                (next.block !== step.block ? next.block : moves[next.items[0].id]?.name || '')
              : 'Ensuite · Bilan'
          }}</small>
        </div>
        <div class="clockactions">
          <small v-if="hint && (!free || paused)">{{ hint }}</small>
          <div class="pair">
            <template v-if="free && !paused">
              <button
                class="undo"
                aria-label="Annuler le dernier tour"
                :disabled="!r.laps.length"
                @click="r.laps.pop()"
              >
                <Undo2 />
              </button>
              <button v-if="!completed" class="primary" :disabled="paused" @click="mark">
                <Plus /> Valider le tour
              </button>
              <button v-else class="primary" @click="skip">Retour au calme</button>
            </template>
            <button v-if="minute && !paused" class="primary" :disabled="paused" @click="mark">
              <component :is="validated ? Undo2 : Check" />{{
                validated ? 'Annuler la minute' : 'Valider la minute'
              }}
            </button>
            <button
              :class="['primary', { light: !paused, compact: (free || minute) && !paused }]"
              :aria-label="paused ? 'Reprendre' : 'Pause'"
              @click="paused ? play() : pause()"
            >
              <Play v-if="paused" fill="currentColor" /><Pause v-else fill="currentColor" />{{
                paused ? 'Reprendre' : free || minute ? '' : 'Pause'
              }}
            </button>
            <button v-if="paused" class="undo" aria-label="Passer cette étape" @click="skip">
              <SkipForward />
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
  <Demo v-if="demo" animate :id="demo" @close="closeDemo" />
  <Sheet v-if="quit" title="Arrêter la séance ?" @close="quit = false">
    <p>Le chrono est en pause. Tu peux conserver le travail déjà fait dans ton journal.</p>
    <button class="primary" @click="finish(false)">Passer au bilan</button>
    <button
      class="secondary"
      @click="
        () => {
          quit = false
          play()
        }
      "
    >
      Continuer la séance
    </button>
    <button class="danger" @click="emit('discard')">Abandonner sans enregistrer</button>
  </Sheet>
</template>
<style scoped>
.boxclock {
  position: fixed;
  inset: 0;
  background: var(--night);
  color: white;
  overflow: auto;
  z-index: 5;
  --accent: var(--hot);
  font-weight: 540;
}
.rest {
  --accent: #9ce4cb;
}
.clockbody {
  padding: calc(10px + env(safe-area-inset-top)) max(18px, env(safe-area-inset-right))
    calc(14px + env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left));
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  max-width: 570px;
  margin: auto;
  text-align: center;
}
header,
.pair,
.gesture {
  display: flex;
  align-items: center;
  gap: 12px;
}
header {
  justify-content: space-between;
  font-size: 15px;
}
header span,
small {
  color: #bdc2cd;
}
.clocktitle,
small {
  font-size: clamp(11px, 1.66dvh, 14px);
  font-weight: 500;
  letter-spacing: 0.035em;
  text-transform: uppercase;
}
.clocktitle {
  color: var(--accent);
  font-size: clamp(16px, 2.4dvh, 21px);
  margin-top: 1.5dvh;
}
.digits {
  font: 530 min(31vw, 16dvh, 172px)/1 'Inter Tight Variable';
  font-feature-settings: 'tnum';
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.05em;
}
.progress {
  background: #393d44;
  height: 3px;
  margin: 2.5dvh auto 12px;
}
.progress div {
  background: var(--accent);
  height: 100%;
}
.rounds {
  font-size: 17px;
  font-weight: 480;
}
.workarea,
.lineup,
.clockactions {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.workarea,
.lineup {
  flex: 1;
  justify-content: center;
}
.lineup {
  margin: 1.5dvh 0;
}
.gesture {
  text-align: left;
  line-height: 1.23;
  font-size: clamp(17px, 2.4dvh, 23px);
}
.gesture span {
  display: block;
  color: var(--accent);
  font-size: 1em;
  font-weight: 510;
  margin-top: 3px;
}
.stage {
  background: radial-gradient(ellipse at 50% 45%, #153b4d, #0b202e 85%);
  position: relative;
  border-radius: 10px;
  display: grid;
  place-items: center;
  flex: none;
  width: clamp(60px, min(11dvh, 24vw), 108px);
  overflow: hidden;
  height: clamp(56px, 8.5dvh, 90px);
}
.stage img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  position: absolute;
}
.stage svg {
  display: none;
}
.single .stage {
  width: 100%;
  height: clamp(123px, 23dvh, 275px);
}
.single .stage svg {
  display: block;
  position: absolute;
  right: 10px;
  top: 10px;
  color: white;
}
.single .gesture {
  flex-direction: column;
  text-align: center;
  font-size: clamp(21px, 3.4dvh, 32px);
  letter-spacing: -0.04em;
}
.undo {
  width: 68px;
  flex: none;
  background: #343840;
  height: 58px;
  border-radius: 50%;
  display: grid;
  place-items: center;
}
.primary {
  min-height: 58px;
  font-size: 19px;
  border-radius: 32px;
}
.light {
  background: white;
  color: #101317;
}
@media (max-height: 720px) {
  .lineup,
  .workarea,
  .clockactions {
    gap: 6px;
  }
  .lineup {
    margin: 5px 0;
  }
  .clocktitle {
    margin: 0;
  }
  .digits {
    font-size: min(29vw, 14dvh);
  }
  .progress {
    margin: 12px 0 6px;
  }
  .single .stage {
    height: 20dvh;
  }
  .primary,
  .undo {
    min-height: 50px;
    height: 50px;
  }
  .rounds {
    font-size: 16px;
  }
  .gesture {
    gap: 6px;
  }
}
@media (min-aspect-ratio: 6/5) and (min-width: 630px) {
  .clockbody {
    display: grid;
    grid-template-columns: 46% 51%;
    gap: 3%;
    max-width: 1150px;
  }
  .timearea {
    align-self: center;
  }
  .digits {
    font-size: min(14vw, 32dvh, 176px);
  }
  .workarea {
    align-self: center;
  }
  .single .stage {
    height: clamp(90px, 31dvh, 300px);
  }
  .clocktitle {
    margin-top: 6dvh;
  }
  .stage {
    height: clamp(44px, 13dvh, 110px);
  }
  .gesture {
    font-size: clamp(15px, 3dvh, 23px);
  }
}
.compact,
.undo {
  width: 58px;
  flex: none;
}
.dense .lineup {
  gap: 7px;
  margin: 6px 0;
}
.dense .stage {
  height: clamp(48px, 7.5dvh, 82px);
}
.dense .gesture {
  font-size: clamp(16px, 2.25dvh, 22px);
}
.dense .clockactions .primary:not(.compact) {
  font-size: 17px;
}
@media (min-aspect-ratio: 6/5) and (max-height: 490px) {
  .clockbody {
    padding-block: 6px calc(7px + env(safe-area-inset-bottom));
  }
  .dense .stage {
    height: clamp(44px, 12dvh, 54px);
  }
  .dense .gesture {
    font-size: 15px;
  }
  .dense .lineup {
    gap: 4px;
    margin: 0;
  }
  .dense .workarea {
    gap: 5px;
  }
  .dense .clockactions small {
    display: none;
  }
}
@media (max-height: 760px) {
  .compact,
  .undo {
    width: 50px;
  }
  .clockactions .pair {
    gap: 7px;
  }
}
.phases {
  display: flex;
  gap: 4px;
  margin: 6px 0 12px;
}
.phases div {
  background: #383a3c;
  height: 3px;
}
.phases i {
  display: block;
  height: 100%;
  background: #fff;
}
.gesture strong {
  font-weight: 580;
  letter-spacing: -0.02em;
}
.gesture span {
  letter-spacing: -0.01em;
}
.stage.live {
  background: radial-gradient(closest-side, #144057, transparent);
}
.stage.live :deep(.atlas) {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.stage.live :deep(.figure.floor .ctrl) {
  display: none;
}
.clockactions .primary:not(.light) {
  color: #161716;
  background: var(--hot);
}
.rest .clockactions .primary:not(.light) {
  background: var(--accent);
}
.clockbody .clocktitle {
  font-weight: 540;
  letter-spacing: 0.085em;
}
.clockactions small {
  color: #c3c4c6;
  text-transform: none;
  font-weight: 450;
  letter-spacing: 0.01em;
}
@media (max-height: 720px) {
  .phases {
    margin: 0 0 7px;
  }
  .clocktitle {
    font-size: 15px;
  }
}
@media (max-height: 480px) {
  .phases {
    display: none;
  }
}
</style>
