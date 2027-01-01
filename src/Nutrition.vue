<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ArrowLeftRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Heart,
  Minus,
  Plus,
  Search,
  Utensils,
} from 'lucide-vue-next'
import Sheet from './Sheet.vue'
import { localISO, dateAt, type DB } from './data'
import { adjustDay, adjustWeek, proposal, proposeWeek, targets } from './foodPersonal'
import {
  aisles,
  eligible,
  foodCalendar,
  foodDay,
  foodNavigation,
  foodWeekReview,
  inFoodPlan,
  minimumFoodWeeks,
  setFoodCalendar,
  validFoodDate,
  energy,
  plate,
  personalMenu,
  scales,
  groceries,
  mealKey,
  meals,
  planned,
  protein,
  slots,
  updatePlan,
  week,
  type Food,
  type Portion,
} from './food'

const props = defineProps<{
  day: number
  start: string
  data: Food
  profile: DB
  now?: string
  requestedDate?: string
}>()
const emit = defineEmits<{ day: [number] }>()
const tab = ref(0)
const sheet = ref<
  'recipe' | 'swap' | 'record' | 'batch' | 'personal' | 'week' | 'advice' | 'calendar' | 'review' | ''
>('')
const slot = ref(2),
  id = ref(0),
  previewQty = ref(1),
  eatenQty = ref(1)
const query = ref(''),
  filter = ref(0),
  unchecked = ref(false)
const filters = ['Tout', 'Favoris', 'Végé', 'À emporter', '≤ 15 min']
const calendar = computed(() => foodCalendar(props.data, props.start))
const navigation = computed(() =>
  foodNavigation(
    props.data,
    props.profile.cycles.at(-1)!,
    props.day,
    props.now ?? localISO(),
    props.requestedDate,
  ),
)
const actualDay = computed(() => navigation.value.actual)
const visited = ref<number>()
watch(
  () => props.requestedDate,
  (date) => {
    if (date) visited.value = undefined
  },
)
const clampFood = (d: number) => Math.max(0, Math.min(calendar.value.days - 1, d))
const foodIndex = computed(() =>
  clampFood(
    navigation.value.separate ? (visited.value ?? navigation.value.index) : navigation.value.index,
  ),
)
watch(
  () => props.data,
  () => {
    visited.value = undefined
    close()
  },
)
function visit(d: number) {
  if (!inFoodPlan(props.data, d)) return
  if (navigation.value.separate) visited.value = d
  else emit('day', d)
}
const w = computed(() => week(foodIndex.value))
const review = computed(() => foodWeekReview(props.data, w.value))
const locked = computed(() => !!Object.keys(props.data.eaten ?? {}).length)
const minimumWeeks = computed(() => minimumFoodWeeks(props.data))
const draftStart = ref(''),
  draftWeeks = ref(8),
  draftDate = ref('')
const preview = computed(() => {
  if (!validFoodDate(draftStart.value)) return
  const p = foodCalendar({ start: draftStart.value, weeks: draftWeeks.value }, props.start)
  return validFoodDate(p.end) ? p : undefined
})
const draftValid = computed(
  () =>
    preview.value &&
    validFoodDate(draftDate.value) &&
    draftDate.value >= preview.value.start &&
    draftDate.value <= preview.value.end &&
    draftWeeks.value >= minimumWeeks.value &&
    (!locked.value || draftStart.value === calendar.value.start),
)
const civil = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
function openCalendar() {
  draftStart.value = calendar.value.start
  draftWeeks.value = calendar.value.weeks
  draftDate.value = dateAt(calendar.value.start, foodIndex.value).toISOString().slice(0, 10)
  sheet.value = 'calendar'
}
function fitDate() {
  const p = preview.value
  if (!p) return
  if (draftDate.value < p.start || draftDate.value > p.end) {
    const today = props.now ?? localISO()
    draftDate.value = today >= p.start && today <= p.end ? today : p.start
  }
}
function saveCalendar() {
  if (!draftValid.value) return
  const changed = calendar.value.start !== draftStart.value || calendar.value.weeks !== draftWeeks.value
  if (changed && !setFoodCalendar(props.data, props.start, draftStart.value, draftWeeks.value)) return
  visited.value = undefined
  visit(foodDay(props.data, props.start, draftDate.value))
  close()
}
const date = (d: number, full = false) =>
  new Date(Date.parse(calendar.value.start + 'T00:00:00Z') + d * 86400000).toLocaleDateString('fr-FR', {
    weekday: full ? 'long' : undefined,
    day: 'numeric',
    month: full ? 'long' : 'short',
    timeZone: 'UTC',
  })
const today = computed(() => planned(props.data, foodIndex.value))
const hasTomorrow = computed(() => foodIndex.value + 1 < calendar.value.days)
const tomorrow = computed(() =>
  hasTomorrow.value ? planned(props.data, foodIndex.value + 1)[1] : undefined,
)
const dinner = computed(() => meals[today.value[2].id])
const current = computed(() => meals[id.value])
const key = (s: number) => mealKey(foodIndex.value, s)
const eaten = (s: number) => props.data.eaten?.[key(s)]
function logLabel(s: number) {
  const entry = eaten(s)
  if (!entry) return 'J’ai mangé'
  if (entry.id !== today.value[s].id || (entry.scale ?? 100) !== (today.value[s].scale ?? 100))
    return 'Voir le journal'
  return 'Consommé × ' + entry.qty
}
const logged = computed(() => slots.map((_, s) => eaten(s)).filter((x): x is Portion => !!x))
const reference = computed(() => props.profile && targets(props.profile, foodIndex.value, props.data))
const mine = computed(() => personalMenu(today.value))
const single = (p: Portion) => plate(p.id, p.scale)
const active = computed(() => !!today.value.find((x) => (x.scale ?? 100) !== 100))
const adjustment = computed(() => proposal(props.data, foodIndex.value, reference.value))
const nextMenu = computed(() => adjustment.value && personalMenu(adjustment.value))
const differences = computed(() =>
  adjustment.value?.some((x, i) => (x.scale ?? 100) !== (today.value[i].scale ?? 100)),
)
const kcal = (value: number) => value.toLocaleString('fr-FR') + ' kcal'
const referenceLabel = computed(() => {
  const r = reference.value
  if (!r) return ''
  return r.energy
    ? r.energy.toLocaleString('fr-FR')
    : r.estimates.map((x) => x.toLocaleString('fr-FR')).join('–')
})
const displayScale = computed(() => (slot.value < 0 ? 100 : (today.value[slot.value].scale ?? 100)))
const recipePlate = computed(() => plate(id.value, displayScale.value))
const consumedScale = ref(100)
function apply(reset = false) {
  adjustDay(props.data, foodIndex.value, reset ? undefined : adjustment.value)
  close()
}
const options = computed(() => proposeWeek(props.data, foodIndex.value, props.profile))
const selectedDays = ref<number[]>([])
function selectWeek() {
  selectedDays.value = options.value.filter((x) => !x.reason).map((x) => x.date)
  sheet.value = 'week'
}
function applyWeek() {
  adjustWeek(props.data, foodIndex.value, options.value, selectedDays.value)
  close()
  changeTab(2)
}
const list = computed(() => groceries(props.data, w.value))
const checked = (x: { key: string; qty: number }) => props.data.shop?.[x.key] === x.qty
const count = computed(() => list.value.filter(checked).length)
const sections = computed(() =>
  aisles
    .map((name, i) => ({
      name,
      items: list.value.filter((x) => x.aisle === i && (!unchecked.value || !checked(x))),
    }))
    .filter((a) => a.items.length),
)
const qty = computed(() => {
  if (slot.value === -1) return previewQty.value
  return (today.value[slot.value].qty || 1) + (sheet.value === 'batch' ? (tomorrow.value?.qty ?? 0) : 0)
})
const lines = computed(() => {
  const portion = recipePlate.value
  const next = sheet.value === 'batch' ? tomorrow.value : undefined
  const extra = next ? plate(id.value, next.scale) : undefined
  return portion.items.map(([name, n, u], i) => {
    const consumed = extra ? today.value[2].qty : qty.value
    const additional = extra && next ? extra.items[i][1] * next.qty : 0
    return { name, u, n: n * consumed + additional }
  })
})
function liquid(n: number) {
  if (sheet.value !== 'batch' || !tomorrow.value)
    return Math.round((n * displayScale.value) / 100) * qty.value
  return (
    Math.round((n * displayScale.value) / 100) * today.value[2].qty +
    Math.round((n * (tomorrow.value.scale ?? 100)) / 100) * tomorrow.value.qty
  )
}
const batchReady = computed(() => tomorrow.value?.id === dinner.value.id)
function hidePhoto(event: Event) {
  const photo = event.target as HTMLImageElement
  photo.style.display = 'none'
}
const picture = (i: number) => '/food/' + i + '.webp'
const amount = (n: number, u: string) => n + ' ' + u + (u === 'pièce' && n > 1 ? 's' : '')
const portions = (n: number) => (n === 1 ? '1 portion' : n + ' portions')
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/œ/g, 'oe')
const filtered = computed(() =>
  meals.filter((m) => {
    if (sheet.value === 'swap' && (!eligible(m.id, slot.value) || m.id === today.value[slot.value].id))
      return false
    if (![true, props.data.favorites?.[m.id], m.vegetarian, m.toGo, m.time <= 15][filter.value])
      return false
    return normalize([m.name, ...m.items.map((item) => item[0])].join(' ')).includes(
      normalize(query.value.trim()),
    )
  }),
)
function favorite(i: number) {
  const flags = (props.data.favorites ??= {})
  flags[i] = !flags[i]
}
function toggleCheck(x: { key: string; qty: number }) {
  const flags = (props.data.shop ??= {})
  if (checked(x)) delete flags[x.key]
  else flags[x.key] = x.qty
}
function reset() {
  filter.value = 0
  query.value = ''
}
function changeTab(i: number) {
  reset()
  tab.value = i
  unchecked.value = false
}
function recipe(s: number, i = today.value[s].id) {
  slot.value = s
  id.value = i
  previewQty.value = 1
  sheet.value = 'recipe'
}
function swap(s: number) {
  reset()
  slot.value = s
  sheet.value = 'swap'
}
function update(id: number, quantity: number) {
  updatePlan(props.data, foodIndex.value, slot.value, id, quantity)
}
function changeQty(delta: number) {
  if (slot.value < 0) previewQty.value += delta
  else update(id.value, qty.value + delta)
}
function choose(i: number) {
  if (sheet.value === 'swap') {
    update(i, today.value[slot.value].qty || 1)
    sheet.value = ''
    reset()
  } else recipe(-1, i)
}
function assign(s: number) {
  slot.value = s
  update(id.value, previewQty.value)
  tab.value = 0
  sheet.value = ''
}
function record(s: number) {
  slot.value = s
  id.value = eaten(s)?.id ?? today.value[s].id
  eatenQty.value = eaten(s)?.qty ?? 1
  consumedScale.value = eaten(s)?.scale ?? (eaten(s) ? 100 : (today.value[s].scale ?? 100))
  sheet.value = 'record'
}
function log(clear = false) {
  const entries = (props.data.eaten ??= {})
  if (clear) delete entries[key(slot.value)]
  else {
    props.data.start ??= calendar.value.start
    entries[key(slot.value)] = {
      id: id.value,
      qty: eatenQty.value,
      ...(consumedScale.value !== 100 ? { scale: consumedScale.value } : {}),
    }
  }
  sheet.value = ''
}
function batch() {
  if (!hasTomorrow.value) return
  slot.value = 2
  id.value = dinner.value.id
  sheet.value = 'batch'
}
function planTomorrow() {
  if (!tomorrow.value) return
  updatePlan(props.data, foodIndex.value + 1, 1, dinner.value.id, tomorrow.value.qty)
}
function close() {
  if (sheet.value === 'swap') reset()
  sheet.value = ''
}
// The quantities inside prose steps must scale alongside the ingredients.
const steps = computed(() =>
  current.value.steps
    .replace(/(\d+) ml/g, (_, n) => liquid(Number(n)) + ' ml')
    .replace('deux petites crêpes', 2 * qty.value + ' petites crêpes')
    .replace('la moitié des épinards et de l’emmental', 'une part des épinards et de l’emmental')
    .replace('avec la seconde galette', 'avec chaque galette restante')
    .replace(
      'une cuillère de skyr',
      qty.value === 1 ? 'une cuillère de skyr' : qty.value + ' cuillères de skyr',
    )
    .split(/(?<=\.) /),
)
</script>

<template>
  <div class="food">
    <div class="top">
      <h1>Nutrition</h1>
      <div class="tabs">
        <button
          v-for="(label, i) in ['Menu', 'Recettes', 'Courses']"
          :key="label"
          :aria-pressed="tab === i"
          @click="changeTab(i)"
        >
          {{ label }}
        </button>
      </div>
    </div>
    <div class="dates">
      <button class="calendarLink" title="Calendrier des repas" @click="openCalendar">
        <CalendarDays :size="19" /><span class="sr">Calendrier des repas</span>
        <span>
          <b v-if="tab !== 2">{{ date(foodIndex, true).replace(/\b1 /, '1er ') }}</b>
          <b v-else>{{ date(w * 7) }} – {{ date(w * 7 + 6) }}</b>
          <small
            >S{{ w + 1 }} / {{ calendar.weeks }} ·
            {{ (actualDay >= calendar.days ? 'Terminé le ' : 'Fin le ') + civil(calendar.end) }}</small
          >
        </span>
      </button>
      <button
        aria-label="Précédent"
        :disabled="tab === 2 ? w === 0 : foodIndex === 0"
        @click="visit(foodIndex - (tab === 2 ? 7 : 1))"
      >
        <ChevronLeft />
      </button>
      <button
        aria-label="Suivant"
        :disabled="tab === 2 ? w === calendar.weeks - 1 : !hasTomorrow"
        @click="visit(foodIndex + (tab === 2 ? 7 : 1))"
      >
        <ChevronRight />
      </button>
    </div>

    <div v-if="tab === 0" class="spread">
      <button class="personal" @click="sheet = 'personal'">
        <span class="plans">
          <small aria-live="polite">{{ active ? 'Portions ajustées' : 'Menu par personne' }}</small>
          <span class="modify"
            >{{ !reference?.energy || logged.length ? 'Mes repères' : active ? 'Modifier' : 'Ajuster' }}
            <SlidersHorizontal :size="16"
          /></span>
        </span>
        <span class="measure">
          <span
            ><b>{{ energy(mine).toLocaleString('fr-FR') }}</b> kcal</span
          >
          <span v-if="reference">Repère · {{ referenceLabel }} kcal</span>
          <span v-else>Énergie</span>
        </span>
        <span class="measure">
          <span
            ><b>{{ protein(mine) }}</b> g de protéines</span
          >
          <span v-if="reference">Repère · {{ reference.min }}–{{ reference.max }} g</span>
          <span v-else>Protéines</span>
        </span>
      </button>
      <div class="lead">
        <article class="feature">
          <button class="cover" title="Voir la recette du dîner" @click="recipe(2)">
            <img
              @error="hidePhoto"
              @load="($event.target as HTMLImageElement).style.display = ''"
              :src="picture(dinner.id)"
              alt=""
            />
            <span class="caption">
              <small class="over">Dîner</small>
              <span
                >{{ dinner.time }} min · {{ kcal(single(today[2]).energy) }} ·
                {{ single(today[2]).protein }} g de protéines</span
              >
            </span>
            <strong>{{ dinner.name }}<ArrowUpRight :size="26" /></strong>
          </button>
          <button
            class="heart"
            :aria-pressed="!!data.favorites?.[dinner.id]"
            aria-label="Dîner favori"
            @click="favorite(dinner.id)"
          >
            <Heart :fill="data.favorites?.[dinner.id] ? 'currentColor' : 'none'" />
          </button>
        </article>
        <div class="actions">
          <button @click="swap(2)"><ArrowLeftRight />Remplacer</button>
          <button @click="record(2)">
            <component :is="eaten(2) ? Check : Utensils" />{{ logLabel(2) }}
          </button>
        </div>
        <p v-if="today[2].qty > 1" class="note">
          {{ portions(today[2].qty) }} prévues · ≈ {{ single(today[2]).protein * today[2].qty }} g de
          protéines
        </p>
        <button v-if="hasTomorrow" class="batch" @click="batch">
          {{ batchReady ? 'Cuisiner les deux repas ensemble' : 'Préparer aussi le déjeuner de demain'
          }}<ArrowUpRight />
        </button>
      </div>
      <div class="other">
        <h2>Les autres repas</h2>
        <div v-for="s in [0, 1, 3]" :key="s" class="mealrow">
          <template v-if="today[s].qty">
            <button class="mini" @click="recipe(s)">
              <img
                @error="hidePhoto"
                @load="($event.target as HTMLImageElement).style.display = ''"
                :src="picture(today[s].id)"
                alt=""
              />
              <span>
                <small>{{ slots[s] }}{{ eaten(s) ? ' · Noté' : s === 3 ? ' facultative' : '' }}</small>
                <b>{{ meals[today[s].id].name }}</b>
                <span class="meta"
                  >{{ meals[today[s].id].time }} min · {{ kcal(single(today[s]).energy) }} ·
                  {{ single(today[s]).protein }} g
                  {{ today[s].qty > 1 ? ' · × ' + today[s].qty : '' }}</span
                >
              </span>
            </button>
            <button class="ico" :aria-label="'Remplacer le repas · ' + slots[s]" @click="swap(s)">
              <ArrowLeftRight />
            </button>
          </template>
          <button v-else class="line" @click="updatePlan(data, foodIndex, 3, today[3].id, 1)">
            Ajouter la collation<Plus />
          </button>
        </div>
        <div class="diary">
          <h2>Journal</h2>
          <span aria-live="polite">{{
            logged.length
              ? logged.length + (logged.length === 1 ? ' repas noté' : ' repas notés')
              : 'Aucun repas noté'
          }}</span>
        </div>
        <div v-if="logged.length" class="consumed">
          <b>{{ kcal(energy(logged)) }} · {{ protein(logged) }} g de protéines</b>
          <span class="progress"
            ><span :style="{ width: Math.min(100, (100 * energy(logged)) / energy(mine)) + '%' }"></span
          ></span>
          <span
            >{{ Math.round((100 * energy(logged)) / energy(mine)) }} % de l’énergie prévue par
            personne</span
          >
        </div>
        <p v-else class="note">
          Ouvre un plat puis choisis « J’ai mangé » pour noter tes portions réelles.
        </p>
        <button v-for="(_, s) in slots" :key="s" v-show="!!eaten(s)" class="line" @click="record(s)">
          <Check /><span
            >{{ slots[s] }} · {{ meals[eaten(s)?.id ?? 0].name }} × {{ eaten(s)?.qty }}</span
          ><ChevronRight />
        </button>
        <button class="line" @click="sheet = 'review'">Bilan de la semaine <ArrowUpRight /></button>
        <button class="line" @click="sheet = 'advice'">
          Sport, alimentation et sources <ArrowUpRight />
        </button>
      </div>
    </div>

    <section v-if="tab === 2" class="shopping">
      <div class="between">
        <h2>Mes courses</h2>
        <b>{{ count }} / {{ list.length }}</b>
      </div>
      <div class="progress">
        <span :style="{ width: (list.length ? (count / list.length) * 100 : 0) + '%' }"></span>
      </div>
      <p class="note">
        Pour toutes les portions prévues cette semaine. Seuls les achats dont la quantité change sont
        décochés.
      </p>
      <label class="tick basket-filter"
        ><input type="checkbox" v-model="unchecked" />Masquer les achats cochés
        <span aria-live="polite">{{ list.length - count }} à acheter</span></label
      >
      <div class="columns">
        <div v-for="a in sections" :key="a.name">
          <h3>{{ a.name }}</h3>
          <label v-for="x in a.items" :key="x.key" class="tick" :class="{ bought: checked(x) }">
            <input type="checkbox" :checked="checked(x)" @change="toggleCheck(x)" />
            <span>{{ x.name }}</span><b>{{ amount(x.qty, x.unit) }}</b>
          </label>
        </div>
      </div>
      <p v-if="!sections.length">Tout est coché pour la semaine.</p>
    </section>

    <component
      v-if="tab === 1 || sheet === 'swap'"
      :is="sheet === 'swap' ? Sheet : 'section'"
      :title="sheet === 'swap' ? 'Remplacer · ' + slots[slot] : undefined"
      @close="close"
    >
      <div class="browse">
        <label class="search"
          ><Search /><input
            v-model="query"
            type="search"
            aria-label="Chercher une recette"
            placeholder="Une recette, un ingrédient…"
        /></label>
        <div class="filters">
          <button v-for="(f, i) in filters" :key="f" :aria-pressed="filter === i" @click="filter = i">
            {{ f }}
          </button>
        </div>
        <div :class="{ catalog: tab === 1 }">
          <div v-for="(m, i) in filtered" :key="m.id" class="mealrow">
            <button class="mini" @click="choose(m.id)">
              <img
                @error="hidePhoto"
                @load="($event.target as HTMLImageElement).style.display = ''"
                :src="picture(m.id)"
                :loading="i < 5 ? 'eager' : 'lazy'"
                alt=""
              />
              <span
                ><b>{{ m.name }}</b
                ><span class="meta"
                  >{{ m.time }} min ·
                  {{ kcal(sheet === 'swap' ? plate(m.id, displayScale).energy : m.energy) }} ·
                  {{ sheet === 'swap' ? plate(m.id, displayScale).protein : m.protein }} g</span
                ></span
              >
            </button>
            <button
              v-if="tab === 1"
              class="ico"
              :aria-pressed="!!data.favorites?.[m.id]"
              :aria-label="'Favori · ' + m.name"
              @click="favorite(m.id)"
            >
              <Heart :fill="data.favorites?.[m.id] ? 'currentColor' : 'none'" />
            </button>
            <button v-else class="ico" :aria-label="'Choisir ' + m.name" @click="choose(m.id)">
              <Plus />
            </button>
          </div>
        </div>
        <p v-if="!filtered.length">
          {{
            filter === 1
              ? 'Aucun favori pour cette sélection. Touche le cœur d’une recette pour la garder.'
              : 'Aucune recette ne correspond.'
          }}
          <button class="link" @click="reset">Tout voir</button>
        </p>
      </div>
    </component>

    <Sheet
      v-if="sheet === 'recipe' || sheet === 'batch'"
      :key="sheet"
      :title="sheet === 'batch' ? 'Préparation groupée' : slot < 0 ? 'Recette' : slots[slot]"
      @close="close"
    >
      <div class="detail">
        <img
          @error="hidePhoto"
          @load="($event.target as HTMLImageElement).style.display = ''"
          class="dish"
          :src="picture(id)"
          :alt="current.name"
        />
        <div class="between">
          <h2>{{ current.name }}</h2>
          <button
            class="ico"
            :aria-pressed="!!data.favorites?.[id]"
            aria-label="Recette favorite"
            @click="favorite(id)"
          >
            <Heart :fill="data.favorites?.[id] ? 'currentColor' : 'none'" />
          </button>
        </div>
        <p class="note" v-if="sheet !== 'batch'">
          {{ current.time }} min · ≈ {{ recipePlate.protein }} g de protéines et
          {{ kcal(recipePlate.energy) }} par portion
        </p>
        <p class="note" v-if="displayScale !== 100 && sheet !== 'batch'">
          Quantités ajustées à {{ displayScale }} % de la recette pour les ingrédients pesés.
        </p>
        <template v-if="sheet === 'batch' && tomorrow">
          <p>
            {{ portions(today[2].qty) }} pour ce soir et {{ portions(tomorrow.qty) }} pour demain midi.
            <template v-if="displayScale !== (tomorrow.scale ?? 100)"
              >Les tailles diffèrent. Suis les quantités de chaque fiche pour répartir les
              parts.</template
            >
          </p>
          <template v-if="!batchReady">
            <p>
              Cette préparation remplacera « {{ meals[tomorrow.id].name }} » au déjeuner du
              {{ date(foodIndex + 1).replace(/\.$/, '') }}. Les achats seront recalculés.
            </p>
            <button class="confirm" @click="planTomorrow">Remplacer le déjeuner de demain</button>
          </template>
          <p v-else class="link">Prévu pour les deux repas. Les courses sont à jour.</p>
          <p class="note">
            Réserve la part de demain dans une boîte propre. Refroidis-la rapidement et place-la au
            réfrigérateur sans attendre. Garde-la au froid pendant le transport.
          </p>
          <h3>Pour {{ portions(qty) }}</h3>
        </template>
        <template v-else>
          <div class="between stepper">
            <b>{{ portions(qty) }}</b>
            <button
              class="ico"
              :disabled="qty <= 1"
              aria-label="Retirer une portion"
              @click="changeQty(-1)"
            >
              <Minus />
            </button>
            <button
              class="ico"
              :disabled="qty >= 12"
              aria-label="Ajouter une portion"
              @click="changeQty(1)"
            >
              <Plus />
            </button>
          </div>
          <p class="note" aria-live="polite">
            ≈ {{ qty * recipePlate.protein }} g au total{{ slot < 0 ? '' : ' · Courses mises à jour' }}
          </p>
          <div v-if="slot >= 0" class="actions">
            <button @click="swap(slot)"><ArrowLeftRight />Remplacer</button>
            <button @click="record(slot)">
              <component :is="eaten(slot) ? Check : Utensils" />{{ logLabel(slot) }}
            </button>
          </div>
          <template v-else>
            <h3>Au menu du {{ date(foodIndex) }}</h3>
            <button
              v-for="s in [0, 1, 2, 3].filter((i) => eligible(id, i))"
              :key="s"
              class="line"
              @click="assign(s)"
            >
              Choisir pour {{ ['le petit déjeuner', 'le déjeuner', 'le dîner', 'la collation'][s]
              }}<Plus />
            </button>
          </template>
          <button
            v-if="slot === 3"
            class="link"
            @click="
              () => {
                update(id, 0)
                close()
              }
            "
          >
            Retirer cette collation du menu
          </button>
        </template>
        <h3>Ingrédients</h3>
        <div v-for="{ name, n, u } in lines" :key="name" class="ingredient">
          <span>{{ name }}</span><b>{{ amount(n, u) }}</b>
        </div>
        <h3>Préparation</h3>
        <ol>
          <li v-for="step in steps" :key="step">{{ step }}</li>
        </ol>
        <h3>Pour varier</h3>
        <p>{{ current.alternative }}</p>
        <p class="note">
          Les calculs et les courses portent sur la recette d’origine. Vérifie les allergènes de chaque
          produit.
        </p>
      </div>
    </Sheet>

    <Sheet v-if="sheet === 'record'" title="Repas consommé" @close="close">
      <div class="detail">
        <p>{{ slots[slot] }} · {{ date(foodIndex) }}</p>
        <label
          >Plat consommé
          <select v-model="id">
            <option v-for="m in meals.filter((x) => eligible(x.id, slot))" :key="m.id" :value="m.id">
              {{ m.name }}
            </option>
          </select>
        </label>
        <div class="between stepper">
          <b>{{ portions(eatenQty) }}</b>
          <button
            class="ico"
            :disabled="eatenQty <= 1"
            aria-label="Une portion de moins"
            @click="eatenQty--"
          >
            <Minus />
          </button>
          <button
            class="ico"
            :disabled="eatenQty >= 12"
            aria-label="Une portion de plus"
            @click="eatenQty++"
          >
            <Plus />
          </button>
        </div>
        <label
          >Taille de l’assiette
          <select v-model="consumedScale">
            <option v-for="pct in scales" :key="pct" :value="pct">
              {{ pct }} %
              {{ pct === 100 ? '· Recette de base' : pct === displayScale ? '· Assiette prévue' : '' }}
            </option>
          </select>
        </label>
        <p>
          ≈ {{ eatenQty * plate(id, consumedScale).protein }} g de protéines ·
          {{ kcal(eatenQty * plate(id, consumedScale).energy) }}
        </p>
        <button class="confirm" @click="log()">Enregistrer</button>
        <button v-if="eaten(slot)" class="line" @click="log(true)">Retirer du journal<Minus /></button>
      </div>
    </Sheet>

    <Sheet v-if="sheet === 'calendar'" title="Calendrier des repas" @close="close">
      <form class="detail planning" @submit.prevent="saveCalendar">
        <small class="eyebrow">Plan nutrition</small>
        <p class="note">Les dates des repas peuvent différer de celles des entraînements.</p>
        <label
          >Date de début
          <input
            type="date"
            required
            min="0001-01-01"
            max="9999-12-31"
            v-model="draftStart"
            @change="fitDate"
            :disabled="locked"
          />
        </label>
        <p v-if="locked" class="note">
          Le début est fixe pour conserver les dates des repas enregistrés. La durée doit couvrir ces
          repas.
        </p>
        <label
          >Durée
          <select v-model.number="draftWeeks" @change="fitDate">
            <option v-for="n in 8" :key="n" :value="n" :disabled="n < minimumWeeks">
              {{ n }} semaine{{ n > 1 ? 's' : '' }}
            </option>
          </select>
        </label>
        <div v-if="preview" class="between period" aria-live="polite">
          Dernier jour <b>{{ civil(preview.end) }}</b>
        </div>
        <p v-else role="alert">Choisis une date valide.</p>
        <p class="note" v-if="draftWeeks < calendar.weeks">
          Les menus et les achats des semaines retirées seront masqués. Prolonge la période pour les
          retrouver.
        </p>
        <label
          >Jour à afficher
          <input type="date" v-model="draftDate" :min="preview?.start" :max="preview?.end" required />
        </label>
        <button
          v-if="preview && (now ?? localISO()) >= preview.start && (now ?? localISO()) <= preview.end"
          type="button"
          class="link"
          @click="draftDate = now ?? localISO()"
        >
          Aujourd’hui
        </button>
        <p class="note" v-if="preview && !draftValid">
          Choisis une date entre le {{ civil(preview.start) }} et le {{ civil(preview.end) }}.
        </p>
        <button class="confirm" type="submit" :disabled="!draftValid">Valider le calendrier</button>
      </form>
    </Sheet>
    <Sheet v-if="sheet === 'review' && review" title="Bilan de la semaine" @close="close">
      <div class="detail">
        <small class="eyebrow">Semaine {{ w + 1 }} · {{ date(w * 7) }} – {{ date(w * 7 + 6) }}</small>
        <div class="summary">
          <span
            >Repas notés<b>{{ review.meals }}</b></span
          >
          <span
            >Jours complets<b>{{ review.complete }} / 7</b></span
          >
        </div>
        <h3>Moyennes par jour</h3>
        <div class="amounts"><span>Par personne</span><b>Énergie</b><b>Protéines</b></div>
        <div class="amounts">
          <span>Menu prévu</span><b>{{ kcal(review.planned.energy) }}</b
          ><b>{{ review.planned.protein }} g</b>
        </div>
        <div class="amounts selected">
          <span>Journal</span><b>{{ review.eaten ? kcal(review.eaten.energy) : '—' }}</b
          ><b>{{ review.eaten ? review.eaten.protein + ' g' : '—' }}</b>
        </div>
        <p class="note">
          Le menu couvre sept jours. La moyenne du journal utilise uniquement les journées où chaque
          repas prévu a été noté.
        </p>
        <button
          class="line"
          v-for="row in review.days"
          :key="row.day"
          @click="
            () => {
              visit(row.day)
              close()
            }
          "
        >
          <span>{{ date(row.day, true) }}</span><span class="reviewNote">{{
            row.complete ? 'Complet' : row.entries.length ? row.entries.length + ' repas' : '—'
          }}</span
          ><ChevronRight />
        </button>
      </div>
    </Sheet>
    <Sheet v-if="sheet === 'personal'" title="Mon assiette" @close="close">
      <div class="detail custom">
        <template v-if="reference">
          <small class="eyebrow">{{ date(foodIndex) }} · {{ reference.label }}</small>
          <div class="summary">
            <span
              >Repère énergétique<b>{{ referenceLabel }} <em>kcal</em></b></span
            >
            <span
              >Protéines<b>{{ reference.min }}–{{ reference.max }} <em>g</em></b></span
            >
          </div>
          <p v-if="!reference.energy" class="note">
            Ces deux estimations encadrent tes besoins. Pour ajuster les portions, renseigne « Sexe pour
            le calcul énergétique » dans ton profil.
          </p>
          <p v-else-if="reference.energy !== reference.maintenance" class="note">
            Le maintien est estimé à {{ kcal(reference.maintenance!) }}. Ton repère est légèrement
            réduit, sans échéance.
          </p>
          <template v-if="nextMenu && adjustment">
            <div class="amounts"><span>Par personne</span><b>Énergie</b><b>Protéines</b></div>
            <div class="amounts">
              <span>Menu actuel</span><b>{{ kcal(energy(mine)) }}</b
              ><b>{{ protein(mine) }} g</b>
            </div>
            <div v-if="differences" class="amounts selected">
              <span>Proposition</span><b>{{ kcal(energy(nextMenu)) }}</b
              ><b>{{ protein(nextMenu) }} g</b>
            </div>
            <p v-else>Ce menu est déjà au plus proche de la proposition.</p>
            <template v-for="(x, i) in adjustment" :key="i">
              <div v-if="x.qty" class="preview">
                <img :src="picture(x.id)" alt="" />
                <div>
                  <small>{{ slots[i] }}</small><b>{{ meals[x.id].name }}</b>
                </div>
                <strong>{{ x.scale }} %</strong>
              </div>
            </template>
            <p class="note">
              100 % correspond à la recette d’origine. Les quantités en g et ml changent. Les œufs et
              les fruits restent entiers.
            </p>
            <p
              v-if="protein(nextMenu) < reference.min || protein(nextMenu) > reference.max"
              class="note"
            >
              Les protéines restent
              {{ protein(nextMenu) < reference.min ? 'en dessous' : 'au-dessus' }} de la plage visée. Tu
              peux aussi remplacer un plat.
            </p>
            <button v-if="differences" class="confirm" @click="apply()">
              Ajuster le menu et les courses
            </button>
          </template>
          <p v-else-if="logged.length">
            Un repas a déjà été enregistré. Pour garder cette journée intacte, essaie les ajustements
            sur un jour sans repas noté.
          </p>
          <p v-else-if="reference.energy">
            Ces plats ne permettent pas d’approcher tes besoins avec les tailles de portions proposées.
            Essaie de remplacer un plat ou de modifier la collation.
          </p>
        </template>
        <p v-else>
          Vérifie tes mesures et ton activité dans le profil. Le calcul est réservé aux adultes de 19 à
          64 ans dans les limites prévues. Tu peux toujours choisir tes recettes et tes portions.
        </p>
        <button v-if="reference?.energy" class="line" @click="selectWeek">
          Ajuster plusieurs jours <ArrowUpRight />
        </button>
        <button v-if="active && !logged.length" class="link" @click="apply(true)">
          Rétablir les quantités de base
        </button>
        <p v-if="reference" class="note">
          Calcul pour {{ profile.age }} ans, {{ profile.height }} cm et
          {{ reference.weight.toLocaleString('fr-FR') }} kg ({{
            reference.measuredDate ? 'pesée du ' + civil(reference.measuredDate) : 'poids de départ'
          }}).
        </p>
        <p class="note">
          Repères quotidiens indicatifs pour adultes sportifs en bonne santé. Adapte les repas à ta faim
          et à ta récupération. En cas de grossesse, d’allaitement, de trouble alimentaire ou de
          maladie, demande un avis professionnel avant tout ajustement.
        </p>
        <button class="line" @click="sheet = 'advice'">Méthode et sources <ArrowUpRight /></button>
      </div>
    </Sheet>
    <Sheet v-if="sheet === 'week'" title="Ma semaine" @close="close">
      <div class="detail">
        <small class="eyebrow">Semaine {{ w + 1 }} · {{ date(w * 7) }} – {{ date(w * 7 + 6) }}</small>
        <p>Choisis les jours à ajuster. Énergie et protéines estimées par personne après ajustement.</p>
        <label v-for="o in options" :key="o.date" class="tick weekdays" :class="{ fixed: o.reason }">
          <input type="checkbox" v-model="selectedDays" :value="o.date" :disabled="!!o.reason" />
          <span>{{ date(o.date) }}</span>
          <b v-if="o.suggestion && !o.reason"
            >{{ kcal(energy(personalMenu(o.suggestion))) }} ·
            {{ protein(personalMenu(o.suggestion)) }} g</b
          >
          <b v-else>{{ o.reason }}</b>
        </label>
        <p class="note">
          Les recettes et le nombre de convives restent identiques. Les achats dont la quantité change
          seront décochés.
        </p>
        <p class="note" v-if="options.some((x) => x.reason === 'À composer')">
          Pour un jour « À composer », vérifie ton profil ou remplace un plat pour te rapprocher des
          repères.
        </p>
        <button class="confirm" :disabled="!selectedDays.length" @click="applyWeek">
          {{
            selectedDays.length
              ? 'Ajuster ' +
                selectedDays.length +
                ' jour' +
                (selectedDays.length > 1 ? 's' : '') +
                ' et voir les courses'
              : 'Aucun jour sélectionné'
          }}
        </button>
        <button class="line" @click="sheet = 'personal'">Retour à mon assiette <ChevronLeft /></button>
      </div>
    </Sheet>
    <Sheet v-if="sheet === 'advice'" title="Autour de la séance" @close="close">
      <div class="detail">
        <h3>Avant de bouger</h3>
        <p>
          Si le dernier repas est loin et que tu as faim, choisis une collation familière et facile à
          digérer, par exemple une banane. Garde de l’eau à portée de main avant, pendant et après
          l’effort.
        </p>
        <h3>Au retour</h3>
        <p>
          Associe des glucides à des protéines, par exemple du pain complet et des œufs ou du riz et des
          lentilles. Ajuste les quantités selon ta faim et la séance.
        </p>
        <a
          href="https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/exercise/art-20045506"
          target="_blank"
          rel="noreferrer"
          >Mayo Clinic · 21 décembre 2023</a
        >
        <h3>Whey et créatine</h3>
        <p>
          Ces compléments sont facultatifs. La whey apporte des protéines du lait, également disponibles
          dans les laitages. La créatine monohydrate peut aider lors d’efforts courts et intenses
          répétés. Elle peut aussi faire monter le poids par rétention d’eau.
        </p>
        <p>
          Évite de cumuler les compléments. Demande conseil à un professionnel de santé avant toute
          prise, en particulier en cas de traitement ou de problème rénal.
        </p>
        <a
          href="https://www.anses.fr/fr/actualite/complements-alimentaires-aliments-enrichis-sportifs-consommations-risque"
          target="_blank"
          rel="noreferrer"
          >Anses · 17 juillet 2024</a
        >
        <a
          href="https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-Consumer/"
          target="_blank"
          rel="noreferrer"
          >NIH · 22 mars 2021</a
        >
        <h3>Comment lire les estimations</h3>
        <p>
          Les protéines sont calculées à partir du poids des ingrédients, arrondies au gramme par
          portion, puis additionnées. Les valeurs varient selon les marques et la taille des fruits. Le
          menu est une suggestion, sans objectif calorique imposé.
        </p>
        <p>
          Le calcul utilise les équations de Santé Canada pour adultes avec ton âge, ton poids, ta
          taille, ton activité habituelle et la formule choisie dans le profil. L’activité inclut le
          sport. Les calories des séances ne sont pas ajoutées une seconde fois. Les protéines sont
          estimées en g par kg et par jour. Pour l’équilibre, compte 1,2 à 1,6, pour l’endurance 1,2 à
          1,7, pour la force 1,5 à 1,9 et pour la perte de masse grasse 1,4 à 1,8. Ce sont les choix
          d’Élan dans la fourchette sportive du NIH. En cas d’objectif de perte avec un repère de poids
          inférieur et un IMC d’au moins 25, la suggestion peut diminuer de 5 % au plus avant arrondi,
          sans dépasser 150 kcal de réduction.
        </p>
        <a
          href="https://www.canada.ca/fr/sante-canada/services/aliments-nutrition/saine-alimentation/apports-nutritionnels-reference/tableaux/equations-servant-estimer-besoin-energetique.html"
          target="_blank"
          rel="noreferrer"
          >Santé Canada · 19 novembre 2025</a
        >
        <a
          href="https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/"
          target="_blank"
          rel="noreferrer"
          >NIH · 1er avril 2024</a
        >
        <p>
          Les calories des plats sont calculées à partir des valeurs Ciqual et de l’étiquette du skyr.
          Lorsque l’énergie manque dans la table, elle est estimée à partir des nutriments disponibles.
        </p>
        <a
          href="https://www.data.gouv.fr/fr/datasets/table-de-composition-nutritionnelle-des-aliments-ciqual/"
          target="_blank"
          rel="noreferrer"
          >Anses · Ciqual 2020</a
        >
        <a
          href="https://yoplait.fr/nos-marques/skyr/yoplait-skyr-100gx4/"
          target="_blank"
          rel="noreferrer"
          >Skyr nature · étiquette Yoplait</a
        >
      </div>
    </Sheet>
  </div>
</template>
<style scoped>
.food {
  --f-gray: #626460;
  --f-rule: 1px solid #dedfda;
  --f-action: var(--action, #bb321b);
  --f-black: #141516;
  --f-mono: var(--mono);
  color: #151616;
}
.food :is(p, b, h2) {
  overflow-wrap: anywhere;
}
.food :deep(svg) {
  flex: none;
}
.top,
.tabs,
.tabs button,
.dates,
.dates button:not(.calendarLink),
.caption,
.actions,
.actions button,
.line,
.mini,
.mealrow,
.ico,
.heart,
.summary,
.between,
.tick,
.search,
.ingredient,
.batch,
.detail a {
  display: flex;
  align-items: center;
}
.top,
.dates,
.between,
.ingredient,
.summary,
.batch {
  justify-content: space-between;
}
.food button {
  font-weight: 550;
  letter-spacing: -0.018em;
}
.food h1 {
  font-size: clamp(40px, 5vw, 64px);
  letter-spacing: -0.055em;
  font-weight: 600;
  line-height: 1;
}
.food h2 {
  font-size: clamp(23px, 2.4vw, 30px);
  letter-spacing: -0.045em;
  font-weight: 600;
}
.top {
  margin-top: 24px;
  align-items: flex-start;
  gap: 9px;
  flex-direction: column;
  border-bottom: var(--f-rule);
}
.tabs {
  margin: 0;
  width: 100%;
  border: 0;
  gap: 26px;
}
.tabs button {
  min-width: 44px;
  font-size: 16px;
  min-height: 48px;
  color: var(--f-gray);
  border-bottom: 2px solid transparent;
}
.tabs button[aria-pressed='true'] {
  color: var(--f-action);
  border-color: currentColor;
}
.dates {
  margin: 8px -10px 8px 0;
}
.dates b {
  font-weight: 550;
  font-size: clamp(18px, 2vw, 22px);
  letter-spacing: -0.035em;
  margin-right: auto;
}
.dates b:first-letter {
  text-transform: uppercase;
}
.dates .calendarLink {
  display: flex;
  align-items: center;
  min-width: 0;
  width: auto;
  margin-right: auto;
  gap: 12px;
  padding: 4px 0;
  text-align: left;
}
.calendarLink svg {
  color: var(--f-action);
}
.calendarLink b,
.calendarLink small {
  display: block;
}
.calendarLink small {
  font-size: 13px;
  font-weight: 450;
  color: var(--f-gray);
  margin-top: 4px;
}
.planning label {
  display: block;
  margin-top: 18px;
  font-size: 14px;
  font-weight: 550;
}
.planning input {
  display: block;
  margin-top: 6px;
  min-width: 0;
  width: 100%;
  padding: 8px 10px;
  font-size: 16px;
  border: var(--f-rule);
  border-radius: 4px;
  background: white;
}
.period {
  padding: 10px 0;
  border-block: var(--f-rule);
}
.planning .confirm {
  margin-top: 22px;
}
.reviewNote {
  font-size: 13px;
  font-weight: 450;
  margin-left: auto;
  color: var(--f-gray);
}
.line .reviewNote + svg {
  margin-left: 4px;
}
@media (min-width: 780px) {
  .dates .calendarLink {
    margin-right: 20px;
  }
}
@media (max-width: 370px) {
  .dates .calendarLink {
    gap: 7px;
  }
  .calendarLink small {
    font-size: 12px;
  }
}
.dates button:not(.calendarLink),
.ico,
.heart {
  width: 44px;
  min-width: 44px;
  justify-content: center;
}
.dates svg {
  width: 21px;
}
.ico[aria-pressed='true'],
.heart[aria-pressed='true'] {
  color: var(--f-action);
}
.spread {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  gap: 22px;
  grid-template-areas: 'stats' 'feature' 'other';
}
.lead {
  grid-area: feature;
}
.other {
  grid-area: other;
}
.personal {
  grid-area: stats;
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 16px;
  text-align: left;
  width: 100%;
}
.plans {
  display: flex;
  align-items: center;
  justify-content: space-between;
  grid-column: span 2;
  min-height: 31px;
}
.plans small,
.over,
.mini small,
.preview small,
.food .eyebrow,
.columns h3 {
  font: 500 11px/1.35 var(--f-mono);
  text-transform: uppercase;
  letter-spacing: 0.09em;
  color: var(--f-action);
}
.plans small,
.mini small {
  color: var(--f-gray);
}
.modify {
  display: flex;
  gap: 7px;
  align-items: center;
  color: var(--f-action);
  font-size: 14px;
  font-weight: 600;
}
.measure {
  display: flex;
  align-items: flex-start;
  flex-direction: column;
  font-weight: 500;
  gap: 5px;
  font-size: 14px;
  letter-spacing: -0.015em;
}
.measure b {
  font-size: clamp(26px, 9cqw, 40px);
  font-weight: 550;
  line-height: 1.04;
  letter-spacing: -0.04em;
  margin-right: 2px;
  font-variant-numeric: tabular-nums;
}
.measure span + span {
  font-size: 13px;
  font-weight: 450;
  color: var(--f-gray);
}
.measure + .measure {
  border-left: var(--f-rule);
  padding-left: 16px;
}
@container (max-width: 332px) {
  .measure {
    font-size: 12px;
  }
  .measure + .measure {
    padding-left: 10px;
  }
  .measure span + span {
    font-size: 12px;
  }
}
.feature {
  position: relative;
}
.cover {
  width: 100%;
  text-align: left;
  display: block;
}
.cover img {
  display: block;
  width: 100%;
  aspect-ratio: 1.53;
  object-fit: cover;
  border-radius: 4px;
}
.cover strong {
  display: flex;
  justify-content: space-between;
  align-items: start;
  gap: 16px;
  font-weight: 600;
  font-size: clamp(29px, 6.8vw, 42px);
  line-height: 1.04;
  letter-spacing: -0.048em;
  text-wrap: balance;
}
.cover strong svg {
  margin-top: 3px;
}
.caption {
  margin: 15px 0 8px;
  justify-content: space-between;
  gap: 8px;
  font-size: 14px;
  font-weight: 450;
  color: var(--f-gray);
}
.heart,
.catalog .ico {
  position: absolute;
  top: 10px;
  right: 10px;
  background: var(--paper);
  border-radius: 3px;
}
.heart svg,
.ico svg {
  width: 20px;
}
.actions {
  gap: 10px;
  margin: 20px 0 8px;
}
.actions button {
  font-size: 15px;
  min-height: 50px;
  flex: 1;
  justify-content: center;
  gap: 8px;
  border-radius: 4px;
  border: 1px solid #c9cac6;
  padding: 6px;
}
.actions button:last-child,
.confirm {
  background: var(--f-black);
  color: white;
  border-color: transparent;
}
.actions button:last-child svg {
  color: var(--hot, #ff5534);
}
.actions svg,
.batch svg,
.line svg {
  width: 18px;
}
.batch {
  width: 100%;
  text-align: left;
  font-size: 15px;
  gap: 8px;
  color: var(--f-action);
}
.spread h2 {
  margin-bottom: 4px;
}
.diary {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 8px;
  margin-top: 30px;
}
.diary span,
.consumed span {
  font-size: 13px;
  color: var(--f-gray);
}
.consumed {
  margin: 12px 0;
}
.consumed b {
  font-weight: 600;
}
.progress {
  display: block;
  background: #e6e6e2;
  height: 4px;
  margin: 12px 0 6px;
}
.progress span {
  display: block;
  height: 100%;
  background: var(--f-action);
}
.mealrow,
.tick,
.line,
.ingredient {
  border-bottom: var(--f-rule);
}
.mini {
  flex: 1;
  text-align: left;
  gap: 14px;
  padding-block: 13px;
}
.mini img {
  width: clamp(72px, 20vw, 96px);
  aspect-ratio: 1.1;
  object-fit: cover;
  border-radius: 3px;
}
.mini b,
.mini small,
.meta {
  display: block;
}
.tick,
.line,
.ingredient {
  font-size: 15px;
  line-height: 1.32;
}
.mini b {
  font-size: clamp(16px, 1.55vw, 20px);
  line-height: 1.13;
  letter-spacing: -0.025em;
  font-weight: 600;
}
.mini small {
  font-size: 10px;
  margin-bottom: 5px;
}
.meta {
  font-weight: 450;
  margin-top: 7px;
  font-size: 13px;
  color: var(--f-gray);
}
.catalog {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px 14px;
  padding-top: 12px;
}
.catalog .mealrow {
  position: relative;
  align-items: start;
  border: none;
}
.catalog .mini {
  display: block;
  padding: 0;
  min-width: 0;
}
.catalog .mini img {
  width: 100%;
  aspect-ratio: 1.1;
  margin-bottom: 10px;
}
.catalog .ico {
  top: 5px;
  right: 5px;
}
.catalog .mini b {
  text-wrap: balance;
}
.catalog .meta {
  font-size: clamp(12px, 3.2vw, 14px);
}
.food h3 {
  margin: 24px 0 8px;
}
.summary {
  padding: 10px 0;
}
.summary span {
  flex: 1;
  display: grid;
  gap: 4px;
  font-size: 14px;
  color: var(--f-gray);
}
.summary span + span {
  border-left: var(--f-rule);
  padding-left: 22px;
}
.summary b {
  color: var(--f-black);
  font-size: 26px;
  letter-spacing: -0.05em;
}
.line {
  width: 100%;
  min-height: 54px;
  text-align: left;
  gap: 8px;
  padding: 8px 0;
}
.line svg:last-child {
  margin-left: auto;
}
.note {
  font-size: 14px;
  color: var(--f-gray);
  margin: 8px 0 12px;
}
.confirm {
  width: 100%;
  min-height: 52px;
  font-weight: 600;
  padding: 10px;
  border-radius: 4px;
}
.detail .dish {
  width: 100%;
  height: clamp(135px, 24dvh, 310px);
  object-fit: cover;
  border-radius: 4px;
  margin-bottom: 12px;
}
.detail h2 {
  font-size: 26px;
}
.ingredient {
  padding: 10px 0;
  gap: 14px;
}
.stepper {
  gap: 8px;
}
.stepper b {
  margin-right: auto;
}
.stepper button {
  border: var(--f-rule);
}
.detail select {
  min-height: 44px;
  height: 46px;
  border: var(--f-rule);
  border-radius: 4px;
  margin: 6px 0 18px;
  font-size: 16px;
  padding: 8px;
  width: 100%;
  background: white;
}
.detail ol {
  padding-left: 24px;
}
.detail li {
  padding-left: 6px;
  margin-bottom: 10px;
}
.detail li::marker {
  font-weight: 600;
  color: var(--f-action);
}
.detail a {
  color: var(--f-action);
  min-height: 44px;
}
.search {
  gap: 8px;
  background: #eeefeb;
  padding: 0 14px;
  border-radius: 4px;
}
.search svg {
  width: 18px;
  color: var(--f-gray);
}
.search input::placeholder {
  color: var(--f-gray);
  opacity: 1;
}
.search input {
  flex: 1;
  min-width: 0;
  background: transparent;
  border: 0;
  font: inherit;
}
.filters {
  display: flex;
  gap: 10px;
  justify-content: space-between;
  overflow-x: auto;
  margin: 8px 0 3px;
  scrollbar-width: thin;
}
.filters button {
  flex: none;
  font-size: 13px;
  white-space: nowrap;
  min-width: 44px;
  color: var(--f-gray);
}
.filters button[aria-pressed='true'] {
  color: var(--f-action);
  text-decoration: underline;
  text-underline-offset: 6px;
}
section > .browse {
  padding-top: 18px;
}
.link {
  color: var(--f-action);
  font-weight: 600;
}
.tick {
  gap: 12px;
  cursor: pointer;
  min-height: 50px;
}
.tick input {
  margin: 0;
  width: 22px;
  accent-color: var(--f-action);
  flex: none;
}
.tick span {
  flex: 1;
}
.weekdays {
  gap: 9px;
  font-size: 14px;
}
.weekdays.fixed {
  color: var(--f-gray);
  cursor: default;
}
.basket-filter {
  position: sticky;
  top: env(safe-area-inset-top);
  background: var(--paper);
  z-index: 1;
  font-size: 14px;
  gap: 8px;
}
.basket-filter span {
  text-align: right;
  font-size: 12px;
  color: var(--f-action);
  font-weight: 600;
  white-space: nowrap;
}
.tick.bought {
  color: var(--f-gray);
  text-decoration: line-through;
}
.shopping {
  padding-top: 16px;
}
.shopping .between b {
  color: var(--f-action);
}
.columns > div {
  break-inside: avoid;
  padding: 1px 0;
}
.preview {
  display: flex;
  align-items: center;
  text-align: left;
  gap: 12px;
  width: 100%;
  margin: 12px 0;
}
.preview small,
.preview b {
  display: block;
}
.preview small {
  font-size: 10px;
  margin-bottom: 4px;
}
.custom .summary {
  padding: 10px 0 18px;
}
.custom em {
  font-size: 0.6em;
  letter-spacing: 0;
  font-style: normal;
  font-weight: 500;
}
.custom .confirm {
  margin-top: 6px;
}
.preview div {
  flex: 1;
}
.preview small {
  color: var(--f-gray);
}
.preview b {
  font-size: 14px;
  letter-spacing: -0.02em;
  line-height: 1.26;
}
.preview img {
  width: 53px;
  height: 53px;
  object-fit: cover;
  border-radius: 3px;
}
.preview strong,
.selected {
  color: var(--f-action);
}
.preview strong {
  font-size: 16px;
}
.custom .summary {
  gap: 7px;
  align-items: start;
}
.custom .summary b {
  font-size: clamp(24px, 6vw, 32px);
  letter-spacing: -0.045em;
  line-height: 1.15;
}
.amounts {
  display: grid;
  grid-template-columns: 1fr 1fr 0.9fr;
  gap: 4px;
  font-size: 14px;
  font-weight: 550;
  line-height: 1.3;
  padding: 9px 0;
  border-bottom: var(--f-rule);
}
.amounts b {
  text-align: right;
  font-weight: 620;
}
.amounts:first-of-type {
  color: var(--f-gray);
}
@media (min-width: 650px) {
  .catalog {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 28px 20px;
  }
  .columns {
    columns: 2;
    column-gap: 44px;
  }
  .search {
    max-width: 500px;
  }
  .filters {
    gap: 24px;
    justify-content: flex-start;
  }
  .filters button {
    font-size: 15px;
  }
}
@media (min-width: 780px) {
  .top {
    margin-top: 40px;
    padding-bottom: 22px;
    flex-direction: row;
    align-items: center;
  }
  .tabs {
    width: auto;
    gap: 30px;
  }
  .spread {
    grid-template-columns: minmax(0, 1.26fr) minmax(0, 1fr);
    grid-template-areas: 'feature stats' 'feature other';
    gap: 32px clamp(36px, 5vw, 80px);
    grid-template-rows: auto 1fr;
  }
  .personal {
    border-top: 2px solid var(--f-black);
    padding-top: 10px;
  }
  .plans {
    margin-bottom: 12px;
  }
  .dates {
    margin: 16px 0;
    justify-content: flex-start;
  }
  .dates b {
    margin-right: 20px;
  }
  .cover img {
    aspect-ratio: 1.38;
  }
  .caption {
    margin: 18px 0 12px;
  }
  .catalog .ico {
    top: 10px;
    right: 10px;
  }
  .catalog .mini img {
    aspect-ratio: 1.2;
  }
  .other .mini {
    padding-block: 16px;
  }
  .other .mini img {
    width: clamp(72px, 7vw, 100px);
  }
  .other .mini b {
    font-size: clamp(16px, 1.46vw, 20px);
  }
  .shopping {
    padding-top: 8px;
  }
}
@media (min-width: 1040px) {
  .catalog {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .columns {
    columns: 3;
  }
  .measure + .measure {
    padding-left: 28px;
  }
  .measure {
    font-size: 16px;
  }
  .measure span + span {
    font-size: 14px;
  }
}
@media (max-width: 370px) {
  .caption,
  .batch {
    font-size: 13px;
  }
  .measure span + span {
    font-size: 12px;
  }
  .personal {
    column-gap: 8px;
  }
  .measure + .measure {
    padding-left: 10px;
  }
  .tabs {
    gap: 22px;
  }
  .mini {
    gap: 10px;
  }
  .actions button,
  .basket-filter {
    font-size: 14px;
  }
  .mini img {
    width: 66px;
  }
  .catalog {
    grid-template-columns: minmax(0, 1fr);
  }
  .catalog .mini img {
    aspect-ratio: 1.6;
  }
}
@media (hover: hover) {
  .food button:not(:disabled):hover:not(.confirm, .actions button:last-child) {
    color: var(--f-action);
  }
  .personal:hover .modify {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .actions button:last-child:hover,
  .confirm:hover {
    background: #323331;
  }
}
.cover img {
  border-radius: 18px;
}
.heart {
  border-radius: 50%;
  background: #fafdfed9;
  backdrop-filter: var(--frost);
}
.actions button,
.planning input,
.planning select,
.confirm {
  border-radius: 14px;
}
@media (max-width: 600px) {
  .dates .calendarLink {
    gap: 9px;
  }
  .calendarLink svg {
    flex-shrink: 0;
  }
  .cover img {
    aspect-ratio: 1.75;
  }
}
</style>
