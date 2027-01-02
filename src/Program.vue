<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronLeft, ChevronRight, Check, Ellipsis, ArrowLeftRight } from './icons'
import { day, cycle, go, week, sheet, today, edit, toast } from './store'
import { fmt, short, weeks } from './data'
import { checkSchedule, plan, suggestedLevel } from './sport'
import Sheet from './Sheet.vue'
defineProps<{ modal?: boolean }>()
const days = computed(() => Array.from({ length: 7 }, (_, i) => week.value * 7 + i))
function get(d: number) {
  return plan(d, suggestedLevel(cycle.value.assessment), cycle.value.kinds[d], cycle.value.assessment)
}
const s = computed(() => get(day.value)),
  c = cycle
function actions(d: number) {
  day.value = d
  sheet.value = 'move'
}
const failure = ref('')
function change(d?: number) {
  const a = day.value,
    k = c.value.kinds.slice(),
    box = { ...c.value.box }
  if (d === undefined) {
    if (k[a] === 'X') {
      k[a] = box[a]
      delete box[a]
    } else {
      box[a] = k[a]
      k[a] = 'X'
    }
  } else {
    ;[k[a], k[d]] = [k[d], k[a]]
    if (box[a]) box[d] = box[a]
    delete box[a]
  }
  failure.value = checkSchedule(k)
  if (failure.value) return
  c.value.kinds = k
  c.value.box = box
  day.value = d ?? a
  sheet.value = ''
  toast('Programme mis à jour')
}
const moving = ref(false)
const span = computed(() => cycle.value.weeks ?? 8)
const effort = computed(() =>
  weeks.slice(0, span.value).map((_, w) =>
    Array.from({ length: 7 }, (_, j) => {
      const session = get(w * 7 + j)
      return session.kind === 'X' ? null : session.effort
    }),
  ),
)
const rows = computed(() =>
  days.value.map((d) => {
    const p = get(d)
    const log = c.value.logs[d]
    return {
      d,
      title: p.title,
      category: p.format,
      done: log?.done,
      optional: p.optional || (c.value.box[d] === 'C' && [0, 3].includes(week.value)),
      duration: log?.mins ?? (p.steps.length ? (p.wod.length ? 24 : 12) : null),
      image: '/covers/' + (p.kind === 'W' ? 'R' : p.kind) + '.webp',
      weekday: fmt(c.value.start, d, { weekday: 'short' }).replace('.', ''),
      date: fmt(c.value.start, d, { day: '2-digit' }),
    }
  }),
)
const current = computed(() => today.value >= 0 && today.value < span.value * 7)
const touches = { x: 0, y: 0, tracing: false }
function beginSwipe(event: TouchEvent) {
  touches.tracing = event.touches.length === 1
  touches.x = event.touches[0].clientX
  touches.y = event.touches[0].clientY
}
function endSwipe(event: TouchEvent) {
  if (!touches.tracing || event.touches.length) return
  const dx = event.changedTouches[0].clientX - touches.x
  const dy = event.changedTouches[0].clientY - touches.y
  if (Math.abs(dx) >= 55 && Math.abs(dx) > 2 * Math.abs(dy)) {
    const next = day.value + (dx > 0 ? -7 : 7)
    if (next >= 0 && next < span.value * 7) day.value = next
  }
  touches.tracing = false
}
</script>
<template>
  <div v-if="!modal" class="planner">
    <div class="overview">
      <div class="heading">
        <h1>Programme</h1>
        <button v-if="current && day !== today" class="link" @click="day = today">Recentrer</button>
      </div>
      <div class="effort glass-panel">
        <div class="legend">
          <span>Effort prévu</span><span>{{ span }} semaine{{ span > 1 ? 's' : '' }}</span>
        </div>
        <div
          class="cycle"
          :style="{ gridTemplateColumns: 'repeat(' + span + ',1fr)' }"
          role="group"
          aria-label="Choisir une semaine"
        >
          <button
            v-for="(series, i) of effort"
            :key="i"
            :aria-pressed="week === i"
            :title="weeks[i]"
            @click="day = i * 7 + (day % 7)"
          >
            <span class="bars" aria-hidden="true">
              <i
                v-for="(v, j) in series"
                :key="j"
                :class="{ unknown: v == null }"
                :style="{ height: v == null ? '22px' : Math.max(2, 4.5 * v) + 'px' }"
              />
            </span>
            <span>S{{ i + 1 }}</span>
            <span class="hidden">, {{ weeks[i] }}</span>
          </button>
        </div>
      </div>
      <div class="weekly">
        <div aria-live="polite">
          <h2>S{{ week + 1 }} · {{ weeks[week] }}</h2>
          <span>{{ short(c.start, days[0]) }} – {{ short(c.start, days[6]) }}</span>
        </div>
        <div class="flex">
          <button class="ic" aria-label="Semaine précédente" :disabled="!week" @click="day -= 7">
            <ChevronLeft />
          </button>
          <button
            class="ic"
            aria-label="Semaine suivante"
            :disabled="week === span - 1"
            @click="day += 7"
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <p class="focus">{{ plan(week * 7, suggestedLevel(c.assessment), 'A', c.assessment).focus }}</p>
    </div>
    <div
      class="agenda"
      @touchstart.passive="beginSwipe"
      @touchend.passive="endSwipe"
      @touchcancel="touches.tracing = false"
    >
      <div
        v-for="row in rows"
        :key="row.d"
        class="programrow"
        :class="{ today: today === row.d, selected: day === row.d }"
      >
        <button
          class="schedule"
          :aria-current="row.d === today ? 'date' : undefined"
          @click="go(0, row.d)"
        >
          <span class="date"
            >{{ row.weekday }}<b>{{ row.date }}</b></span
          >
          <img :src="row.image" alt="" />
          <span class="description">
            <span class="title">{{ row.title }}</span>
            <span class="format"
              >{{ row.category
              }}<template v-if="row.duration != null"> · {{ row.duration }} min</template
              ><template v-if="row.optional"> · Libre</template></span
            >
          </span>
          <span v-if="row.done" class="done"
            ><Check :size="18" /><span class="hidden">Réalisée</span></span
          >
          <ChevronRight v-else :size="17" class="forward" />
        </button>
        <button
          class="ic"
          :aria-label="'Options du ' + short(c.start, row.d)"
          @click="
            () => {
              moving = false
              failure = ''
              actions(row.d)
            }
          "
        >
          <Ellipsis />
        </button>
      </div>
    </div>
  </div>
  <Sheet v-if="sheet === 'move'" :title="s.title" @close="sheet = ''">
    <p class="eyebrow">{{ fmt(c.start, day) }}</p>
    <button class="primary" @click="go(0, day)">Voir la journée</button>
    <button class="secondary" @click="edit()">
      {{ c.logs[day] ? 'Modifier le bilan' : 'Saisir un bilan' }}
    </button>
    <p v-if="c.logs[day]" class="muted">
      Cette journée contient des données. Elle reste à sa date pour préserver ton journal.
    </p>
    <template v-else>
      <button class="secondary" v-if="'ABCX'.includes(s.kind)" @click="change()">
        {{ s.kind === 'X' ? 'Rétablir la séance maison' : 'Remplacer par la box' }}
      </button>
      <button class="link" @click="moving = !moving">
        <ArrowLeftRight :size="18" /> Déplacer la séance
      </button>
      <p v-if="failure" role="alert" class="error">{{ failure }}</p>
      <div v-if="moving">
        <p>
          Échange avec un jour de la semaine sans bilan. Garde un jour facile entre deux efforts
          intenses.
        </p>
        <button
          class="plainrow"
          v-for="d in days.filter((i) => i !== day && !c.logs[i] && get(i).kind !== 'X')"
          @click="change(d)"
        >
          <span>{{ short(c.start, d) }}</span>{{ get(d).title }}<ChevronRight />
        </button>
      </div>
    </template>
  </Sheet>
</template>
<style scoped>
.planner {
  font-variant-numeric: tabular-nums;
}
.hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.legend,
.weekly,
.programrow,
.schedule,
.planner .heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.legend,
.cycle,
.date {
  font: 500 12px/1.3 var(--mono);
  letter-spacing: 0.065em;
  text-transform: uppercase;
  color: var(--gray);
}
.effort {
  padding: 14px 12px 9px;
}
.legend {
  margin-bottom: 10px;
}
.cycle {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  margin: 0 -8px;
}
.cycle button {
  display: grid;
  gap: 12px;
  padding: 4px 5px 9px;
  justify-items: center;
  font: inherit;
  min-width: 0;
  border-radius: 12px;
}
.bars {
  display: flex;
  width: 100%;
  align-items: end;
  gap: 3px;
  height: 40px;
}
.bars i {
  flex: 1;
  background: #829098;
  border-radius: 3px;
}
.bars i.unknown {
  background: transparent;
  border: 1px solid currentColor;
}
.cycle [aria-pressed='true'] {
  color: var(--action);
  background: #ffffffa6;
  box-shadow: var(--ice-rim);
  font-weight: 700;
}
.cycle [aria-pressed='true'] i:not(.unknown) {
  background: var(--chart);
}
.weekly {
  margin: 28px 0 0;
}
.weekly h2 {
  font-size: clamp(23px, 2.1vw, 31px);
  font-weight: 620;
  letter-spacing: -0.04em;
  margin-bottom: 4px;
}
.weekly span {
  font-size: 15px;
  color: var(--gray);
}
.weekly .flex {
  gap: 0;
  margin-right: -9px;
}
.weekly .ic svg {
  width: 23px;
}
.focus {
  max-width: 36ch;
  font-size: 17px;
  color: var(--gray);
  line-height: 1.5;
  margin-top: 28px;
}
.agenda {
  touch-action: pan-y pinch-zoom;
}
.programrow {
  border-bottom: 1px solid var(--line);
  gap: 8px;
}
.programrow:last-child {
  border: none;
}
.programrow .ic {
  margin-right: -9px;
  color: var(--gray);
}
.schedule {
  flex: 1;
  text-align: left;
  gap: clamp(14px, 2vw, 36px);
  padding: 15px 0;
  min-width: 0;
}
.date {
  display: grid;
  gap: 3px;
  text-align: center;
  width: 34px;
  position: relative;
}
.date b {
  font:
    550 26px/1.05 'Inter Tight Variable',
    sans-serif;
  letter-spacing: -0.045em;
  color: var(--ink);
}
.selected .date,
.selected .date b {
  color: var(--action);
}
.today .date::after {
  content: '';
  width: 5px;
  height: 5px;
  background: var(--chart);
  position: absolute;
  bottom: -9px;
  left: calc(50% - 2.5px);
  border-radius: 100%;
}
.schedule img {
  width: clamp(86px, 9vw, 140px);
  aspect-ratio: 1.65;
  object-fit: cover;
  border-radius: 13px;
}
.description {
  flex: 1;
  display: grid;
  gap: 5px;
}
.title {
  font-weight: 620;
  letter-spacing: -0.032em;
  font-size: clamp(19px, 1.8vw, 25px);
  line-height: 1.1;
}
.format {
  font-weight: 450;
  color: var(--gray);
  font-size: 14px;
}
.done {
  background: var(--ink);
  color: var(--paper);
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 100%;
}
.forward {
  color: var(--gray);
}
@media (hover: hover) {
  .schedule:hover .title,
  .cycle button:hover,
  .programrow .ic:hover {
    color: var(--action);
  }
  .cycle button:not([aria-pressed='true']):hover i {
    background: var(--ink);
  }
}
@media (min-width: 940px) {
  .planner {
    display: grid;
    grid-template-columns: minmax(354px, 36%) 1fr;
    gap: clamp(36px, 7vw, 114px);
    align-items: start;
    padding-top: clamp(34px, 4.4vw, 70px);
  }
  .overview {
    position: sticky;
    top: 36px;
  }
  .planner .heading {
    margin: 0 0 60px;
    flex-wrap: wrap;
    gap: 12px;
    min-height: 72px;
    position: relative;
  }
  .planner .link {
    position: absolute;
    top: 100%;
  }
  .agenda {
    margin-top: -10px;
  }
  .weekly {
    margin-top: 42px;
  }
}
@media (max-width: 939px) {
  .weekly {
    margin: 18px 0 15px;
  }
  .agenda {
    border-top: 1px solid var(--line);
  }
  .focus {
    display: none;
  }
}
@media (max-width: 600px) {
  .cycle button {
    padding: 4px;
  }
  .bars {
    gap: 2px;
  }
  .programrow {
    gap: 0;
  }
  .schedule {
    gap: 12px;
    padding: 12px 0;
  }
  .schedule img {
    width: clamp(58px, 18vw, 82px);
    height: 56px;
  }
  .date {
    width: 30px;
    font-size: 11px;
  }
  .date b {
    font-size: 23px;
  }
  .title {
    font-size: 17px;
  }
  .format {
    font-size: 12px;
  }
  .forward {
    display: none;
  }
  .done {
    width: 20px;
    height: 20px;
  }
  .done svg {
    width: 14px;
  }
  .weekly span {
    font-size: 14px;
  }
}
@media (max-width: 372px) {
  .cycle button {
    padding: 2px;
  }
  .schedule {
    gap: 8px;
  }
  .title {
    font-size: 16px;
  }
}
</style>
