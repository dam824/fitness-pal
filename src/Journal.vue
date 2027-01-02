<script setup lang="ts">
import { ref, computed } from 'vue'
import Sheet from './Sheet.vue'
import Num from './NumberField.vue'
import { draft, db, onSave, discardDraft, toast } from './store'
import { fmt, levels, historyRows, short, type Log } from './data'
import { plan, score, scoreError } from './sport'
import { moves } from './moves'
const { index, log: l } = draft.value!
const c = db.value.cycles[index],
  p = computed(() => plan(l.day, l.level, l.kind, c.assessment))
const weighted = computed(() => p.value.steps.some((s) => s.items.some((it) => it.kg)))
const last = computed(() =>
  historyRows(db.value).find(
    (r) =>
      r.plan.protocol === p.value.protocol &&
      r.log.done &&
      r.log.load === (l.load ?? (weighted.value ? 8 : 0)) &&
      !r.log.legacy &&
      (r.log.variant || '') === (l.variant || '') &&
      (r.index < index || (r.index === index && r.log.day < l.day)),
  ),
)
const stats = computed(() => score(p.value, l))
const exercises = computed(() => [
  ...new Map(
    p.value.steps
      .filter((s) => s.mode === 'strength' || s.block === 'Mobilité')
      .flatMap((s) => s.items)
      .concat(p.value.wod)
      .map((it) => [it.id, it]),
  ).values(),
])
const split = ref(l.laps?.join(' ') || ''),
  message = ref(''),
  confirm = ref('')
const existing = c.logs[l.day]
function save() {
  const o: Log = JSON.parse(JSON.stringify(l))
  delete o.finished
  message.value = scoreError(p.value, o)
  if (o.done && !o.mins) message.value = 'Indique la durée réelle de ta séance.'
  if (o.walk && !o.cardio) message.value = 'Choisis marche ou vélo.'
  if (!o.walk && o.km) message.value = 'Ajoute la durée de la marche ou du vélo.'
  if (split.value.trim()) {
    const a = split.value
      .trim()
      .split(/[ ,;/]+/)
      .map(Number)
    if (
      a.some((n) => !Number.isInteger(n) || n <= 0) ||
      a.reduce((a, b) => a + b, 0) > 600 ||
      (o.rounds != null && a.length > o.rounds)
    )
      message.value = 'Vérifie les temps par tour, dans la limite de 600 s et du nombre de tours.'
    o.laps = a
  } else delete o.laps
  if (message.value) return
  if (o.time && o.rounds == null) o.rounds = p.value.rounds
  if (!o.walk) delete o.cardio
  onSave(o)
}
function remove() {
  if (confirm.value === 'delete') {
    delete c.logs[l.day]
    toast('Bilan supprimé')
  }
  discardDraft()
}
</script>
<template>
  <Sheet title="Mon bilan" @close="confirm = 'close'">
    <form class="form" @submit.prevent="save">
      <div class="eyebrow">{{ fmt(c.start, l.day) }} · {{ p.title }}</div>
      <p class="muted" v-if="l.initial && !l.legacy">
        {{ l.initial }} au départ · {{ p.wod.length ? 24 : 12 }} min prévues
      </p>
      <template v-if="!['R', 'W'].includes(l.kind)">
        <label class="tick"><input type="checkbox" v-model="l.done" />Séance réalisée</label>
        <div class="cols">
          <Num label="Durée réelle (min)" v-model="l.mins" :max="1440" /><Num
            label="Effort sur 10"
            v-model="l.rpe"
            :max="10"
            integer
          />
        </div>
      </template>
      <template v-if="p.wod.length">
        <div class="between">
          <h3>{{ p.format }}</h3>
          <select aria-label="Niveau effectué" v-model="l.level" style="width: auto">
            <option v-for="(n, i) in levels" :value="i">{{ n }}</option>
          </select>
        </div>
        <p class="muted" v-if="last">
          Le {{ short(last.start, last.log.day) }} · {{ last.label }} à {{ last.log.load }} kg
        </p>
        <p class="muted" v-if="p.per">
          {{ p.per }} reps par tour{{ p.rounds ? ' · Objectif de ' + p.rounds + ' tours' : '' }}.
          Indique 0 si le dernier tour est complet.
        </p>
        <div v-if="l.kind !== 'B'" class="cols">
          <Num label="Tours complets" v-model="l.rounds" :max="p.rounds || 600" integer /><Num
            label="Reps en plus"
            v-model="l.reps"
            :max="p.per - 1"
            integer
          />
        </div>
        <Num v-else label="Minutes validées sur 10" v-model="l.minutes" :max="10" integer />
        <Num
          v-if="p.rounds"
          label="Temps final (s) si terminé"
          v-model="l.time"
          :min="1"
          :max="600"
          integer
        />
        <div class="score glass-panel" v-if="stats.label">
          {{ stats.label }} <span v-if="stats.total != null"> · {{ stats.total }} reps</span>
        </div>
        <p class="error" v-if="scoreError(p, l)">{{ scoreError(p, l) }}</p>
      </template>
      <div class="cols" v-if="p.wod.length || l.kind === 'X'">
        <Num label="Charge réelle (kg)" v-model="l.load" :max="300" placeholder="Non indiquée" />
        <label>Variante<input v-model.trim="l.variant" maxlength="80" placeholder="Prévue" /></label>
      </div>
      <Num v-if="l.kind === 'X'" label="Tours" v-model="l.rounds" integer />
      <p class="muted" v-if="p.wod.length">
        Indique la charge pour comparer les scores.
        {{
          weighted ? 'La séance prévoit 8 kg.' : 'Pour un exercice au poids du corps, indique 0 kg.'
        }}
        Note toute adaptation dans « Variante ».
      </p>
      <details v-if="exercises.length">
        <summary>Séries, répétitions et temps</summary>
        <label v-if="p.per"
          >Secondes par tour, séparées par un espace<input
            v-model="split"
            placeholder="Ex. 108 112 125"
            @input="
              l.laps = split.trim()
                ? split
                    .trim()
                    .split(/[ ,;/]+/)
                    .map(Number)
                : []
            "
        /></label>
        <template v-for="it in exercises" :key="it.id">
          <b>{{ it.id === 'strict' && l.kind === 'C' ? 'Pompes strictes' : moves[it.id].name }}</b>
          <p class="muted">
            Prévu · {{ it.dose
            }}<template v-if="last?.log['ex_' + it.id] != null">
              · Dernier cumul {{ last.log['ex_' + it.id] }}
              {{ it.unit === 's' ? 's' : 'reps' }}</template
            >
          </p>
          <div class="cols">
            <Num label="Séries faites" v-model="l['sets_' + it.id]" integer /><Num
              :label="it.unit === 's' ? 'Secondes cumulées' : 'Reps totales'"
              v-model="l['ex_' + it.id]"
              integer
            />
          </div>
        </template>
      </details>
      <div class="cols">
        <label
          >Ressenti<select v-model="l.feel">
            <option :value="undefined">À noter</option>
            <option
              v-for="(v, i) in ['Épuisé', 'Difficile', 'Correct', 'Bien', 'Très bien']"
              :value="i + 1"
            >
              {{ v }}
            </option>
          </select></label
        >
        <Num label="Gêne sur 10" v-model="l.pain" :max="10" integer />
      </div>
      <label
        >Récupération le lendemain<select v-model="l.after">
          <option :value="undefined">À noter demain</option>
          <option value="ok">Normale</option>
          <option value="tired">Fatigue musculaire</option>
          <option value="worse">Douleur ou raideur inhabituelle</option>
        </select></label
      >
      <details :open="!p.steps.length || !!l.walk">
        <summary>Marche et vélo</summary>
        <label
          >Activité<select v-model="l.cardio">
            <option :value="undefined">Choisir</option>
            <option value="walk">Marche</option>
            <option value="bike">Vélo</option>
          </select></label
        >
        <div class="cols">
          <Num label="Activité (min)" v-model="l.walk" :max="1440" /><Num
            label="Distance (km)"
            v-model="l.km"
            :max="9999"
          />
        </div>
      </details>
      <details>
        <summary>Poids, sommeil et mobilité</summary>
        <div class="cols">
          <Num label="Mon poids (kg)" v-model="l.weight" :min="25" :max="350" /><Num
            label="Taille (tour en cm)"
            v-model="l.waist"
            :min="30"
            :max="250"
          /><Num label="Sommeil (h)" v-model="l.sleep" :max="24" /><Num
            label="Aisance (1 à 5)"
            v-model="l.ease"
            integer
            :min="1"
            :max="5"
          />
        </div>
      </details>
      <label>Notes<textarea v-model="l.notes" rows="2" maxlength="1600" /></label>
      <button v-if="existing" type="button" class="danger" @click="confirm = 'delete'">
        Supprimer le bilan
      </button>
      <div class="savebar glass-bar">
        <p class="error" role="alert" v-if="message">{{ message }}</p>
        <button class="primary">Enregistrer mon bilan</button>
      </div>
    </form>
  </Sheet>
  <Sheet
    v-if="confirm"
    :title="confirm === 'delete' ? 'Supprimer cette journée ?' : 'Quitter sans enregistrer ?'"
    @close="confirm = ''"
  >
    <p>
      {{
        confirm === 'delete'
          ? 'Toutes les mesures et les notes de ce jour seront supprimées.'
          : 'Tu perdras les changements de ce bilan.'
      }}
    </p>
    <button class="primary" @click="confirm = ''">Retour au bilan</button>
    <button class="danger" @click="remove">
      {{ confirm === 'delete' ? 'Supprimer' : 'Quitter sans enregistrer' }}
    </button>
  </Sheet>
</template>
<style scoped>
.score {
  --glass-ice: linear-gradient(120deg, #ffe2d99c, #ffd2c463);
  color: #a72d17;
  padding: 10px 12px;
  border-radius: 10px;
  margin-bottom: 14px;
  font-weight: 800;
}
.savebar {
  position: sticky;
  bottom: 0;
  padding: 10px 0 calc(10px + env(safe-area-inset-bottom));
}
</style>
