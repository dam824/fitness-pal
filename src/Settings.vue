<script setup lang="ts">
import { ref, computed } from 'vue'
import { Download, Upload, ChevronRight } from './icons'
import Sheet from './Sheet.vue'
import Setup from './Setup.vue'
import { suggestedLevel } from './sport'
import { objectives } from './coach'
import AccountPanel from './AccountPanel.vue'
import { user as identity, trusted, deviceStore, scope } from './account'
import Num from './NumberField.vue'
import { db, cycle, go, sheet, day, level, today, toast, read } from './store'
import {
  historyRows,
  localISO,
  clamp,
  backupKey,
  legacyKey,
  type Cycle,
  totalDays,
  serialize,
  parseBackup,
  key,
  type DB,
  fmt,
} from './data'
const { cycles, ...profile } = db.value
const user = ref({ ...profile })
const existing = computed(
  () =>
    Object.keys(cycle.value.logs).length > 0 || Object.keys(cycle.value.food.eaten ?? {}).length > 0,
)
const incoming = ref<DB>(),
  raw = ref(''),
  fail = ref(''),
  setup = ref<'edit' | 'renew' | undefined>(
    sheet.value === 'setup' ? (existing.value ? 'renew' : 'edit') : undefined,
  )
const previous = read(backupKey),
  old = identity.value?.owner ? localStorage.getItem(legacyKey) : null
const initial = identity.value?.owner ? localStorage.getItem(key) : null
function migrate() {
  if (old) preview('{"version":2,"elan":' + old + '}')
}
const file = ref<HTMLInputElement>()
const ready = ref(false)
if ('caches' in window)
  caches
    .match('/index.html')
    .then((a) => (ready.value = !!a))
    .catch(() => {})
function apply() {
  if (!user.value.name.trim()) return
  Object.assign(db.value, user.value)
  sheet.value = ''
  toast('Profil enregistré')
}
function savePlan(next: Cycle) {
  if (!next.assessment) return
  const archive = setup.value === 'renew' || existing.value
  const previous = cycle.value
  if (archive) {
    if (previous.food.favorites) next.food.favorites = { ...previous.food.favorites }
    db.value.cycles.push(next)
  } else {
    // Conserver les choix de repas et les déplacements manuels du calendrier.
    next.food = { ...previous.food, ...next.food }
    next.kinds = previous.kinds.slice()
    for (const [key, kind] of Object.entries(previous.box)) {
      if (+key < totalDays(next)) next.box[+key] = kind
      else next.kinds[+key] = kind
    }
    db.value.cycles[db.value.cycles.length - 1] = next
  }
  db.value.objective = next.assessment.objective
  level.value = suggestedLevel(next.assessment)
  go(0, clamp(today.value, cycle.value))
  toast(archive ? 'Nouveau cycle créé' : 'Programme mis à jour')
}
function download() {
  const url = URL.createObjectURL(new Blob([serialize(db.value)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'Elan-' + localISO() + '.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 20000)
}
function preview(s: string) {
  fail.value = ''
  incoming.value = undefined
  try {
    raw.value = s
    incoming.value = parseBackup(s)
  } catch {
    fail.value = 'Sauvegarde invalide. Aucune donnée modifiée.'
  }
}
async function fromFile() {
  const f = file.value?.files?.[0]
  if (!f) return
  try {
    preview(await f.text())
  } catch {
    fail.value = 'Lecture impossible.'
  }
  file.value!.value = ''
}
function importData() {
  try {
    const incomingData = parseBackup(raw.value)
    deviceStore().setItem(scope() + backupKey, serialize(db.value))
    db.value = incomingData
    go(0, clamp(today.value, cycle.value))
    level.value = cycle.value.logs[day.value]?.level ?? suggestedLevel(cycle.value.assessment)
    toast('Sauvegarde restaurée')
  } catch {
    incoming.value = undefined
    fail.value = 'Restauration impossible. Vérifie le stockage disponible.'
  }
}
</script>
<template>
  <Sheet v-if="setup" title="Mon programme" @close="setup = undefined">
    <Setup
      :mode="setup"
      :cycle
      :objective="db.objective"
      @save="savePlan"
      @cancel="setup = undefined"
    />
  </Sheet>
  <Sheet v-else title="Profil et réglages" @close="sheet = ''">
    <button class="personalize glass-stage" @click="setup = existing ? 'renew' : 'edit'">
      <span>Personnaliser mon programme</span><ChevronRight :size="19" />
    </button>
    <p class="plan-summary">
      {{ objectives[db.objective] }} · {{ cycle.weeks ?? 8 }} semaine{{ cycle.weeks === 1 ? '' : 's' }}
      dès le
      {{ fmt(cycle.start, 0, { day: 'numeric', month: 'long', year: 'numeric' }) }}
      <small v-if="existing"
        >Tes bilans restent dans le cycle actuel. Les changements de programme ouvriront un nouveau
        cycle.</small
      >
    </p>
    <AccountPanel />
    <button v-if="initial" class="secondary" @click="preview(initial)">
      Importer le journal V3 de cet appareil <ChevronRight />
    </button>
    <button v-if="old" class="secondary" @click="migrate()">
      Sauvegarde V2 détectée <ChevronRight />
    </button>
    <form class="form" @submit.prevent="apply">
      <label>Prénom<input v-model.trim="user.name" required maxlength="24" /></label>
      <div class="cols">
        <Num label="Âge" v-model="user.age" integer :min="18" :max="110" required /><Num
          label="Taille (cm)"
          v-model="user.height"
          :min="100"
          :max="250"
          required
        />
        <Num label="Départ (kg)" v-model="user.base" :min="25" :max="350" required /><Num
          label="Repère (kg)"
          v-model="user.goal"
          :min="25"
          :max="350"
          required
        />
      </div>
      <label
        >Activité sur une semaine habituelle
        <select v-model="user.activity">
          <option value="low">Faible · surtout assis</option>
          <option value="moderate">Modérée · déplacements et sport</option>
          <option value="high">Élevée · journées très actives</option>
        </select>
      </label>
      <label
        >Sexe pour le calcul énergétique
        <select v-model="user.sex">
          <option value="unspecified">Ne pas préciser</option>
          <option value="female">Féminin</option>
          <option value="male">Masculin</option>
        </select>
      </label>
      <p v-if="user.sex === 'unspecified'" class="muted">
        L’énergie reste une fourchette et l’ajustement automatique des portions est désactivé.
      </p>
      <label v-if="!cycle.assessment && user.push"
        >Pompes strictes au sol<input v-model="user.push" maxlength="60"
      /></label>
      <label>Points de vigilance<textarea v-model="user.limits" maxlength="400" /></label>
      <label class="tick"><input type="checkbox" v-model="user.sound" />Signaux sonores</label>
      <details>
        <summary>Horaires prévus</summary>
        <div class="cols">
          <label>Force<input type="time" required v-model="user.force" /></label
          ><label>Mobilité<input type="time" required v-model="user.mobil" /></label
          ><label>Marche<input type="time" required v-model="user.walk" /></label>
        </div>
      </details>
      <button class="primary">Enregistrer le profil</button>
    </form>
    <button class="secondary" @click="setup = 'renew'">Commencer un autre cycle</button>
    <h3>Mes données</h3>
    <p class="muted">
      Ton compte synchronise ton journal avec le serveur privé. Exporte une copie personnelle avant une
      restauration.
    </p>
    <button class="secondary" @click="download"><Download :size="18" />Exporter en JSON</button>
    <input hidden ref="file" type="file" accept=".json,application/json" @change="fromFile" />
    <button class="secondary" @click="file?.click()">
      <Upload :size="18" />Importer une sauvegarde V2 ou V3
    </button>
    <button v-if="previous" class="link" @click="preview(previous)">
      Revoir la copie avant import
    </button>
    <p v-if="fail" role="alert" class="error">{{ fail }}</p>
    <h3>Hors connexion</h3>
    <p class="muted">
      {{
        !trusted
          ? 'Sur un appareil personnel, coche l’option à la connexion pour conserver une copie locale du journal.'
          : ready
            ? 'Programme, gestes, chrono et journal disponibles. Les photos de repas déjà consultées restent en cache.'
            : 'Charge l’application installée en HTTPS pour préparer le mode hors connexion.'
      }}
    </p>
    <p class="muted">
      Tu peux ajuster le niveau avant chaque séance. Pour changer d’objectif ou de matériel, choisis «
      Personnaliser mon programme ».
    </p>
  </Sheet>
  <Sheet v-if="incoming" title="Vérifier la sauvegarde" @close="incoming = undefined">
    <h3>{{ incoming.name }} · {{ historyRows(incoming).length }} bilans</h3>
    <p>{{ incoming.cycles.length }} cycle(s) · Dernier départ le {{ incoming.cycles.at(-1)?.start }}</p>
    <p>
      Ce fichier remplacera le profil, les {{ historyRows(db).length }} bilans, les cycles et les menus
      de ce compte sur tous les appareils. La version actuelle sera copiée avant le remplacement.
    </p>
    <button class="primary" @click="importData">Confirmer la restauration</button>
    <button class="secondary" @click="incoming = undefined">Annuler</button>
  </Sheet>
</template>
<style scoped>
h3 {
  margin-top: 24px;
}
.personalize {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  --light: 90% 30%;
  border-radius: 12px;
  color: #e7fbff;
  padding: 17px 18px;
  font-size: 17px;
  text-align: left;
  letter-spacing: -0.02em;
}
.personalize svg {
  color: #65e9ff;
  flex: none;
}
.plan-summary {
  font-size: 14px;
  margin: 9px 0 18px;
  color: var(--gray);
}
.plan-summary small {
  display: block;
  font-size: 13px;
  margin-top: 5px;
}
</style>
