<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ArrowLeft, ArrowRight, Check, CalendarDays, Utensils } from './icons'
import { levels, newCycle, localISO, fmt, type Cycle } from './data'
import { validFoodDate } from './food'
import { plan, suggestedLevel, validAssessment, type Assessment } from './sport'
import { moves } from './moves'
import { objectives } from './coach'

const props = defineProps<{
  mode: 'signup' | 'edit' | 'renew'
  objective: Assessment['objective']
  cycle?: Cycle
  busy?: boolean
  problem?: string
}>()
const emit = defineEmits<{ save: [cycle: Cycle]; cancel: [] }>()
const title = ref<HTMLElement>()
const calendar = ref(false)
const answers = reactive<Partial<Assessment>>({
  ...props.cycle?.assessment,
  objective: props.objective,
})
const groups = [
  {
    key: 'frequency',
    title: 'Combien de séances fais-tu par semaine ?',
    choices: ['Aucune', 'Une', 'Deux ou plus'],
  },
  {
    key: 'push',
    title: 'Combien de pompes au sol fais-tu de suite ?',
    choices: ['Aucune', '1 à 5', '6 ou plus'],
  },
  {
    key: 'stamina',
    title: 'Tu marches d’un bon pas sans gêne pendant…',
    choices: ['Moins de 10 min', '10 à 30 min', 'Plus de 30 min'],
  },
] as const
const preview = computed(() => {
  if (!validAssessment(answers)) return
  const level = suggestedLevel(answers)
  const session = plan(0, level, 'A', answers)
  return {
    level: levels[level],
    session,
    minutes: session.steps.reduce((sum, step) => sum + step.seconds, 0) / 60,
    exercises: session.steps
      .filter((step) => step.mode === 'strength')
      .slice(0, 2)
      .map((step) => step.items[0]),
  }
})
const editing = props.mode === 'edit' ? props.cycle : undefined
const start = ref(editing?.start ?? localISO())
const weeks = ref(props.cycle?.weeks ?? 8)
const mealStart = ref(editing?.food.start ?? start.value)
const mealWeeks = ref(props.cycle?.food.weeks ?? weeks.value)
const linked = ref(mealStart.value === start.value && mealWeeks.value === weeks.value)
const mealDate = computed(() => (linked.value ? start.value : mealStart.value))
const mealDuration = computed(() => (linked.value ? weeks.value : mealWeeks.value))
const range = (d: string, w: number) => {
  if (!validFoodDate(d)) return 'Choisis une date de départ.'
  const date = (offset: number) => fmt(d, offset, { day: 'numeric', month: 'long', year: 'numeric' })
  return 'Du ' + date(0) + ' au ' + date(7 * w - 1)
}
let independentDates = !linked.value
function toggleLink() {
  if (linked.value && !independentDates) {
    independentDates = true
    mealStart.value = start.value
    mealWeeks.value = weeks.value
  }
  linked.value = !linked.value
}
async function focusTitle() {
  await nextTick()
  const el = title.value
  if (!el) return
  const dialog = el.closest('dialog')
  if (dialog) dialog.scrollTop = 0
  else window.scrollTo(0, 0)
  el.focus({ preventScroll: true })
}
onMounted(focusTitle)
function back() {
  if (!calendar.value) return emit('cancel')
  calendar.value = false
  focusTitle()
}
function submit() {
  if (props.busy || !validAssessment(answers)) return
  if (!calendar.value) {
    calendar.value = true
    focusTitle()
    return
  }
  if (!validFoodDate(start.value) || !validFoodDate(mealDate.value)) return
  const cycle = newCycle(start.value, weeks.value, { ...answers })
  cycle.food.start = mealDate.value
  cycle.food.weeks = mealDuration.value
  emit('save', cycle)
}
</script>
<template>
  <form class="setup form" @submit.prevent="submit">
    <div class="steps">
      <button type="button" class="return" :disabled="busy" @click="back">
        <ArrowLeft :size="17" />
        {{ calendar ? 'Mes réponses' : mode === 'signup' ? 'Mon profil' : 'Réglages' }}
      </button>
      <span>{{ calendar ? '02' : '01' }} / 02</span>
    </div>
    <h2 tabindex="-1" ref="title">{{ calendar ? 'Ton calendrier' : 'Ton point de départ' }}</h2>
    <template v-if="!calendar">
      <p>Estime tes capacités actuelles, sans faire de test.</p>
      <div class="assessment">
        <label
          >Mon objectif
          <select v-model="answers.objective" required>
            <option v-for="(label, id) in objectives" :key="id" :value="id">{{ label }}</option>
          </select>
        </label>
        <fieldset v-for="group in groups" :key="group.key">
          <legend>{{ group.title }}</legend>
          <div class="choices">
            <button
              type="button"
              v-for="(choice, i) in group.choices"
              :key="choice"
              :aria-pressed="answers[group.key] === i"
              @click="answers[group.key] = i as 0 | 1 | 2"
            >
              {{ choice }}
            </button>
          </div>
        </fieldset>
        <fieldset>
          <legend>Tu as une kettlebell de 8 kg ?</legend>
          <div class="choices">
            <button
              type="button"
              :aria-pressed="answers.weight === false"
              @click="answers.weight = false"
            >
              Sans matériel
            </button>
            <button
              type="button"
              :aria-pressed="answers.weight === true"
              @click="answers.weight = true"
            >
              Oui, 8 kg
            </button>
          </div>
        </fieldset>
      </div>
    </template>
    <template v-else>
      <p>Choisis ton premier jour. Les repas peuvent commencer à une autre date.</p>
      <section>
        <h3><CalendarDays :size="20" /> Entraînement</h3>
        <div class="dates">
          <label
            >Premier jour<input type="date" min="2000-01-01" max="2099-12-31" required v-model="start"
          /></label>
          <label
            >Durée du cycle<select v-model="weeks">
              <option v-for="n in 8" :key="n" :value="n">{{ n }} semaine{{ n > 1 ? 's' : '' }}</option>
            </select></label
          >
        </div>
        <p>{{ range(start, weeks) }}</p>
      </section>
      <section>
        <h3><Utensils :size="20" /> Repas</h3>
        <button type="button" role="switch" class="toggle" :aria-checked="linked" @click="toggleLink">
          Suivre les dates de l’entraînement<span><Check v-if="linked" :size="15" /></span>
        </button>
        <div v-if="!linked" class="dates">
          <label
            >Premier repas<input
              type="date"
              min="2000-01-01"
              max="2099-12-31"
              required
              v-model="mealStart"
          /></label>
          <label
            >Durée des menus<select v-model="mealWeeks">
              <option v-for="n in 8" :key="n" :value="n">{{ n }} semaine{{ n > 1 ? 's' : '' }}</option>
            </select></label
          >
        </div>
        <p>{{ range(mealDate, mealDuration) }}</p>
      </section>
    </template>
    <div v-if="preview" class="preview glass-stage" aria-live="polite">
      <div class="previewHead">
        <span>{{
          editing && editing.kinds[0] !== 'A' ? 'Exemple de séance' : 'Première séance'
        }}</span><span>{{ preview.level }}</span>
      </div>
      <div class="session">
        <strong>{{ preview.session.title }}</strong>
        <span>{{ preview.minutes }} min · {{ preview.session.effort }}/10</span>
      </div>
      <div class="exercise" v-for="item in preview.exercises" :key="item.id">
        <span>{{ moves[item.id]?.name }}</span><span>{{ item.dose }}</span>
      </div>
    </div>
    <p class="archive" v-if="mode === 'renew' && calendar">
      Ton cycle actuel sera archivé avec ses dates, ses bilans et ses repas. Retrouve tes séances dans
      Suivi et tes favoris dans Nutrition.
    </p>
    <p role="alert" class="error" v-if="problem">{{ problem }}</p>
    <button class="primary" :disabled="busy || !preview">
      {{
        busy
          ? 'Enregistrement…'
          : !calendar
            ? 'Choisir mes dates'
            : mode === 'signup'
              ? 'Ouvrir mon programme'
              : mode === 'renew'
                ? 'Archiver et créer le cycle'
                : 'Mettre à jour mon programme'
      }}
      <ArrowRight :size="19" />
    </button>
  </form>
</template>
<style scoped>
.setup {
  --deep: #081219;
  --ice: #65e9ff;
  color: var(--ink);
  min-width: 0;
}
.steps,
.return,
.toggle,
.previewHead,
.session,
.exercise,
h3 {
  display: flex;
  align-items: center;
  gap: 8px;
}
.steps,
.toggle,
.previewHead,
.session,
.exercise {
  justify-content: space-between;
}
.steps > span,
.previewHead {
  font: 530 11px/1.35 var(--mono);
  letter-spacing: 0.07em;
  text-transform: uppercase;
}
.steps > span,
.setup p {
  color: var(--gray);
}
.return {
  font-size: 14px;
  font-weight: 550;
  color: var(--action);
}
.setup h2 {
  margin-top: 5px;
  font-weight: 595;
  font-size: clamp(29px, 4vw, 41px);
  line-height: 1.04;
  letter-spacing: -0.043em;
  outline: 0;
}
.setup p {
  font-size: 15px;
  line-height: 1.43;
  margin: 10px 0 18px;
}
.setup p.error {
  color: #b82b1d;
}
.assessment label,
.setup legend,
.dates label {
  font-weight: 585;
  font-size: 15px;
  letter-spacing: -0.01em;
}
.setup fieldset {
  border: 0;
  margin: 0 0 16px;
  padding: 0;
  min-width: 0;
}
.setup legend {
  padding: 0;
  margin: 0 0 6px;
  line-height: 1.3;
}
.setup .assessment label {
  margin-bottom: 16px;
}
.setup select,
.setup input {
  background: #fff;
  font-weight: 490;
  min-width: 0;
  max-width: 100%;
  width: 100%;
  height: 47px;
  padding: 8px;
}
.choices {
  display: flex;
  gap: 5px;
}
.choices button {
  border-radius: 8px;
  flex: 1;
  padding: 8px 4px;
  background: var(--glass-ice);
  box-shadow: var(--ice-rim);
  color: #344448;
  font-size: 14px;
  font-weight: 525;
  letter-spacing: -0.012em;
}
.choices button[aria-pressed='true'] {
  background: var(--glass-ink);
  color: #aff5ff;
  box-shadow: var(--glass-rim);
}
.setup section {
  border-top: 1px solid var(--line);
  padding: 18px 0;
}
.setup h3 {
  font-weight: 610;
  font-size: 20px;
  letter-spacing: -0.02em;
  margin: 0 0 12px;
}
.setup section p {
  margin: 8px 0 0;
  font-size: 14px;
}
.dates {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
  gap: 10px;
}
.dates label {
  margin-bottom: 0;
  font-size: 14px;
}
.toggle {
  width: 100%;
  text-align: left;
  font-size: 15px;
  font-weight: 500;
  margin: -5px 0 6px;
}
.toggle span {
  min-width: 42px;
  height: 25px;
  padding: 4px;
  border-radius: 15px;
  background: #d3d9d9;
  display: flex;
  align-items: center;
}
.toggle span:after {
  content: '';
  width: 17px;
  height: 17px;
  background: #fff;
  border-radius: 50%;
}
.toggle[aria-checked='true'] span {
  color: var(--ice);
  background: var(--deep);
  justify-content: space-between;
}
.preview {
  border-radius: 19px;
  --light: 88% 12%;
  color: white;
  padding: 17px;
  margin: 8px 0 16px;
}
.previewHead {
  color: var(--ice);
}
.session {
  align-items: baseline;
  margin: 8px 0 9px;
  flex-wrap: wrap;
}
.session strong {
  font-size: 24px;
  line-height: 1.1;
  font-weight: 565;
  letter-spacing: -0.04em;
}
.session span {
  color: #d1dce0;
  font-size: 14px;
}
.exercise {
  font-size: 14px;
  line-height: 1.25;
  border-top: 1px solid #ffffff27;
  padding: 8px 0;
}
.exercise:last-child {
  padding-bottom: 0;
}
.exercise span:last-child {
  text-align: right;
  color: #c3d2db;
}
.setup .primary {
  background: var(--deep);
  color: white;
}
.setup .primary svg {
  color: var(--ice);
}
@media (max-width: 390px) {
  .choices button {
    font-size: 13px;
  }
  .dates {
    grid-template-columns: 1fr;
    gap: 12px;
  }
  .preview {
    padding: 16px;
  }
}
</style>
