<script setup lang="ts">
import SlideTabs from './SlideTabs.vue'
import { computed, ref } from 'vue'
import {
  Play,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  ArrowUpRight,
  Check,
  Ellipsis,
  Footprints,
  Target,
  TriangleAlert,
} from './icons'
import {
  day,
  cycle,
  session as s,
  level,
  week,
  entry,
  sheet,
  gesture,
  gesturePlay,
  edit,
  go,
  db,
  today,
  now,
} from './store'
import { dateAt, totalDays, levels, fmt, cap, historyRows, short, describe } from './data'
import { moves } from './moves'
import { animated, pose } from './anatomy'
import Anatomy from './Anatomy.vue'
import Walk from './Walk.vue'
import { dailyCue, weekReview } from './coach'
import { foodDay, meals, menu } from './food'
const dinnerDate = computed(() =>
  today.value < 0 || today.value >= totalDays(cycle.value)
    ? now.value
    : dateAt(cycle.value.start, day.value).toISOString().slice(0, 10),
)
const dinner = computed(
  () =>
    meals[menu(cycle.value.food, foodDay(cycle.value.food, cycle.value.start, dinnerDate.value))[2]],
)
const weighted = computed(() => s.value.steps.some((st) => st.items.some((it) => it.kg)))
const blocks = computed(() => {
  const map = new Map<string, typeof s.value.steps>()
  for (const x of s.value.steps) {
    if (!map.has(x.block)) map.set(x.block, [])
    map.get(x.block)!.push(x)
  }
  return [...map.entries()].map(([block, steps], i) => ({
    block,
    i,
    title: block,
    minutes: steps.reduce((n, x) => n + x.seconds, 0) / 60,
    items: [
      ...new Map(
        steps
          .filter((x) => x.mode !== 'rest')
          .flatMap((x) => x.items.map((it) => [it.id, it] as const)),
      ).values(),
    ],
  }))
})
const past = computed(() =>
  historyRows(db.value).find(
    (x) =>
      x.log.done &&
      x.value != null &&
      x.plan.protocol === s.value.protocol &&
      !x.log.legacy &&
      x.log.load === (weighted.value ? 8 : 0) &&
      !x.log.variant &&
      (x.index < db.value.cycles.length - 1 || x.log.day < day.value),
  ),
)
const cue = computed(() => dailyCue(db.value, day.value, s.value, past.value))
const open = ref<string[]>(['Force', 'Mobilité'])
function toggle(b: string) {
  open.value = open.value.includes(b) ? open.value.filter((x) => x !== b) : [...open.value, b]
}
const guided = computed(() => s.value.steps.length > 0),
  strength = computed(() => s.value.wod.length > 0)
const preview = computed(() => {
  if (cycle.value.assessment) {
    const force = s.value.steps.find(
      (st) => st.mode === 'strength' && animated.includes(st.items[0]?.id),
    )
    if (force) return force.items[0].id
  }
  const pref = { A: 'strict', B: 'air', C: 'strict', M: 'hinge', N: 'reach', R: '', X: '', W: '' }[
    s.value.kind
  ]
  const ids = s.value.steps
    .filter((st) => st.mode !== 'rest')
    .flatMap((st) => st.items.map((it) => it.id))
  return ids.includes(pref) ? pref : ids.find((id) => animated.includes(id)) || ids[0] || ''
})
const review = computed(() => weekReview(cycle.value, week.value, db.value))
const flat = ref(false)
function showGesture(id: string) {
  gesturePlay.value = !flat.value && animated.includes(id)
  gesture.value = id
}
</script>
<template>
  <div class="daily">
    <div class="weekline">
      <button class="weeklink" @click="go(1)">
        <span>{{ cap(fmt(cycle.start, day, { month: 'long' })) }}</span>
        <span>Semaine {{ week + 1 }} / {{ cycle.weeks ?? 8 }} <ChevronDown :size="15" /></span>
      </button>
      <div class="strip" role="group" aria-label="Jours de la semaine">
        <button
          v-for="d in review.days"
          :key="d.d"
          :title="d.label"
          :aria-pressed="day === d.d"
          :class="{ today: today === d.d }"
          @click="day = d.d"
        >
          <span aria-hidden="true">{{ d.weekday }}</span><b aria-hidden="true">{{ d.num }}</b
          ><span class="sr">{{ d.label }}</span> <Check v-if="d.done" :size="11" /><i
            v-else-if="d.log?.walk"
          />
        </button>
      </div>
    </div>
    <button v-if="today >= totalDays(cycle)" class="secondary" @click="sheet = 'settings'">
      Cycle terminé · Commencer un autre cycle <ArrowUpRight />
    </button>
    <button v-if="today < 0" class="future" @click="sheet = 'settings'">
      Début le {{ fmt(cycle.start, 0) }} <ChevronRight :size="16" />
    </button>
    <div v-if="cue.caution" class="cue warning" role="status">
      <div><TriangleAlert :size="17" /> {{ cue.title }}</div>
      <p>{{ cue.text }}</p>
    </div>
    <div class="cover glass-stage" :class="['cover-' + s.kind, { quiet: !guided }]">
      <div class="meta">
        <div class="eyebrow">
          <span>{{
            entry?.done ? 'Séance validée' : guided ? (strength ? s.format : 'Mobilité') : s.format
          }}</span>
          <span v-if="guided && !entry?.done">{{
            s.optional ? 'Facultatif' : strength ? db.force : db.mobil
          }}</span>
        </div>
        <h1 :class="{ long: s.title.length > 12 }">{{ s.title }}</h1>
        <div class="measures" v-if="guided">
          <div>
            <b>{{ strength ? 24 : 12 }}</b> min<small>Durée</small>
          </div>
          <div>
            <b>{{ s.effort }}</b> / 10<small>Effort visé</small>
          </div>
        </div>
        <p v-else>{{ s.focus }}</p>
      </div>
      <div class="show" v-if="preview">
        <Anatomy
          v-if="!gesture"
          :key="preview"
          preview
          :id="preview"
          posed
          @open="showGesture(preview)"
          @flat="flat = true"
        />
        <button class="rehearse" @click="showGesture(preview)">
          <ArrowUpRight v-if="flat" :size="16" /><Play v-else :size="13" fill="currentColor" />
          <span>{{ moves[preview].name }}</span>
          <b v-if="!flat">3D</b>
        </button>
      </div>
      <img v-else class="rest" :src="'/covers/' + (s.kind === 'W' ? 'R' : s.kind) + '.webp'" alt="" />
      <div class="launch">
        <button v-if="guided && !entry?.done" class="primary" @click="sheet = 'ready'">
          <span>Lancer la séance</span><Play :size="16" fill="currentColor" />
        </button>
        <button v-else class="primary" @click="edit()">
          {{ entry?.done ? 'Voir mon bilan' : 'Noter ma journée' }}<ArrowRight :size="20" />
        </button>
        <button class="ic" aria-label="Options de la séance" @click="sheet = 'move'">
          <Ellipsis />
        </button>
      </div>
    </div>
  </div>
  <div class="spread">
    <section class="under">
      <div v-if="!cue.caution" class="cue glass-panel" aria-live="polite">
        <div>
          <Target :size="16" />{{ cue.title }}
          <button v-if="!cycle.assessment" class="adjust" @click="sheet = 'setup'">
            Personnaliser <ChevronRight :size="14" />
          </button>
        </div>
        <p>{{ cue.text }}</p>
        <p v-if="past" class="reference">
          Le {{ short(past.start, past.log.day) }} · {{ past.label }}
          {{ weighted ? 'à 8 kg' : 'au poids du corps' }}
        </p>
      </div>
      <div class="extras">
        <button v-if="entry?.done" class="plainrow" @click="edit()">
          <span>Résultat</span
          ><strong>{{
            describe(entry, cycle).label || (entry.mins ? entry.mins + ' min' : 'Voir')
          }}</strong
          ><ChevronRight />
        </button>
        <button class="plainrow" @click="sheet = 'walk'">
          <Footprints /><span>Marche ou vélo</span
          ><strong>{{ entry?.walk ? entry.walk + ' min' : 'Ajouter' }}</strong
          ><ChevronRight />
        </button>
        <button class="dinner" v-if="dinner" @click="go(3, day, dinnerDate)">
          <img :src="'/food/' + dinner.id + '.webp'" alt="" />
          <div>
            <span class="eyebrow">Au dîner</span>
            <h3>{{ dinner.name }}</h3>
          </div>
          <ArrowUpRight />
        </button>
      </div>
    </section>
    <section class="outline">
      <div class="between">
        <h2>{{ guided ? 'Séance' : 'Ta journée' }}</h2>
        <button
          class="link"
          v-if="guided"
          @click="open = blocks.every((b) => open.includes(b.block)) ? [] : blocks.map((b) => b.block)"
        >
          {{ blocks.every((b) => open.includes(b.block)) ? 'Tout replier' : 'Tout déplier' }}
        </button>
      </div>
      <SlideTabs
        v-if="strength"
        class="intensity"
        label="Intensité"
        :labels="levels"
        :model-value="level"
        @update:model-value="level = $event as 0 | 1 | 2"
      />
      <div v-for="b in blocks" class="block" :key="b.block">
        <button class="blocktitle" :aria-expanded="open.includes(b.block)" @click="toggle(b.block)">
          <span class="index">{{ String(b.i + 1).padStart(2, '0') }}</span><b>{{ b.title }}</b
          ><span>{{ b.minutes }} min</span
          ><ChevronDown :size="18" :class="{ up: open.includes(b.block) }" />
        </button>
        <div v-if="open.includes(b.block)" class="blockbody">
          <p class="muted" v-if="b.block === 'Force'">
            Alterne chaque minute. 4 séries par geste, 45 s d’effort maximum.
          </p>
          <p class="muted" v-if="b.block === s.format">
            {{
              s.kind === 'A'
                ? 'Enchaîne les tours à ton rythme. ' + s.per + ' reps par tour.'
                : s.kind === 'C'
                  ? s.rounds + ' tours à finir en 10 minutes maximum.'
                  : s.kind === 'B'
                    ? 'Alterne les deux premiers gestes et les deux derniers, 45 s de travail par minute.'
                    : '2 tours de 6 gestes. 15 s pour changer.'
            }}
          </p>
          <button v-for="it in b.items" class="movement" @click="showGesture(it.id)">
            <img :src="pose(it.id)" alt="" />
            <div>
              <b>{{
                it.id === 'strict' && s.kind === 'C' ? 'Pompes strictes' : moves[it.id]?.name
              }}</b><small>{{ it.dose }}</small>
            </div>
            <ChevronRight v-if="flat" :size="18" />
            <Play v-else :size="15" fill="currentColor" />
          </button>
        </div>
      </div>
      <p
        v-if="strength && !cue.caution && cue.text !== s.focus && !entry?.done && week !== 3"
        class="muted"
      >
        {{ s.focus }}
      </p>
      <button v-if="guided" class="link" @click="edit()">
        {{ entry ? 'Modifier mon bilan' : 'Saisir un bilan manuel' }} <ArrowUpRight :size="17" />
      </button>
      <button
        v-if="day > 0 && cycle.logs[day - 1]?.done && !cycle.logs[day - 1].after"
        class="secondary"
        @click="edit(day - 1)"
      >
        Noter ma récupération d’hier
      </button>
    </section>
  </div>
  <Walk v-if="sheet === 'walk'" />
</template>
<style scoped>
.daily {
  position: relative;
  background: var(--night);
  color: white;
  isolation: isolate;
  padding-bottom: 18px;
}
.daily:before {
  content: '';
  position: absolute;
  inset: -1px 0 0;
  background: var(--night);
  box-shadow: 0 0 0 100vmax var(--night);
  clip-path: inset(0 -100vmax);
  z-index: -3;
}
.weekline,
.strip,
.strip button,
.weeklink,
.weeklink span,
.meta .eyebrow,
.measures,
.launch,
.rehearse,
.cue div,
.movement,
.blocktitle,
.dinner {
  display: flex;
  align-items: center;
}
.weekline {
  border-top: 1px solid #ffffff20;
  justify-content: space-between;
  padding: 10px 0;
}
.weeklink {
  flex-direction: column;
  align-items: start;
  gap: 4px;
  padding-right: 24px;
}
.weeklink span:first-child {
  font-size: 19px;
  letter-spacing: -0.02em;
}
.weeklink span:last-child {
  gap: 6px;
  color: #c2cfd6;
  font-size: 13px;
  font-weight: 480;
}
.strip {
  flex: 1;
  max-width: 780px;
  justify-content: space-between;
}
.strip button {
  justify-content: center;
  position: relative;
  min-width: 52px;
  gap: 10px;
  flex: 1;
  color: #cacacb;
  font-size: 13px;
  font-weight: 440;
}
.strip b {
  color: white;
  font-weight: 570;
  font-size: 17px;
  width: 34px;
  height: 34px;
  display: grid;
  place-items: center;
  border-radius: 50%;
}
.strip button:hover b {
  background: #ffffff18;
}
.strip button[aria-pressed='true'] b {
  color: #111;
  background: var(--hot);
}
.strip button > span {
  text-transform: capitalize;
}
.strip button[aria-pressed='true'] > span,
.strip button.today span {
  color: white;
  font-weight: 700;
}
.strip svg,
.strip i {
  color: var(--hot);
  position: absolute;
  left: calc(50% + 33px);
}
.strip i {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #c9cacc;
}
.cover {
  position: relative;
  display: grid;
  grid-template-columns: 52% 48%;
  grid-template-rows: 1fr auto;
  min-height: clamp(390px, 34vw, 485px);
  margin: 10px 0 0;
  border-radius: 26px;
  padding-inline: clamp(18px, 3.5vw, 54px);
  --light: 80% 42%;
  background:
    linear-gradient(110deg, #071521f7 15%, #0c2e41b0 75%, #082431c7),
    url('/covers/team.webp') 50% 40% / cover;
}
.meta {
  align-self: center;
  padding: clamp(30px, 3vw, 54px) 0;
}
.meta .eyebrow {
  color: #e2e3e3;
  gap: 14px;
  font: 560 14px var(--mono);
  letter-spacing: 0.06em;
}
.eyebrow span:first-child {
  color: var(--hot);
}
.eyebrow span + span {
  display: flex;
  align-items: center;
  gap: 14px;
}
.eyebrow span + span:before {
  content: '';
  width: 24px;
  height: 1px;
  background: #888b8d;
}
h1 {
  font-size: clamp(78px, 8.5vw, 117px);
  line-height: 0.96;
  font-weight: 540;
  letter-spacing: -0.038em;
  margin: 19px 0 32px;
}
h1.long {
  font-size: clamp(54px, 6.6vw, 92px);
  max-width: 10ch;
}
.measures {
  gap: 34px;
  color: #d4d4d4;
  font-weight: 480;
  line-height: 1.15;
  font-size: 17px;
}
.measures b {
  font-size: 34px;
  letter-spacing: -0.035em;
  color: white;
  font-weight: 530;
  font-variant-numeric: tabular-nums;
}
.measures small {
  display: block;
  color: #bccbd2;
  font-size: 14px;
  margin-top: 3px;
}
.measures div + div {
  border-left: 1px solid #ffffff30;
  padding-left: 34px;
}
.show {
  grid-area: 1/2/3/3;
  position: relative;
  min-width: 0;
  display: grid;
  grid-template-rows: minmax(0, 1fr) auto;
  justify-items: center;
  padding: 8px 0 19px;
}
.show:before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(closest-side at 50% 49%, #13465b, transparent);
  z-index: 0;
}
.show :deep(.atlas) {
  position: absolute;
  inset: 12px 0 66px;
  width: auto;
  height: auto;
}
.rehearse {
  grid-row: 2;
  justify-content: center;
  gap: 9px;
  font-size: 15px;
  letter-spacing: -0.01em;
  font-weight: 520;
}
.rehearse b {
  color: var(--hot);
  font: 600 13px var(--mono);
}
.launch {
  gap: 14px;
  margin-bottom: clamp(35px, 3.8vw, 60px);
}
.launch .primary {
  background: white;
  color: var(--ink);
  font-weight: 600;
  letter-spacing: -0.015em;
  font-size: 17px;
  width: fit-content;
  padding: 0 27px;
  gap: 28px;
  min-height: 56px;
  border-radius: 50px;
}
.launch .primary:hover {
  background: #edeeed;
}
.launch .primary svg {
  color: var(--action);
}
.launch .ic {
  width: 54px;
  height: 54px;
  border-radius: 50%;
  border: 1px solid #ffffff45;
}
.launch .ic:hover {
  background: #ffffff16;
}
.quiet .rest {
  grid-area: 1/2/3/3;
  width: 100%;
  height: 100%;
  position: absolute;
  object-fit: cover;
  border-radius: 0 22px 22px 0;
  z-index: 0;
  mask-image: linear-gradient(to right, transparent, #000 42%);
}
.quiet .meta {
  z-index: 1;
}
.quiet p {
  line-height: 1.5;
  color: #dadbdc;
  max-width: 42ch;
}
.spread {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: clamp(36px, 7vw, 100px);
  padding-top: 38px;
  align-items: start;
}
.under {
  grid-area: 1/2;
}
.outline {
  grid-area: 1/1;
}
.outline .intensity {
  margin: 18px 0 12px;
}
.cue {
  padding: 17px 18px;
  margin-bottom: 18px;
}
.cue div {
  gap: 8px;
  font-size: 14px;
  font-weight: 620;
  letter-spacing: 0.005em;
  color: var(--action);
}
.cue p {
  font-size: 18px;
  margin: 9px 0 0;
  letter-spacing: -0.01em;
  line-height: 1.45;
}
.cue .reference {
  font-size: 14px;
  color: var(--gray);
  margin-top: 8px;
}
.cue.warning {
  border-left: 2px solid #ff9f87;
  padding: 0 15px;
  margin-top: 18px;
}
.cue.warning div {
  color: #ff9f87;
}
.cue.warning p {
  font-size: 15px;
}
.block,
.dinner {
  border-bottom: 1px solid var(--line);
}
.blocktitle,
.movement,
.dinner {
  width: 100%;
  text-align: left;
  gap: 16px;
}
.blocktitle {
  min-height: 69px;
  color: var(--gray);
  font-size: 14px;
  font-weight: 490;
}
.blocktitle b,
.movement div,
.dinner div {
  flex: 1;
}
.blocktitle b {
  font-size: 20px;
  letter-spacing: -0.03em;
  color: var(--ink);
  font-weight: 560;
}
.index {
  font: 500 13px var(--mono);
  color: var(--gray);
}
.blockbody {
  padding: 0 0 14px 31px;
}
.up {
  transform: rotate(180deg);
}
.blockbody p {
  margin: 0 0 12px;
}
.movement {
  padding: 6px 0;
  font-weight: 500;
  gap: 12px;
}
.movement b {
  font-weight: 580;
  letter-spacing: -0.015em;
}
.movement img {
  width: 72px;
  height: 62px;
  background: var(--thumbnail);
  box-shadow: var(--glass-rim);
  object-fit: contain;
  border-radius: 13px;
}
.movement small {
  display: block;
  color: var(--gray);
  margin-top: 3px;
  font-size: 14px;
  font-weight: 450;
}
.movement svg {
  color: var(--action);
  margin-right: 5px;
}
.movement:focus-visible,
.rehearse:focus-visible {
  outline-offset: 2px;
}
.rehearse span {
  min-width: 0;
  text-wrap: balance;
}
.rehearse {
  max-width: 100%;
  overflow-wrap: anywhere;
}
.rehearse svg,
.rehearse b {
  flex-shrink: 0;
}
@media (hover: hover) {
  .movement:hover b {
    color: var(--action);
  }
  .rehearse:hover {
    border-color: #6aeaff94;
  }
}
.dinner {
  padding: 18px 0;
}
.dinner img {
  width: 88px;
  height: 80px;
  border-radius: 15px;
  object-fit: cover;
}
.dinner h3 {
  margin-top: 4px;
  letter-spacing: -0.025em;
  font-weight: 570;
}
.plainrow {
  border-block: 1px solid var(--line);
}
.plainrow + .plainrow {
  border-top: none;
}
@media (max-width: 900px) {
  .weeklink {
    padding-right: 10px;
  }
  .weeklink span:first-child {
    font-size: 16px;
  }
  .weeklink span:last-child {
    font-size: 12px;
  }
  .strip button {
    flex-direction: column;
    gap: 3px;
    font-size: 12px;
    min-width: 0;
  }
  .strip svg,
  .strip i {
    top: 0;
    left: calc(50% + 11px);
  }
  .strip b {
    font-size: 15px;
    width: 30px;
    height: 30px;
  }
  .weekline {
    padding: 9px 0 7px;
  }
  .cover {
    min-height: clamp(305px, 57vw, 388px);
    grid-template-columns: 50% 50%;
  }
  h1,
  h1.long {
    font-size: clamp(49px, 10.6vw, 78px);
    margin: 14px 0 23px;
  }
  h1.long {
    font-size: clamp(35px, 8.2vw, 68px);
  }
  .measures {
    font-size: 14px;
    gap: 19px;
  }
  .measures b {
    font-size: 28px;
  }
  .measures small {
    font-size: 13px;
  }
  .measures div + div {
    padding-left: 19px;
  }
  .meta {
    padding: 26px 0;
  }
  .meta .eyebrow {
    font-size: 12px;
    gap: 10px;
  }
  .eyebrow span + span {
    gap: 10px;
  }
  .launch {
    gap: 10px;
    margin-bottom: 30px;
  }
  .launch .primary {
    min-height: 50px;
    font-size: 16px;
    padding: 0 21px;
    gap: 16px;
  }
  .launch .ic {
    width: 48px;
    height: 48px;
  }
  .spread {
    display: flex;
    flex-direction: column;
    gap: 0;
    align-items: stretch;
    padding-top: 24px;
  }
  .under {
    display: contents;
  }
  .extras {
    order: 3;
    margin-top: 24px;
  }
  .cue {
    padding: 15px 16px;
    margin-bottom: 22px;
  }
  .cue p {
    font-size: 16px;
  }
  .cue.warning {
    border-bottom: none;
    padding-bottom: 0;
  }
  .outline .intensity {
    margin-top: 12px;
  }
  .blocktitle {
    min-height: 61px;
  }
  .blocktitle b {
    font-size: 18px;
  }
  .blockbody {
    padding-left: 0;
  }
}
@media (max-width: 580px) {
  .weekline {
    position: relative;
    padding: 7px 0 6px;
  }
  .weeklink {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    top: -54px;
    padding: 0;
    z-index: 1;
    align-items: center;
    justify-content: center;
  }
  .weeklink:active:not(:disabled) {
    transform: translateX(-50%);
  }
  .weeklink span:first-child {
    display: none;
  }
  .weeklink span:last-child {
    font-size: 13px;
  }
  .strip button {
    font-size: 12px;
    gap: 2px;
  }
  .cover {
    grid-template-columns: 50% 50%;
    min-height: 0;
    margin: 4px -6px 0;
    padding-inline: 14px;
    border-radius: 23px;
  }
  .meta {
    padding: 24px 0 26px;
    min-height: clamp(238px, 61vw, 290px);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  .meta .eyebrow {
    font-size: 11px;
    gap: 8px;
  }
  .eyebrow span + span:before {
    width: 12px;
  }
  .show {
    grid-area: 1/2;
    padding: 0;
  }
  .show :deep(.atlas) {
    inset: 6px -9px 40px;
  }
  .rehearse {
    font-size: 12px;
    gap: 5px;
    line-height: 1.1;
  }
  .rehearse b {
    font-size: 11px;
  }
  .launch {
    grid-column: span 2;
    margin-bottom: 21px;
    margin-top: 5px;
  }
  .launch .primary {
    flex: 1;
    justify-content: center;
    font-size: 16px;
    min-height: 49px;
  }
  .launch .ic {
    width: 49px;
    height: 49px;
  }
  .measures {
    gap: 13px;
    font-size: 13px;
  }
  .measures div + div {
    padding-left: 13px;
  }
  .measures b {
    font-size: 25px;
  }
  .measures small {
    font-size: 12px;
  }
  h1 {
    font-size: clamp(44px, 12vw, 65px);
    margin: 13px 0 21px;
  }
  .quiet p {
    font-size: 14px;
    margin: 0;
  }
  .quiet .rest {
    grid-area: 1/2;
  }
  .quiet .meta {
    grid-column: 1/3;
    max-width: 70%;
  }
  .quiet .rest {
    opacity: 0.68;
  }
  .cue p {
    font-size: 15px;
    margin-top: 6px;
  }
  .cue div {
    font-size: 13px;
  }
  .cue .reference {
    font-size: 13px;
  }
}
@media (max-width: 370px) {
  .strip {
    margin-inline: -10px;
  }
  .measures {
    gap: 10px;
  }
  .measures div + div {
    padding-left: 10px;
  }
  .measures small {
    font-size: 12px;
  }
  .meta .eyebrow {
    font-size: 10px;
    gap: 5px;
  }
  .rehearse svg {
    flex-shrink: 0;
  }
  .cover h1 {
    font-size: 39px;
  }
  .cover h1.long {
    font-size: 30px;
  }
}

.future {
  display: flex;
  align-items: center;
  color: var(--hot);
  gap: 8px;
  font-size: 14px;
}
.strip button[aria-pressed='true'] b {
  box-shadow:
    0 0 20px #36cfee40,
    inset 0 1px 3px #fff9;
}
.show:before {
  inset: -1% 0 -1%;
  background: radial-gradient(closest-side at 50% 49%, #12465e, #0b253431 86%, transparent);
}
.show :deep(canvas),
.show :deep(img) {
  filter: drop-shadow(0 0 13px #47dfff33);
}
.launch .primary {
  background: var(--hot);
  color: #07141a;
  box-shadow:
    inset 0 1px 3px #f4ffffba,
    0 3px 25px #0c9bbc38;
}
.launch .primary:hover {
  background: #a2f5ff;
}
.launch .primary svg {
  color: #07141a;
}
.launch .ic,
.rehearse,
.future {
  border: 0;
  box-shadow: var(--glass-rim);
  background: var(--glass);
  -webkit-backdrop-filter: var(--frost);
  backdrop-filter: var(--frost);
}
.rehearse,
.future {
  padding: 0 19px;
  border-radius: 30px;
}
.future {
  margin-top: 12px;
}
.strip button > span.sr {
  text-transform: none;
}
@media (max-width: 580px) {
  .rehearse {
    padding: 0 11px;
    min-height: 44px;
    font-size: 12px;
    line-height: 1.15;
    place-self: center;
  }
  .show :deep(.atlas) {
    inset: -5px -5px 45px;
  }
  .show :deep(.atlas .orbit) {
    width: 78%;
  }
  .meta {
    min-height: clamp(254px, 68vw, 326px);
  }
  .launch {
    margin-top: 14px;
    margin-bottom: 14px;
  }
  .daily {
    padding-bottom: 14px;
  }
  .show::before {
    inset: 0;
  }
}
@media (max-width: 360px) {
  .rehearse {
    padding: 0 8px;
  }
  .rehearse svg {
    flex-shrink: 0;
  }
}
.adjust {
  margin: -12px 0 -12px auto;
  display: flex;
  align-items: center;
  gap: 3px;
  color: var(--action);
  font-size: 13px;
  font-weight: 580;
}
@media (min-width: 901px) {
  .cover .meta h1 {
    font-size: clamp(72px, 7vw, 100px);
  }
  .cover .meta h1.long {
    font-size: clamp(52px, 5.4vw, 85px);
  }
}
@media (max-width: 580px) {
  :global(.front > p + .daily .weekline) {
    flex-direction: column;
  }
  :global(.front > p + .daily .strip) {
    align-self: stretch;
  }
  :global(.front > p + .daily .weeklink) {
    position: static;
    transform: none;
    width: auto;
  }
}
</style>
