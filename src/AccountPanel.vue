<script setup lang="ts">
import { ref } from 'vue'
import { LogOut, CloudCheck, RefreshCw, Copy, UserPlus } from 'lucide-vue-next'
import { api, user, logout, trusted, sync, status, syncError } from './account'
const problem = ref(''),
  invitation = ref(''),
  copied = ref(false),
  current = ref(''),
  password = ref(''),
  changed = ref(false)
const busy = ref(false)
async function action(work: () => Promise<unknown>) {
  problem.value = ''
  busy.value = true
  try {
    await work()
  } catch (e) {
    problem.value = e instanceof Error ? e.message : 'Opération impossible.'
  } finally {
    busy.value = false
  }
}
function reconnect() {
  location.reload()
}
async function invite() {
  invitation.value = (await api<{ code: string }>('invite', 'POST')).code
  copied.value = false
}
async function copy() {
  try {
    await navigator.clipboard.writeText(invitation.value)
    copied.value = true
  } catch {
    problem.value = 'Sélectionne le code pour le copier.'
  }
}
async function passwordUpdate() {
  await api('password', 'POST', { current: current.value, password: password.value })
  current.value = password.value = ''
  changed.value = true
}
</script>
<template>
  <section class="account">
    <div class="between">
      <b>{{ user?.email }}</b><button
        class="ic"
        aria-label="Se déconnecter"
        :disabled="busy"
        @click="action(logout)"
      >
        <LogOut />
      </button>
    </div>
    <button class="link" @click="sync(true)">
      <CloudCheck :size="18" />{{ status }} <RefreshCw :size="15" />
    </button>
    <small>{{
      trusted
        ? 'Appareil personnel · Copie hors ligne activée'
        : 'Mode partagé · Ferme ta session après utilisation'
    }}</small>
    <p v-if="syncError" class="error">
      {{ syncError }} <button class="link" @click="reconnect">Recharger ma session</button>
    </p>
    <button
      class="secondary"
      v-if="user?.owner && !invitation"
      @click="action(invite)"
      :disabled="busy"
    >
      <UserPlus :size="18" /> Inviter une personne
    </button>
    <template v-if="invitation"
      ><p>Transmets ce code en privé. Il est valable 48 h pour une seule inscription.</p>
      <button class="secondary" @click="copy">
        <code>{{ invitation }}</code><Copy :size="17" /></button
      ><small v-if="copied">Code copié</small></template
    >
    <form class="form" @submit.prevent="action(passwordUpdate)">
      <details>
        <summary>Changer le mot de passe</summary>
        <label
          >Mot de passe actuel<input
            type="password"
            v-model="current"
            required
            autocomplete="current-password"
        /></label>
        <label
          >Nouveau mot de passe<input
            type="password"
            v-model="password"
            required
            minlength="12"
            maxlength="128"
            autocomplete="new-password"
        /></label>
        <button class="primary" :disabled="busy">Enregistrer le mot de passe</button>
        <p v-if="changed">Mot de passe modifié.</p>
      </details>
    </form>
    <p v-if="problem" role="alert" class="error">{{ problem }}</p>
  </section>
</template>
<style scoped>
.account {
  margin-bottom: 20px;
  border-bottom: 1px solid var(--line);
}
.account b {
  overflow-wrap: anywhere;
}
.account small {
  color: var(--gray);
  display: block;
  margin: 0 0 12px;
}
.account code {
  font-size: clamp(12px, 3.8vw, 16px);
  user-select: all;
}
</style>
