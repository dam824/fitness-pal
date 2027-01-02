<script setup lang="ts">
import Mark from './Mark.vue'
import { onMounted, onBeforeUnmount, computed, ref, watch, defineAsyncComponent } from 'vue'
import {
  ChevronRight,
  ArrowRight,
  Play,
  WifiOff,
  Settings2,
  House,
  CalendarDays,
  Sprint,
  Utensils,
  Analytics,
} from './icons'
import Home from './Home.vue'
import Demo from './Demo.vue'
import Player from './Player.vue'
import Sheet from './Sheet.vue'
import {
  db,
  cycle,
  session as s,
  level,
  day,
  today,
  now,
  requestedDate,
  run,
  gesture,
  gesturePlay,
  fresh,
  stop,
  saveRun,
  go,
  sheet,
  page,
  error,
  notice,
  begin,
  edit,
  draft,
  entry,
} from './store'
import { levels, historyRows, clamp, short } from './data'
import { status, conflict, resolve, syncError } from './account'
import { phaseImage, moves } from './moves'
const pages = [
  { label: 'Aujourd’hui', icon: House },
  { label: 'Programme', icon: CalendarDays },
  { label: 'Mouvements', icon: Sprint },
  { label: 'Nutrition', icon: Utensils },
  { label: 'Suivi', icon: Analytics },
] as const
const components = [
  Home,
  defineAsyncComponent(() => import('./Program.vue')),
  defineAsyncComponent(() => import('./Library.vue')),
  defineAsyncComponent(() => import('./Nutrition.vue')),
  defineAsyncComponent(() => import('./Tracking.vue')),
  defineAsyncComponent(() => import('./Journal.vue')),
  defineAsyncComponent(() => import('./Settings.vue')),
]
// Les liens profonds ne remplacent jamais un chrono, une fiche ou une saisie en cours.
function followLink() {
  if (
    run.value ||
    draft.value ||
    sheet.value ||
    gesture.value ||
    document.querySelector('dialog[open]')
  )
    return
  const [target, id] = location.hash.slice(1).split('/')
  if (target === 'depart') sheet.value = 'setup'
  else if (target === 'mouvements') {
    go(2)
    if (id && Object.hasOwn(moves, id)) {
      gesturePlay.value = true
      gesture.value = id
    }
  } else if (target === 'nutrition') go(3)
  else if (target === 'suivi') go(4)
  else return
  history.replaceState(history.state, '', location.pathname + location.search)
}
onMounted(() => {
  followLink()
  window.addEventListener('hashchange', followLink)
})
onBeforeUnmount(() => window.removeEventListener('hashchange', followLink))
const last = computed(() =>
  historyRows(db.value).find(
    (r) =>
      r.log.done &&
      'ABCX'.includes(r.log.kind) &&
      (r.index < db.value.cycles.length - 1 || r.log.day < day.value),
  ),
)
const reason = computed(() => {
  const l = last.value?.log
  if (!l || !s.value.wod.length || level.value === 0) return ''
  const why =
    l.pain || l.after === 'worse'
      ? 'tu as signalé une gêne'
      : l.after === 'tired'
        ? 'tu as noté de la fatigue'
        : l.rpe && l.rpe >= 9
          ? 'tu as noté un effort de ' + l.rpe + '/10'
          : l.feel && l.feel <= 2
            ? 'tu as signalé une séance difficile'
            : ''
  return why
    ? 'Le ' + short(last.value!.start, l.day) + ', ' + why + '. Si la gêne a disparu, essaie Allégé.'
    : ''
})
const adapt = ref(true)
const offline = ref(!navigator.onLine)
window.addEventListener('offline', () => (offline.value = true))
window.addEventListener('online', () => (offline.value = false))
watch(sheet, () => (adapt.value = true))
watch(
  s,
  (session) => {
    const ids = new Set(session.steps.flatMap((st) => st.items.map((it) => it.id)))
    for (const id of ids)
      for (const i in moves[id]?.phases) {
        const img = new Image()
        img.src = phaseImage(id, +i)
      }
  },
  { immediate: true },
)
</script>
<template>
  <div v-if="error" class="alert" role="alert">{{ error }}</div>
  <Player
    v-if="run"
    :run
    :sound="db.sound"
    :fresh
    @sound="db.sound = !db.sound"
    @save="saveRun"
    @finish="stop"
    @discard="stop()"
  />
  <template v-else>
    <header class="mast">
      <div class="wrap head">
        <button class="brand" aria-label="Élan, accueil" @click="go(0, clamp(today, cycle))">
          <Mark />
        </button>
        <nav aria-label="Navigation principale" :style="{ '--tabs': pages.length }">
          <span
            v-if="page < pages.length"
            class="nav-lens"
            aria-hidden="true"
            :style="{ '--position': page }"
          />
          <button
            v-for="({ label, icon }, i) in pages"
            :key="label"
            :aria-label="label"
            :title="label"
            :aria-current="page === i ? 'page' : undefined"
            @click="go(i, i === 0 ? clamp(today, cycle) : day)"
          >
            <component :is="icon" />
            <span>{{ label }}</span>
          </button>
        </nav>
        <button
          class="profile"
          :title="db.name"
          aria-label="Profil et réglages"
          @click="sheet = 'settings'"
        >
          <WifiOff v-if="offline" :size="18" /><Settings2 v-else :size="18" /><b>{{
            db.name[0].toUpperCase()
          }}</b>
        </button>
      </div>
    </header>
    <main class="wrap" :class="{ front: page === 0, atlasPage: page === 2 }">
      <p v-if="offline || status === 'Hors connexion'" class="muted connection">
        Hors connexion · Modifications en attente sur cet appareil
      </p>
      <p v-else-if="syncError" class="error" role="alert">
        {{ syncError }} <button class="link" @click="sheet = 'settings'">Voir le compte</button>
      </p>
      <Home v-if="page === 0" />
      <component
        v-else-if="page === 3"
        :is="components[3]"
        :data="cycle.food"
        :profile="db"
        :day
        :start="cycle.start"
        :now
        :requestedDate
        @day="day = clamp($event, cycle)"
      />
      <component v-else :is="components[page]" />
    </main>
    <component v-if="sheet === 'journal'" :is="components[5]" />
    <component v-if="sheet === 'settings' || sheet === 'setup'" :is="components[6]" />
    <component v-if="sheet === 'move' && page !== 1" :is="components[1]" modal />
    <Sheet v-if="sheet === 'ready'" title="Comment tu te sens ?" @close="sheet = ''">
      <p class="eyebrow">{{ s.title }} · {{ s.wod.length ? levels[level] + ' · 24 min' : '12 min' }}</p>
      <p>
        {{
          s.steps.some((st) => st.items.some((it) => it.kg))
            ? 'Prépare ta kettlebell de 8 kg et un appui stable.'
            : 'Garde une amplitude confortable.'
        }}
        Choisis ton ressenti pour démarrer.
      </p>
      <div v-if="reason">
        <p>{{ reason }}</p>
        <label class="flex"><input type="checkbox" v-model="adapt" />Accepter le niveau Allégé</label>
      </div>
      <button class="primary" @click="begin(reason && adapt ? 0 : level, 'En forme')">
        <Play :size="18" fill="currentColor" />En forme ·
        {{ s.wod.length ? levels[reason && adapt ? 0 : level] : 'Démarrer' }}
      </button>
      <button class="secondary" @click="sheet = 'tired'">Fatigué <ChevronRight :size="18" /></button>
      <button class="danger" @click="sheet = 'pain'">J’ai mal</button>
      <div class="between">
        <b>Signaux sonores</b
        ><label class="flex"
          ><input type="checkbox" v-model="db.sound" aria-label="Signaux sonores" />{{
            db.sound ? 'Activés' : 'Désactivés'
          }}</label
        >
      </div>
      <p class="muted">
        En reprise intense, demande d’abord un avis médical. Ajoute 1 à 6 min de marche avant le départ
        et 8 min de récupération douce après. Arrête tout geste douloureux. Garde l’écran actif et le
        chrono visible.
      </p>
    </Sheet>
    <Sheet v-if="sheet === 'tired'" title="Réduire l’effort" @close="sheet = 'ready'">
      <p>
        Tu te sens fatigué.
        {{
          s.wod.length && level !== 0
            ? 'En Allégé, tu feras moins de répétitions sur les mêmes blocs.'
            : 'Réduis l’amplitude et fais des pauses dès que la technique se dégrade.'
        }}
      </p>
      <button class="primary" @click="begin(0, 'Fatigué')">
        {{ s.wod.length ? 'Démarrer en Allégé' : 'Démarrer en douceur' }}
      </button>
      <button class="secondary" v-if="s.wod.length && level !== 0" @click="begin(level, 'Fatigué')">
        Garder {{ levels[level] }}
      </button>
      <button class="link" @click="sheet = ''">Me reposer aujourd’hui</button>
    </Sheet>
    <Sheet v-if="sheet === 'pain'" title="Arrête le geste douloureux" @close="sheet = ''">
      <p>
        Une fatigue musculaire peut demander une pause. En cas de douleur, interromps le geste et
        renonce au score. Si la gêne persiste ou s’aggrave, demande un avis médical avant de reprendre.
      </p>
      <button class="primary" @click="sheet = ''">Compris</button>
      <button v-if="!entry?.pain" class="link" @click="edit()">
        Noter ma gêne <ArrowRight :size="18" />
      </button>
    </Sheet>
    <Sheet
      v-if="conflict && !draft && !sheet && !gesture"
      title="Deux versions du journal"
      @close="sheet = 'settings'"
    >
      <p>
        Un autre appareil a enregistré des changements entre-temps. Choisis la version à garder pour
        tout le compte. L’autre sera copiée sur cet appareil, dans les réglages.
      </p>
      <p v-if="syncError" class="error">{{ syncError }}</p>
      <button class="primary" @click="resolve(false)">Garder la version du serveur</button>
      <button class="secondary" @click="resolve(true)">Garder celle de cet appareil</button>
    </Sheet>
    <Demo
      v-if="gesture"
      :key="gesture"
      :id="gesture"
      :animate="gesturePlay"
      @close="
        () => {
          gesture = ''
          gesturePlay = false
        }
      "
    />
    <div v-if="notice" role="status" class="toast">{{ notice }}</div>
  </template>
</template>
