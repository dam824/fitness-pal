<script setup lang="ts">
import { ref, computed } from 'vue'
import { ArrowUpRight, ChevronRight, ChevronLeft, Plus, Check } from 'lucide-vue-next'
import { db, edit, cycle, day, go, today } from './store'
import { historyRows, records, levels, short, fmt } from './data'
import { weekReview, recordProgress, objectives, sumKnown, minutes, number } from './coach'
const tab = ref(0)
const tabs = ['Scores', 'Régularité', 'Poids', 'Activité', 'Mobilité']
const w = ref(Math.floor(day.value / 7))
const span = computed(() => cycle.value.weeks ?? 8)
const summary = computed(() => weekReview(cycle.value, w.value, db.value))
const goal = computed(() => summary.value.formula)
const all = computed(() => historyRows(db.value))
const best = computed(() =>
  records(db.value).map((r) => ({ ...r, progress: recordProgress(r, all.value) })),
)
const points = computed(() => {
  const logs = Object.values(cycle.value.logs)
  if (tab.value === 2)
    return logs
      .filter((l) => l.weight != null)
      .map((l) => ({ x: short(cycle.value.start, l.day), y: l.weight!, d: l.day }))
  return Array.from({ length: span.value }, (_, w) => {
    const entries = logs.filter((l) => Math.floor(l.day / 7) === w)
    const values = entries.flatMap((l) =>
      tab.value === 1
        ? l.done
          ? [1]
          : l.done === false
            ? [0]
            : []
        : tab.value === 3
          ? [l.walk, l.mins]
          : ['M', 'N'].includes(l.kind)
            ? [l.mins]
            : [],
    )
    return { x: 'S' + (w + 1), y: sumKnown(values), d: w * 7 }
  })
})
const high = computed(() => Math.max(...points.value.map((v) => v.y ?? 0), 1))
const low = computed(() => (tab.value === 2 ? Math.min(...points.value.map((v) => v.y!)) - 1 : 0))
const focus = ref<number>()
function switchTab(i: number) {
  tab.value = i
  focus.value = undefined
}
function shiftWeek(delta: number) {
  w.value += delta
  focus.value = undefined
}
function drill(d: number) {
  if (tab.value === 2) {
    edit(d)
    return
  }
  w.value = d / 7
  focus.value = focus.value === d ? undefined : d
}
const filtered = computed(() =>
  all.value.filter(
    ({ log: l, index }) =>
      (focus.value === undefined ||
        (index === db.value.cycles.length - 1 && Math.floor(l.day / 7) === focus.value / 7)) &&
      (tab.value === 0 ||
        (tab.value === 1 && l.done != null) ||
        (tab.value === 2 && l.weight != null) ||
        (tab.value === 3 && (l.mins != null || l.walk != null)) ||
        (tab.value === 4 && ('MN'.includes(l.kind) || l.ease))),
  ),
)
const daily = computed(() =>
  summary.value.days.map((item) => ({
    ...item,
    time: sumKnown([item.log?.mins, item.log?.walk]),
  })),
)
const peak = computed(() => Math.max(...daily.value.map((x) => x.time ?? 0), 1))
const progress = computed(() => Math.min(1, (goal.value.actual ?? 0) / goal.value.target))
const measured = computed(() => points.value.filter((p) => p.y != null))
const weightPath = computed(() =>
  measured.value
    .map((v, i, rows) =>
      [
        ((i + 0.5) * 100) / rows.length,
        100 - (100 * (v.y! - low.value)) / (high.value - low.value),
      ].join(','),
    )
    .join(' '),
)
</script>
<template>
  <div class="heading">
    <h1>Suivi</h1>
    <button class="link add" @click="edit()">
      <Plus :size="18" />Bilan du {{ short(cycle.start, day) }}
    </button>
  </div>
  <section class="week" aria-label="Progression hebdomadaire">
    <div class="range">
      <h2>
        Semaine {{ w + 1 }} <span>/ {{ span }}</span>
      </h2>
      <div class="arrows">
        <button aria-label="Semaine précédente" class="ic" :disabled="w === 0" @click="shiftWeek(-1)">
          <ChevronLeft />
        </button>
        <span>{{ summary.range }}</span>
        <button
          aria-label="Semaine suivante"
          class="ic"
          :disabled="w === span - 1"
          @click="shiftWeek(1)"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
    <div class="insights">
      <div class="activity">
        <div class="totals">
          <div>
            <strong>{{ summary.completed }}</strong>
            <span
              >séance{{ summary.completed > 1 ? 's' : ''
              }}<template v-if="summary.sessionTime == null">
                enregistrée{{ summary.completed > 1 ? 's' : '' }}</template
              ></span
            >
          </div>
          <div v-if="summary.sessionTime != null">
            <strong>{{ number(summary.sessionTime) }}</strong>
            <span>min actives</span>
          </div>
        </div>
        <div class="days" :class="{ unmeasured: summary.sessionTime == null }">
          <button
            v-for="x in daily"
            :key="x.d"
            :class="{ current: x.d === today, done: x.done, noted: x.log }"
            :title="x.label"
            @click="x.log ? edit(x.d) : go(0, x.d)"
          >
            <template v-if="summary.sessionTime == null">
              <span class="weekday">{{ x.weekday }}</span>
              <span class="date" :class="{ entered: x.log }">{{ x.num }}</span>
            </template>
            <template v-else>
              <span class="column">
                <span class="dayValue">{{ x.time == null ? '' : number(x.time) }}</span>
                <span
                  v-if="x.time != null"
                  class="solid"
                  :style="{ height: (100 * x.time) / peak + '%' }"
                >
                  <i v-if="x.log?.walk" :style="{ height: (100 * x.log.walk) / x.time + '%' }"></i>
                </span>
                <Check v-else-if="x.done" :size="16" />
                <span v-else-if="x.log" class="dot" />
                <span v-else class="dash">—</span>
              </span>
              <span class="weekday"
                >{{ x.weekday }} <span>{{ x.num }}</span></span
              >
            </template>
            <span class="sr">{{ x.label }}</span>
          </button>
        </div>
        <div v-if="summary.sessionTime != null" class="key">
          <span>Séances</span>
          <span>Marche et vélo</span>
        </div>
      </div>
      <div class="goal" aria-live="polite">
        <div class="dial">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <line
              v-for="i in 60"
              :key="i"
              x1="60"
              y1="1"
              x2="60"
              :y2="i % 5 === 1 ? 14 : 11"
              :transform="'rotate(' + (i - 1) * 6 + ' 60 60)'"
              stroke-width="2.1"
              :stroke="i <= Math.round(60 * progress) ? 'var(--chart)' : '#ced8db'"
            />
          </svg>
          <span :class="{ large: number(goal.actual ?? 0).length > 4 }"
            >{{ goal.actual == null ? '—' : number(goal.actual)
            }}<small> / {{ goal.target }}</small></span
          >
        </div>
        <div class="purpose">
          <div class="kicker">
            {{ objectives[summary.goal] }}<template v-if="summary.reached"> · Atteint</template>
          </div>
          <h3>{{ goal.name }}{{ goal.unit === 'min' ? ' · min' : '' }}</h3>
          <p>{{ goal.reason }}</p>
        </div>
      </div>
    </div>
  </section>
  <div class="tabs">
    <button v-for="(n, i) in tabs" @click="switchTab(i)" :aria-pressed="tab === i">{{ n }}</button>
  </div>
  <div class="details" v-if="filtered.length || tab !== 0">
    <section v-if="!tab">
      <h2>Records</h2>
      <p class="muted">Les scores se comparent à niveau, protocole, variante et charge identiques.</p>
      <p class="muted" v-if="!best.length">
        Termine une séance et note sa charge et son score pour avoir un premier repère.
      </p>
      <button class="record" v-for="r in best" :key="r.protocol" @click="edit(r.log.day, r.index)">
        <div class="recordhead">
          <span class="eyebrow">{{ r.plan.title }} · {{ r.plan.format }}</span>
          <span>{{ short(r.start, r.log.day) }} <ArrowUpRight :size="17" /></span>
        </div>
        <div class="result">
          <strong>{{ r.label }}</strong><b v-if="r.total != null">{{ r.total }} reps</b>
        </div>
        <small
          >{{ r.log.legacy ? 'V2 · ' : '' }}{{ levels[r.log.level] }} · {{ r.log.load }} kg
          {{ r.log.variant }} ·
          {{
            r.plan.protocol.endsWith('léger')
              ? 'Décharge'
              : [2, 4, 5, 6].includes(Math.floor(r.log.day / 7))
                ? 'Force +'
                : 'Référence'
          }}</small
        >
        <span class="progress" v-if="r.progress">{{ r.progress }}</span>
      </button>
    </section>
    <section v-else>
      <h2>
        {{ ['', 'Séances réalisées', 'Poids corporel · kg', 'Minutes actives', 'Mobilité · min'][tab] }}
      </h2>
      <p class="muted">
        Cycle en cours ·
        {{
          tab === 2
            ? 'Pesées successives, objectif de ' + db.goal + ' kg, sans échéance.'
            : tab === 3
              ? 'Séances, marche et vélo.'
              : 'Semaines documentées uniquement.'
        }}
      </p>
      <template v-if="points.some((v) => v.y != null)">
        <div class="chart" :class="{ weight: tab === 2 }">
          <div class="plot" :style="{ minWidth: (tab === 2 ? 68 * points.length : 44 * span) + 'px' }">
            <svg v-if="tab === 2" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <polyline
                :points="weightPath"
                vector-effect="non-scaling-stroke"
                stroke-width="1.6"
                fill="none"
                stroke="var(--ink)"
              />
            </svg>
            <button
              v-for="v in points"
              :key="v.d"
              :disabled="v.y == null"
              :aria-pressed="tab !== 2 ? focus === v.d : undefined"
              @click="drill(v.d)"
            >
              <strong>{{ v.y == null ? '—' : number(v.y) }}</strong>
              <span
                :style="{ height: v.y == null ? '0' : ((v.y - low) / (high - low)) * 100 + '%' }"
              ></span>
              <small>{{ v.x }}</small>
            </button>
          </div>
        </div>
        <p class="hint">
          {{
            tab === 2
              ? 'Touche une mesure pour retrouver le bilan.'
              : 'Touche une semaine pour filtrer le journal.'
          }}
        </p>
      </template>
      <p class="muted" v-else-if="filtered.length">Aucune mesure pour le cycle en cours.</p>
    </section>
    <div v-if="filtered.length">
      <div class="between">
        <h2 class="journal">Journal{{ focus == null ? '' : ' · S' + (focus / 7 + 1) }}</h2>
        <button class="link" v-if="focus != null" @click="focus = undefined">Tout voir</button>
      </div>
      <button
        class="item"
        v-for="{ log: l, index, start, plan: p, label, total } in filtered"
        :key="index + '-' + l.day"
        @click="edit(l.day, index)"
      >
        <div>
          <span class="eyebrow"
            >{{ fmt(start, l.day, { day: 'numeric', month: 'short', year: 'numeric' }) }} ·
            {{ l.legacy ? 'V2' : 'Cycle ' + (index + 1) }}</span
          >
          <h3>{{ p.title }} {{ l.done ? '' : '· Note' }}</h3>
          <small>{{
            [
              l.mins != null ? minutes(l.mins) : '',
              l.walk != null
                ? (l.cardio === 'bike' ? 'Vélo ' : l.cardio === 'walk' ? 'Marche ' : 'Sortie ') +
                  minutes(l.walk)
                : '',
              tab !== 2 && l.weight ? number(l.weight) + ' kg' : '',
              l.ease ? 'Aisance ' + l.ease + '/5' : '',
              l.rpe != null ? 'Effort ' + l.rpe + '/10' : '',
            ]
              .filter(Boolean)
              .join(' · ')
          }}</small>
        </div>
        <div class="value">
          <b v-if="tab === 2 && l.weight">{{ number(l.weight) }} kg</b>
          <b v-else-if="tab === 3">{{ minutes((l.mins ?? 0) + (l.walk ?? 0)) }}</b>
          <b v-else-if="tab === 1">{{ l.done ? 'Réalisée' : 'Non réalisée' }}</b>
          <template v-else
            ><b>{{ label }}</b
            ><small v-if="total != null">{{ total }} reps</small></template
          >
        </div>
        <ChevronRight :size="18" />
      </button>
    </div>
  </div>
  <div v-if="!filtered.length" class="blank">
    <h3>{{ all.length ? 'Pas encore de mesure' : 'Ton journal est vide' }}</h3>
    <p>
      {{
        all.length
          ? 'Renseigne cette donnée dans un bilan.'
          : 'Après ta première séance, tu pourras comparer ton score et ta récupération.'
      }}
    </p>
    <button class="primary" @click="edit()">Ajouter un bilan</button>
  </div>
</template>
<style scoped>
.week,
.details {
  font-variant-numeric: tabular-nums;
}
.add {
  font-weight: 600;
  color: var(--ink);
  font-size: 15px;
}
.add svg {
  color: var(--action);
}
.week {
  border-top: 1px solid var(--ink);
  padding-top: 14px;
}
.range,
.arrows,
.goal,
.key,
.totals,
.totals > div,
.recordhead,
.recordhead span,
.result {
  display: flex;
  align-items: center;
}
.range,
.recordhead,
.result {
  justify-content: space-between;
}
.range h2 {
  font-size: clamp(20px, 2.1vw, 27px);
  font-weight: 600;
  letter-spacing: -0.03em;
}
.range h2 span {
  font-weight: 450;
  color: var(--gray);
}
.arrows {
  margin-right: -11px;
  font-size: 15px;
  letter-spacing: -0.015em;
}
.arrows span {
  white-space: nowrap;
}
.arrows .ic svg {
  stroke-width: 1.75;
}
.totals {
  gap: clamp(26px, 4vw, 70px);
  margin: 16px 0 34px;
  flex-wrap: wrap;
}
.totals > div {
  gap: 10px;
  align-items: baseline;
}
.totals strong {
  font-weight: 510;
  line-height: 1;
  letter-spacing: -0.065em;
  font-size: clamp(50px, 5.8vw, 82px);
}
.totals span {
  font-size: 16px;
  color: var(--gray);
}
.days,
.plot {
  display: flex;
  position: relative;
}
.days {
  margin-inline: -6px;
}
.sr {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.days button,
.chart button {
  display: flex;
  flex-direction: column;
  justify-content: end;
  align-items: center;
  flex: 1;
  min-width: 0;
}
.days button {
  padding: 18px 0 0;
  gap: 11px;
}
.column {
  height: 76px;
  display: flex;
  flex-direction: column;
  justify-content: end;
  align-items: center;
  width: 100%;
  border-bottom: 1px solid var(--line);
}
.unmeasured button {
  gap: 4px;
  padding: 0 0 7px;
}
.date {
  position: relative;
  font-size: 21px;
  font-weight: 550;
  letter-spacing: -0.04em;
}
.date.entered::after {
  content: '';
  position: absolute;
  bottom: -5px;
  left: calc(50% - 2px);
  width: 4px;
  height: 4px;
  background: currentColor;
  border-radius: 50%;
}
.current .date {
  color: var(--action);
}
.days.unmeasured:before {
  display: none;
}
.days:before {
  content: '';
  position: absolute;
  inset: auto 0 65px;
  pointer-events: none;
  border-top: 1px dashed var(--line);
  z-index: -1;
}
.dayValue,
.chart strong,
.chart small,
.weekday,
.kicker {
  font: 500 12px/1.3 var(--mono);
}
.dayValue {
  margin-bottom: 5px;
}
.solid {
  background: var(--ink);
  display: block;
  flex-shrink: 0;
  width: 58%;
  max-width: 48px;
}
.solid i {
  display: block;
  background: var(--chart);
}
.column svg {
  margin-bottom: 5px;
}
.dash {
  color: var(--gray);
  margin-bottom: 4px;
  font-weight: 450;
}
.dot {
  border-radius: 100%;
  background: var(--ink);
  width: 5px;
  height: 5px;
  margin-bottom: 8px;
}
.weekday {
  color: var(--gray);
  text-transform: uppercase;
  white-space: nowrap;
}
.current .weekday {
  color: var(--action);
  font-weight: 700;
}
.key {
  gap: 20px;
  font-size: 13px;
  font-weight: 460;
  color: var(--gray);
  margin-top: 19px;
}
.key span::before {
  content: '';
  display: inline-block;
  width: 9px;
  height: 9px;
  background: var(--ink);
  margin-right: 7px;
}
.key span + span::before {
  background: var(--chart);
}
.goal {
  gap: clamp(18px, 2.3vw, 34px);
}
.dial {
  position: relative;
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: clamp(140px, 14vw, 200px);
}
.dial svg {
  width: 100%;
  grid-area: 1/1;
}
.dial span {
  grid-area: 1/1;
  font-weight: 550;
  font-size: clamp(28px, 2.6vw, 36px);
  letter-spacing: -0.06em;
  white-space: nowrap;
}
.dial span.large {
  display: grid;
  text-align: center;
  font-size: clamp(14px, 1.8vw, 22px);
}
.dial small {
  font-size: 0.66em;
  font-weight: 480;
  color: var(--gray);
  letter-spacing: -0.02em;
}
.kicker {
  color: var(--action);
  text-transform: uppercase;
  letter-spacing: 0.075em;
}
.goal h3 {
  font-size: clamp(21px, 2.1vw, 28px);
  margin-top: 9px;
  line-height: 1.1;
  letter-spacing: -0.035em;
  font-weight: 590;
}
.goal p {
  font-size: 15px;
  margin: 9px 0 0;
  color: var(--gray);
  line-height: 1.4;
}
.tabs {
  justify-content: flex-start;
  gap: clamp(20px, 3vw, 50px);
  margin: 42px 0 30px;
  border-color: var(--line);
}
.tabs button {
  min-width: 44px;
  font-size: 16px;
  font-weight: 520;
  letter-spacing: -0.01em;
  border-bottom-width: 2px;
}
.tabs button[aria-pressed='true'] {
  color: var(--ink);
  border-color: var(--chart);
  font-weight: 650;
}
.blank {
  padding: 12px 0;
  max-width: 410px;
}
.blank h3 {
  font-size: clamp(22px, 2.3vw, 32px);
  font-weight: 580;
  letter-spacing: -0.04em;
}
.blank p {
  margin: 10px 0 20px;
  color: var(--gray);
}
.blank .primary {
  width: auto;
  min-width: 170px;
}
.details {
  display: grid;
  gap: 38px;
}
.details h2 {
  font-size: clamp(24px, 2.25vw, 32px);
}
.details .muted {
  margin: 9px 0 12px;
  max-width: 52ch;
  font-size: 15px;
  line-height: 1.42;
}
.details > section,
.details > div {
  min-width: 0;
}
.item,
.record {
  width: 100%;
  text-align: left;
  padding: 22px 0;
  border-bottom: 1px solid var(--line);
}
.item {
  display: flex;
  align-items: center;
  gap: 12px;
}
.item > div:first-child {
  flex: 1;
}
.item h3 {
  font-size: 19px;
  margin: 5px 0;
  font-weight: 600;
  letter-spacing: -0.025em;
}
.item small,
.record small,
.recordhead span:last-child {
  font-size: 14px;
  display: block;
  font-weight: 450;
  color: var(--gray);
}
.value {
  font-weight: 540;
  max-width: 39%;
  text-align: right;
  font-size: 15px;
}
.value b,
.result b {
  font-weight: 600;
}
.details .eyebrow {
  color: var(--gray);
  font: 500 11px/1.4 var(--mono);
  letter-spacing: 0.04em;
}
.record {
  display: block;
}
.recordhead span:last-child {
  display: flex;
  gap: 4px;
}
.record small {
  overflow-wrap: anywhere;
}
.result {
  font-size: 15px;
  gap: 6px;
  margin: 8px 0 5px;
}
.result strong {
  font-size: clamp(22px, 2vw, 29px);
  font-weight: 570;
  letter-spacing: -0.045em;
}
.result b {
  white-space: nowrap;
}
.progress {
  display: block;
  color: var(--action);
  margin-top: 8px;
  font-size: 14px;
  font-weight: 540;
}
.chart {
  overflow-x: auto;
  margin: 14px -6px 0;
  padding: 33px 0 38px;
}
.plot {
  height: 136px;
  border-bottom: 1px solid var(--line);
}
.plot:before {
  position: absolute;
  content: '';
  inset: 0 0 50%;
  border-top: 1px dashed var(--line);
  border-bottom: 1px dashed var(--line);
  pointer-events: none;
}
.plot svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.chart button {
  position: relative;
  height: 100%;
}
.chart button[aria-pressed='true'] span {
  background: var(--chart);
}
.chart button:disabled {
  opacity: 1;
  color: var(--gray);
}
.chart small {
  position: absolute;
  top: calc(100% + 11px);
  text-transform: uppercase;
  color: var(--gray);
  white-space: nowrap;
}
.chart strong {
  margin-bottom: 7px;
  font-size: 12px;
  background: var(--paper);
  padding: 1px 3px;
}
.chart button span {
  display: block;
  background: var(--ink);
  width: 60%;
  max-width: 46px;
  flex-shrink: 0;
}
.weight button span {
  width: 1px;
  position: relative;
  background: transparent;
}
.weight button span:after {
  content: '';
  position: absolute;
  top: -5px;
  left: -5px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--chart);
  box-shadow: 0 0 0 2px var(--paper);
}
.weight strong {
  margin-bottom: 11px;
}
.hint {
  font-size: 14px;
  color: var(--gray);
  margin: 7px 0;
}
@media (hover: hover) {
  .item:hover h3,
  .record:hover strong,
  .days button:hover .weekday,
  .chart button:hover small {
    color: var(--action);
  }
  .days button:hover .column {
    border-color: var(--ink);
  }
}
@media (min-width: 940px) {
  .insights,
  .details {
    display: grid;
    grid-template-columns: 1.05fr 1fr;
    gap: clamp(48px, 6vw, 95px);
  }
  .insights {
    align-items: center;
  }
  .goal {
    padding-left: clamp(24px, 3vw, 46px);
    border-left: 1px solid var(--line);
    min-height: 180px;
  }
  .tabs {
    margin-top: 52px;
  }
}
@media (max-width: 939px) {
  .week {
    padding-top: 5px;
  }
  .goal {
    border-top: 1px solid var(--line);
    margin-top: 20px;
    padding-top: 20px;
  }
  .dial {
    width: 112px;
  }
  .dial span {
    font-size: 22px;
  }
  .tabs {
    margin: 20px 0;
    justify-content: space-between;
    gap: 10px;
  }
  .tabs button {
    font-size: 15px;
  }
  .totals {
    margin: 11px 0 15px;
  }
}
@media (max-width: 520px) {
  .range h2 {
    font-size: 18px;
  }
  .arrows {
    font-size: 13px;
  }
  .totals {
    gap: 24px;
  }
  .totals span {
    font-size: 14px;
  }
  .column {
    height: 56px;
  }
  .days:before {
    bottom: 54px;
  }
  .weekday {
    font-size: 11px;
  }
  .key {
    margin-top: 12px;
    font-size: 12px;
  }
  .dial {
    width: 90px;
  }
  .dial span {
    font-size: 18px;
  }
  .goal {
    gap: 16px;
    margin-top: 16px;
    padding-top: 16px;
  }
  .goal h3 {
    font-size: 19px;
    margin-top: 5px;
  }
  .kicker {
    font-size: 11px;
  }
  .goal p {
    font-size: 13px;
    margin-top: 5px;
  }
  .tabs {
    margin-top: 13px;
  }
  .tabs button {
    font-size: 14px;
  }
}
@media (max-width: 374px) {
  .tabs button {
    font-size: 13px;
  }
  .arrows {
    font-size: 12px;
  }
  .range h2 span {
    display: none;
  }
  .totals {
    gap: 14px;
  }
  .totals > div {
    gap: 6px;
  }
  .totals strong {
    font-size: 40px;
  }
}
</style>
