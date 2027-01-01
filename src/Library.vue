<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue'
import {
  Search,
  ArrowUpRight,
  Rotate3D,
  Play,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  X,
} from 'lucide-vue-next'
import Anatomy from './Anatomy.vue'
import { map, names, animated, pose, isFloor } from './anatomy'
import { moves } from './moves'
import { cycle, gesture, gesturePlay } from './store'
import { plan, suggestedLevel } from './sport'
import { totalDays } from './data'
const planned = computed(() => {
  const c = cycle.value
  return new Set(
    c.kinds
      .slice(0, totalDays(c))
      .flatMap((kind, i) =>
        plan(i, suggestedLevel(c.assessment), kind, c.assessment).steps.flatMap((step) =>
          step.items.map((it) => it.id),
        ),
      ),
  )
})
const term = ref(''),
  personal = ref(false),
  category = ref('')
const all = Object.entries(moves)
const categories = [...new Set(all.map(([, m]) => m.category))]
const featured = ref('strict'),
  flat = ref(false)
const film = ref<HTMLElement>(),
  search = ref<HTMLInputElement>()
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
const zones = (id: string) =>
  map[id].main.map((z) => (z === 'upper' ? 'Haut du dos' : names[z])).join(' · ')
const index = all.map(([id, m]) => ({
  id,
  m,
  text: normalize(
    [m.name, m.muscles, zones(id), ...[...map[id].main, ...map[id].assist].map((z) => names[z])].join(
      ' ',
    ),
  ),
}))
const list = computed(() => {
  const q = normalize(term.value.trim())
  return index.filter(
    ({ id, m, text }) =>
      (!personal.value || planned.value.has(id)) &&
      (!category.value || m.category === category.value) &&
      text.includes(q),
  )
})
const sequence = computed(() => {
  if (!list.value.length) return animated
  const results = new Set(list.value.map((entry) => entry.id))
  return animated.filter((id) => results.has(id))
})
const position = computed(() => sequence.value.indexOf(featured.value))
function selectPreview(id: string) {
  featured.value = id
  nextTick(() => {
    const rail = film.value
    const button = rail?.children[position.value] as HTMLElement | undefined
    if (!rail || !button) return
    const left = button.offsetLeft - (rail.clientWidth - button.clientWidth) / 2
    rail.scrollTo({
      left,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  })
}
watch(sequence, (ids) => {
  if (ids.length && !ids.includes(featured.value)) selectPreview(ids[0])
})
function open(id: string) {
  gesturePlay.value = !flat.value && animated.includes(id)
  gesture.value = id
}
function reset() {
  term.value = ''
  personal.value = false
  category.value = ''
  search.value?.focus()
}
</script>
<template>
  <div class="heading">
    <h1>Mouvements</h1>
    <span class="eyebrow">{{ all.length }} exercices</span>
  </div>
  <div class="collection">
    <section class="feature" aria-label="Explorer les animations 3D">
      <div
        class="scene"
        :class="{ horizontal: !flat && isFloor(featured), extended: featured === 'strict' }"
      >
        <div class="copy">
          <div class="format"><Rotate3D :size="18" /> {{ flat ? 'Anatomie' : 'Studio 3D' }}</div>
          <div aria-live="polite">
            <h2 :class="{ small: moves[featured].name.length > 14 }">{{ moves[featured].name }}</h2>
            <p>{{ zones(featured) }}</p>
          </div>
          <button class="watch" @click="open(featured)">
            <ArrowUpRight v-if="flat" :size="17" /><Play v-else fill="currentColor" :size="14" />
            {{ flat ? 'Voir la fiche' : 'Voir le geste' }}
          </button>
        </div>
        <div class="model">
          <Anatomy
            v-if="!gesture"
            :id="featured"
            :key="featured"
            preview
            posed
            @flat="flat = true"
            @open="open(featured)"
          />
          <span class="rotate">{{ flat ? 'Face et dos' : 'Glisse pour tourner' }}</span>
        </div>
      </div>
      <div v-if="sequence.length" class="rail">
        <button
          class="ic"
          aria-label="Aperçu précédent"
          :disabled="position <= 0"
          @click="selectPreview(sequence[position - 1])"
        >
          <ChevronLeft />
        </button>
        <div class="film" ref="film" role="group" aria-label="Aperçus des mouvements">
          <button
            v-for="id in sequence"
            :key="id"
            :aria-pressed="featured === id"
            :aria-label="'Aperçu · ' + moves[id].name"
            :title="moves[id].name"
            @click="featured === id ? open(id) : selectPreview(id)"
          >
            <img :src="pose(id)" alt="" />
          </button>
        </div>
        <button
          class="ic"
          aria-label="Aperçu suivant"
          :disabled="position >= sequence.length - 1"
          @click="selectPreview(sequence[position + 1])"
        >
          <ChevronRight />
        </button>
      </div>
    </section>
    <section class="catalog" aria-label="Répertoire des mouvements">
      <div class="filters">
        <div class="search">
          <Search :size="19" /><input
            ref="search"
            type="search"
            v-model="term"
            placeholder="Mouvement ou muscle"
            aria-label="Rechercher un mouvement"
          />
          <button
            class="ic"
            v-if="term"
            aria-label="Effacer la recherche"
            @click="
              () => {
                term = ''
                search?.focus()
              }
            "
          >
            <X />
          </button>
        </div>
        <div class="tabs">
          <button :aria-pressed="!personal" @click="personal = false">Tous</button>
          <button :aria-pressed="personal" @click="personal = true">Mon programme</button>
          <label :class="{ active: category }">
            <span aria-hidden="true">{{ category || 'Catégorie' }}</span>
            <ChevronDown :size="15" />
            <select v-model="category" aria-label="Catégorie de mouvement">
              <option value="">Toutes les catégories</option>
              <option v-for="name in categories" :key="name" :value="name">{{ name }}</option>
            </select>
          </label>
        </div>
        <div class="results" role="status" v-if="term || category || personal">
          <span>{{ list.length }} mouvement{{ list.length > 1 ? 's' : '' }}</span>
          <button class="link" v-if="list.length" @click="reset">Réinitialiser</button>
        </div>
      </div>
      <div class="library">
        <button v-for="{ id, m } in list" :key="id" @click="open(id)">
          <img :src="pose(id)" loading="lazy" alt="" />
          <div>
            <h3>{{ m.name }}</h3>
            <span>{{ zones(id) }}</span>
          </div>
          <ChevronRight v-if="flat" :size="18" />
          <Play v-else :size="15" fill="currentColor" />
        </button>
      </div>
      <template v-if="!list.length">
        <p>Aucun mouvement trouvé.</p>
        <button class="link" @click="reset">Tous les mouvements</button>
      </template>
    </section>
  </div>
</template>
<style scoped>
.heading .eyebrow {
  color: var(--gray);
}
.collection {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: clamp(28px, 5vw, 84px);
}
.feature {
  position: sticky;
  top: 24px;
  align-self: start;
  min-width: 0;
}
.scene {
  display: grid;
  grid-template-columns: 52% 48%;
  position: relative;
  background: radial-gradient(ellipse at 75% 42%, #174055, #0a1a25 49%, #060d13 85%);
  color: white;
  min-height: clamp(365px, 36vw, 500px);
  border-radius: 22px;
  isolation: isolate;
}
.copy {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  padding: clamp(22px, 2.4vw, 36px) 0 clamp(22px, 2.4vw, 36px) clamp(22px, 2.4vw, 36px);
}
.copy h2 {
  font-size: clamp(36px, 4vw, 60px);
  letter-spacing: -0.032em;
  line-height: 1.04;
  font-weight: 555;
  overflow-wrap: anywhere;
  hyphens: manual;
}
.copy h2.small {
  font-size: clamp(27px, 3vw, 44px);
}
.copy p {
  font-size: clamp(14px, 1.3vw, 17px);
  margin: 14px 0 0;
  color: #d9e3e7;
  font-weight: 440;
  line-height: 1.34;
  overflow-wrap: anywhere;
  hyphens: auto;
}
.format,
.watch,
.search,
.rail,
.tabs label,
.results {
  display: flex;
  align-items: center;
}
.format {
  gap: 9px;
  font: 570 12px var(--mono);
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.format svg {
  color: var(--hot);
}
.watch {
  height: 52px;
  font-weight: 600;
  letter-spacing: -0.01em;
  align-self: start;
  gap: 9px;
  padding: 0 22px;
  border-radius: 32px;
  background: var(--hot);
  color: var(--night);
  box-shadow:
    0 3px 24px #10bad330,
    inset 0 1px 3px #fff8;
}
.model {
  position: relative;
  min-width: 0;
}
.model :deep(.atlas) {
  position: absolute;
  inset: 12px 10px 49px 0;
  height: auto;
  width: auto;
}
.model :deep(canvas) {
  filter: drop-shadow(0 0 12px #63e4ff2e);
}
.rotate {
  text-align: center;
  position: absolute;
  inset: auto 10px 21px 0;
  font-size: 14px;
  font-weight: 460;
  color: #c5dbe5;
}
.rail {
  gap: 8px;
  margin-top: 10px;
}
.rail .ic {
  background: #e5edf1;
  border-radius: 50%;
  color: var(--ink);
}
.film {
  position: relative;
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: calc((100% - 24px) / 4);
  overflow-x: auto;
  scrollbar-width: none;
  scroll-snap-type: x proximity;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.film button {
  border: 2px solid transparent;
  scroll-snap-align: center;
  position: relative;
  background: #102633;
  height: clamp(68px, 7vw, 100px);
  border-radius: 13px;
  overflow: hidden;
}
.film img {
  position: absolute;
  width: 100%;
  height: 100%;
  object-fit: contain;
  inset: 0;
}
.film button:focus-visible {
  outline-offset: -4px;
  outline-color: var(--hot);
}
.film [aria-pressed='true'] {
  border-color: #00869f;
  background: #103746;
}
.catalog {
  min-width: 0;
}
.filters {
  position: sticky;
  top: 0;
  z-index: 2;
  background: #f6f9faef;
  -webkit-backdrop-filter: var(--frost);
  backdrop-filter: var(--frost);
  padding-top: 12px;
  margin-top: -12px;
}
.search {
  gap: 10px;
  color: var(--gray);
  background: #e5ecef;
  padding: 3px 17px;
  border-radius: 29px;
}
.search input {
  flex: 1;
  background: none;
  border: none;
  min-width: 0;
  color: var(--ink);
  font-weight: 460;
}
.search input::-webkit-search-cancel-button {
  display: none;
}
.search input::placeholder {
  color: var(--gray);
}
.search .ic {
  margin-right: -12px;
}
.tabs {
  gap: clamp(18px, 2vw, 32px);
  margin: 7px 0 0;
  overflow: visible;
  align-items: center;
  flex-wrap: wrap;
}
.tabs button,
.tabs label {
  min-height: 48px;
  min-width: 44px;
  font-size: 15px;
  letter-spacing: -0.01em;
  font-weight: 540;
  border-bottom: 2px solid transparent;
}
.tabs button[aria-pressed='true'] {
  color: var(--ink);
  border-color: var(--action);
  font-weight: 630;
}
.tabs label {
  position: relative;
  gap: 5px;
  margin-left: auto;
  color: var(--gray);
  cursor: pointer;
}
.tabs label.active {
  color: var(--action);
  font-weight: 620;
  border-color: currentColor;
}
.tabs select {
  position: absolute;
  inset: 0;
  min-width: 0;
  width: 100%;
  opacity: 0;
  cursor: pointer;
  font-size: 16px;
}
.tabs label:focus-within,
.search:focus-within {
  outline: 2px solid var(--action);
  outline-offset: 2px;
}
.search input:focus-visible {
  outline: 0;
}
.results {
  font-size: 14px;
  color: var(--gray);
  justify-content: space-between;
  min-height: 44px;
}
.library button {
  width: 100%;
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  text-align: left;
  gap: 17px;
  padding: 14px 0;
  scroll-margin-top: 170px;
}
.library img {
  width: clamp(76px, 7vw, 96px);
  height: 74px;
  background: #102633;
  object-fit: contain;
  border-radius: 11px;
}
.library div {
  flex: 1;
  min-width: 0;
}
.library h3 {
  font-size: 19px;
  font-weight: 590;
  letter-spacing: -0.02em;
}
.library span {
  display: block;
  color: var(--gray);
  font-size: 14px;
  font-weight: 450;
  margin-top: 5px;
}
.library svg {
  flex-shrink: 0;
  color: var(--action);
  margin-right: 5px;
}
@media (hover: hover) {
  .watch:hover {
    background: #a7f4ff;
  }
  .film button:hover {
    background: #1b3c4c;
  }
  .library button:hover h3,
  .rail .ic:not(:disabled):hover {
    color: var(--action);
  }
}
@media (max-width: 900px) {
  .collection {
    display: block;
  }
  .feature {
    position: relative;
    top: 0;
    margin-bottom: 22px;
  }
  .scene {
    min-height: clamp(282px, 58vw, 370px);
  }
  .film {
    grid-auto-columns: calc((100% - 26px) / 4.3);
  }
  .film button {
    height: clamp(58px, 15vw, 86px);
  }
  .rail .ic {
    display: none;
  }
  .copy {
    padding: 24px 0 24px 26px;
  }
  .copy h2 {
    font-size: clamp(35px, 8.5vw, 56px);
  }
  .copy p {
    font-size: 15px;
  }
}
@media (max-width: 560px) {
  .heading h1 {
    font-size: 35px;
  }
  .heading .eyebrow {
    font-size: 11px;
    letter-spacing: 0.04em;
  }
  .scene {
    min-height: clamp(275px, 71vw, 348px);
  }
  .copy {
    padding: 19px 0 19px 18px;
  }
  .copy h2 {
    font-size: clamp(27px, 8.3vw, 41px);
  }
  .copy h2.small {
    font-size: clamp(21px, 6.6vw, 32px);
  }
  .copy p {
    font-size: 14px;
    margin: 9px 0 0;
  }
  .format {
    font-size: 11px;
  }
  .watch {
    padding: 0 15px;
    font-size: 14px;
    height: 44px;
    gap: 7px;
  }
  .model :deep(.atlas) {
    inset: 10px 6px 44px 0;
  }
  .rotate {
    font-size: 12px;
    inset: auto 6px 19px 0;
  }
  .library button {
    gap: 12px;
    padding: 12px 0;
  }
  .library h3 {
    font-size: 17px;
  }
  .library span {
    font-size: 13px;
  }
  .library img {
    width: 72px;
    height: 62px;
  }
  .tabs {
    gap: 18px;
    margin-top: 4px;
  }
  .tabs button,
  .tabs label {
    font-size: 14px;
  }
  .search {
    padding-block: 2px;
  }
}
@media (max-width: 370px) {
  .heading h1 {
    font-size: 29px;
  }
  .heading .eyebrow {
    font-size: 10px;
  }
  .copy {
    padding-left: 12px;
  }
  .copy h2.small {
    font-size: 20px;
  }
  .watch {
    padding: 0 12px;
    font-size: 13px;
  }
  .tabs {
    gap: 9px;
  }
  .tabs button,
  .tabs label {
    font-size: 13px;
  }
}
@media (max-height: 550px) {
  .filters,
  .feature {
    position: relative;
    top: auto;
  }
}
.horizontal {
  display: block;
  container-type: inline-size;
  background: radial-gradient(ellipse at 53% 52%, #174055, #0a1a25 54%, #060d13 90%);
  --pad: clamp(18px, 2.4vw, 36px);
}
.horizontal .copy {
  position: absolute;
  inset: var(--pad);
  padding: 0;
  align-items: flex-start;
}
.horizontal .format {
  position: absolute;
  right: 0;
  top: 6px;
}
.horizontal h2 {
  font-size: clamp(25px, 8.3cqw, 40px);
}
.horizontal h2.small {
  font-size: clamp(21px, 6.7cqw, 34px);
}
.horizontal p {
  margin-top: 4px;
}
.horizontal .model {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
.horizontal :deep(.atlas) {
  pointer-events: auto;
  inset: 22% 2% 22%;
}
.horizontal.extended :deep(.atlas) {
  top: 6%;
}
.horizontal.extended :deep(.figure::before) {
  bottom: 17%;
}
.horizontal :deep(.orbit) {
  height: 8%;
  bottom: 2%;
  width: 76%;
  max-width: 90%;
}
.horizontal .rotate {
  inset: auto var(--pad) calc(var(--pad) + 17px) auto;
}
@media (max-width: 560px) {
  .horizontal .rotate {
    bottom: calc(var(--pad) + 14px);
  }
}
@media (max-width: 370px) {
  .horizontal {
    --pad: 14px;
  }
  .horizontal .format {
    font-size: 10px;
    gap: 5px;
  }
}
</style>
