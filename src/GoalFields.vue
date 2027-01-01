<script setup lang="ts">
import type { DB } from './data'
defineProps<{ profile: Pick<DB, 'objective' | 'sex' | 'activity'> }>()
</script>
<template>
  <label
    >Objectif principal<select v-model="profile.objective">
      <option value="balance">Équilibre et régularité</option>
      <option value="strength">Développer ma force</option>
      <option value="endurance">Améliorer mon endurance</option>
      <option value="fat">Réduire ma masse grasse</option>
    </select></label
  >
  <label
    >Activité sur une semaine habituelle<select v-model="profile.activity">
      <option value="low">Faible · surtout assis</option>
      <option value="moderate">Modérée · déplacements et sport</option>
      <option value="high">Élevée · journées très actives</option>
    </select></label
  >
  <label
    >Sexe pour le calcul énergétique<select v-model="profile.sex">
      <option value="unspecified">Ne pas préciser</option>
      <option value="female">Féminin</option>
      <option value="male">Masculin</option>
    </select></label
  >
  <small v-if="profile.sex === 'unspecified'"
    >Sans cette précision, Élan affiche une fourchette d’énergie. L’ajustement automatique des portions
    reste désactivé.</small
  >
</template>

<style scoped>
small {
  display: block;
  color: var(--gray);
  margin: -4px 0 16px;
  line-height: 1.55;
}
</style>
