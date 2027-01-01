<script setup lang="ts">
import { ref } from 'vue'
import { Footprints, Bike } from 'lucide-vue-next'
import { entry, edit, day, week, db, sheet, draft, onSave } from './store'
import Sheet from './Sheet.vue'
import Num from './NumberField.vue'
const type = ref(entry.value?.cardio || 'walk'),
  duration = ref(entry.value?.walk),
  km = ref(entry.value?.km)
function save() {
  edit(day.value, undefined, { cardio: type.value, walk: duration.value, km: km.value })
  onSave(draft.value!.log)
}
</script>
<template>
  <Sheet title="Marche et vélo" @close="sheet = ''">
    <form class="form" @submit.prevent="save">
      <div class="seg">
        <button class="flex" type="button" :class="{ active: type === 'walk' }" @click="type = 'walk'">
          <Footprints :size="18" />Marche
        </button>
        <button class="flex" type="button" :class="{ active: type === 'bike' }" @click="type = 'bike'">
          <Bike :size="18" />Vélo
        </button>
      </div>
      <p class="muted">
        À {{ db.walk }}, prévois {{ [15, 15, 20, 20, 20, 25, 25, 30][week] }} min à allure facile. Tu
        peux cumuler plusieurs petits trajets dans la journée.
      </p>
      <div class="cols">
        <Num label="Cumul du jour (min)" v-model="duration" :min="1" :max="1440" required /><Num
          label="Distance (km)"
          v-model="km"
        />
      </div>
      <button class="primary">Enregistrer ma sortie</button>
    </form>
  </Sheet>
</template>
