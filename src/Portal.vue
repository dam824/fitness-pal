<script setup lang="ts">
import Mark from './Mark.vue'
import Setup from './Setup.vue'
import { onMounted, ref, watch, defineAsyncComponent } from 'vue'
import { ArrowRight, ArrowLeft, Eye, EyeOff, Upload } from './icons'
import { startup, user, screen, first, needsCode, authenticate, logout, createProfile } from './account'
import { empty, key, parseBackup, type DB, type Cycle } from './data'
import GoalFields from './GoalFields.vue'
import Num from './NumberField.vue'
const App = defineAsyncComponent(() => import('./App.vue'))
const registering = ref(false),
  busy = ref(false),
  passwordVisible = ref(false),
  trustedDevice = ref(false)
const name = ref(''),
  email = ref(''),
  password = ref(''),
  code = ref(''),
  problem = ref(''),
  settingUp = ref(false)
const profile = ref({
  ...empty(),
  base: undefined as number | undefined,
  age: undefined as number | undefined,
  goal: undefined as number | undefined,
  height: undefined as number | undefined,
  limits: '',
  push: '',
  sound: false,
})
const old = ref(''),
  file = ref<HTMLInputElement>(),
  preview = ref<DB>(),
  invalid = ref(false)
async function selectJournal() {
  const source = file.value?.files?.[0]
  if (!source) return
  file.value!.value = ''
  invalid.value = false
  preview.value = undefined
  try {
    if (source.size > 2000000) throw Error()
    const content = await source.text()
    if (JSON.parse(content).version !== 3) throw Error()
    preview.value = parseBackup(content)
    old.value = content
  } catch {
    invalid.value = true
  }
}
async function leave() {
  try {
    await logout()
  } catch {
    problem.value = 'Reconnexion au serveur nécessaire pour quitter.'
  }
}
watch(screen, (v) => {
  if (v === 'login') registering.value = first.value
  if (v === 'profile') {
    profile.value.name = user.value!.name
    if (user.value?.owner) {
      try {
        old.value = localStorage.getItem(key) || ''
        if (old.value) preview.value = parseBackup(old.value)
      } catch {
        old.value = ''
      }
    }
  }
})
function cancelSetup() {
  settingUp.value = false
  problem.value = ''
  window.scrollTo(0, 0)
}
onMounted(startup)
async function submit(legacy = false, cycle?: Cycle) {
  if (busy.value) return
  if (screen.value === 'profile' && !legacy && !cycle) {
    problem.value = ''
    settingUp.value = true
    return
  }
  busy.value = true
  problem.value = ''
  try {
    if (screen.value === 'profile') {
      if (legacy) {
        await createProfile(parseBackup(old.value))
        return
      }
      if (!cycle?.assessment) return
      const p = {
        ...profile.value,
        objective: cycle.assessment.objective,
        goal: profile.value.goal ?? profile.value.base,
        cycles: [cycle],
      } as DB
      await createProfile(p)
    } else {
      await authenticate(
        registering.value,
        { name: name.value, email: email.value, password: password.value, code: code.value },
        trustedDevice.value,
      )
      password.value = ''
    }
  } catch (e) {
    problem.value =
      e instanceof Error && !(e instanceof TypeError) ? e.message : 'Connexion au serveur impossible.'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <App v-if="screen === 'app'" />
  <main v-else class="gate" :class="{ configuring: screen === 'profile' }">
    <section class="team">
      <div class="brand">
        <Mark />
      </div>
      <div class="caption"><i></i>Force &nbsp; / &nbsp; Mobilité &nbsp; / &nbsp; Nutrition</div>
    </section>
    <div class="pane">
      <div v-if="screen === 'boot'" role="status">Ouverture d’Élan…</div>
      <div v-else-if="screen === 'unavailable'">
        <h1>Connexion requise</h1>
        <p>Vérifie l’accès au serveur privé pour retrouver ton journal.</p>
        <button class="primary" @click="startup">Réessayer</button>
      </div>
      <Setup
        v-else-if="screen === 'profile' && settingUp"
        mode="signup"
        :objective="profile.objective"
        :busy
        :problem
        @cancel="cancelSetup"
        @save="(cycle) => submit(false, cycle)"
      />
      <form v-else-if="screen === 'profile'" class="form" @submit.prevent="submit()">
        <div class="eyebrow">Mon profil</div>
        <h1>Bonjour, {{ user?.name }}.</h1>
        <p>Ces repères personnalisent ton suivi et tes repas. Tu peux les modifier à tout moment.</p>
        <div class="migration">
          <input
            ref="file"
            type="file"
            hidden
            accept=".json,application/json"
            @change="selectJournal"
          />
          <button type="button" class="link" v-if="!preview" @click="file?.click()">
            <Upload :size="17" /> Reprendre une sauvegarde Élan
          </button>
          <small v-if="invalid" role="alert"
            >Choisis un export JSON d’Élan valide. Les fichiers V2 peuvent être repris ensuite dans les
            réglages.</small
          >
          <template v-if="preview">
            <b>{{ preview.name }} · {{ preview.cycles.length }} cycle(s)</b>
            <small>Ce journal et son profil seront associés à {{ user?.email }}.</small>
            <button type="button" class="secondary" :disabled="busy" @click="submit(true)">
              Importer mon journal
            </button>
            <button class="link" type="button" @click="preview = undefined">
              Créer un profil vierge
            </button>
          </template>
        </div>
        <template v-if="!preview">
          <div class="cols">
            <Num label="Âge" v-model="profile.age" :min="18" :max="110" integer required /><Num
              label="Taille (cm)"
              v-model="profile.height"
              :min="100"
              :max="250"
              required
            />
            <Num label="Poids actuel (kg)" v-model="profile.base" :min="25" :max="350" required /><Num
              label="Poids visé (kg)"
              v-model="profile.goal"
              :min="25"
              :max="350"
              placeholder="Facultatif"
            />
          </div>
          <GoalFields :profile="profile" />
          <button class="primary" :disabled="busy">
            Personnaliser mon programme <ArrowRight :size="20" />
          </button>
        </template>
        <p class="error" role="alert" v-if="problem">{{ problem }}</p>
        <button type="button" class="link" @click="leave">Se déconnecter</button>
      </form>
      <form v-else class="form" @submit.prevent="submit()">
        <div v-if="first" class="eyebrow">Première installation</div>
        <h1>{{ registering ? 'Créer mon compte' : 'Connexion' }}</h1>
        <p>
          {{
            first
              ? 'Le premier compte pourra inviter les autres membres.'
              : registering
                ? 'Utilise le code reçu pour rejoindre Élan. Ton journal restera privé.'
                : 'Retrouve tes séances, tes repas et tes bilans.'
          }}
        </p>
        <label v-if="registering"
          >Prénom<input v-model.trim="name" required autocomplete="given-name" maxlength="24"
        /></label>
        <label
          >Adresse e-mail<input
            v-model.trim="email"
            type="email"
            required
            autocomplete="username"
            autocapitalize="off"
            placeholder="nom@exemple.fr"
        /></label>
        <div>
          <label for="password">Mot de passe</label>
          <div class="pw">
            <input
              id="password"
              :type="passwordVisible ? 'text' : 'password'"
              v-model="password"
              :autocomplete="registering ? 'new-password' : 'current-password'"
              :minlength="registering ? 12 : 1"
              maxlength="128"
              required
              :placeholder="registering ? '12 caractères minimum' : ''"
            /><button
              class="ic"
              type="button"
              :aria-label="passwordVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
              @click="passwordVisible = !passwordVisible"
            >
              <EyeOff v-if="passwordVisible" /><Eye v-else />
            </button>
          </div>
        </div>
        <label v-if="registering && needsCode"
          >{{ first ? 'Code d’installation' : 'Code d’invitation'
          }}<input required v-model.trim="code" autocapitalize="off" autocomplete="off"
        /></label>
        <label class="tick"
          ><input type="checkbox" v-model="trustedDevice" /><span
            >Appareil personnel<small>Autoriser l’accès hors ligne au journal.</small></span
          ></label
        >
        <p class="error" role="alert" v-if="problem">{{ problem }}</p>
        <button class="primary" :disabled="busy">
          {{ busy ? 'Connexion en cours…' : registering ? 'Créer mon compte' : 'Se connecter' }}
          <ArrowRight :size="20" />
        </button>
        <button
          v-if="!first"
          type="button"
          class="link"
          @click="
            () => {
              registering = !registering
              problem = ''
              password = ''
            }
          "
        >
          <ArrowLeft v-if="registering" :size="18" />{{
            registering ? 'J’ai déjà un compte' : 'J’ai une invitation'
          }}
        </button>
      </form>
    </div>
  </main>
</template>
<style scoped>
.migration {
  margin: -12px 0 16px;
}
.migration .link {
  margin: 0;
}
.migration small {
  display: block;
  color: var(--gray);
  margin: 4px 0 10px;
  overflow-wrap: anywhere;
}

.gate {
  min-height: 100dvh;
  display: grid;
  grid-template-columns: 52% 1fr;
}
.team {
  position: sticky;
  top: 0;
  height: 100dvh;
  background:
    linear-gradient(180deg, #0005, transparent 35%, transparent 60%, #0007),
    url('/covers/team.webp') 50% 42% / cover;
  color: white;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: clamp(28px, 4vw, 70px);
}
.brand {
  font-size: 54px;
}
.brand .wordmark {
  width: 128px;
  height: auto;
}
.caption {
  display: flex;
  align-items: center;
  gap: 14px;
  font: 550 12px/1.35 var(--mono);
  text-transform: uppercase;
  letter-spacing: 0.075em;
  text-shadow: 0 1px 5px #07121b;
}
.caption i {
  width: 32px;
  height: 4px;
  background: var(--hot);
}
.pane {
  display: grid;
  place-items: center;
  padding: 56px 32px;
}
.pane > * {
  max-width: 392px;
  width: 100%;
}
h1 {
  margin-top: 9px;
  overflow-wrap: anywhere;
}
.gate .primary svg {
  color: var(--hot);
}
.gate .primary {
  border-radius: 16px;
}
.gate .tick {
  margin: 18px 0;
  cursor: pointer;
}
.gate input::placeholder {
  font-weight: 450;
  color: var(--gray);
}
.pw input {
  font-variant-numeric: tabular-nums;
}
.gate form label {
  font-size: 14px;
  font-weight: 550;
}
p:not(.error) {
  color: var(--gray);
  margin: 14px 0 27px;
}
.form label[for='password'] {
  margin-bottom: 6px;
}
.pw {
  position: relative;
  margin-bottom: 14px;
}
.pw input {
  padding-right: 48px !important;
}
.pw .ic {
  position: absolute;
  right: 4px;
  top: 2px;
}
.tick small {
  display: block;
  color: var(--gray);
  font-weight: 550;
  margin-top: 3px;
}
.link {
  margin: 12px auto 0;
}
@media (max-width: 800px) {
  .gate {
    display: block;
  }
  .team {
    position: relative;
    height: clamp(145px, 25dvh, 300px);
    justify-content: flex-end;
    padding: calc(16px + env(safe-area-inset-top)) 22px 14px;
    background-position: 50% 42%;
    background-image: linear-gradient(0deg, #07121bc7, transparent 58%), url('/covers/team.webp');
  }
  .caption {
    display: none;
  }
  .brand {
    font-size: 32px;
  }
  .brand .wordmark {
    width: 105px;
    height: auto;
  }
  .pane {
    padding: 20px 22px calc(24px + env(safe-area-inset-bottom));
  }
  p:not(.error) {
    margin: 10px 0 19px;
    font-size: 14px;
  }
}

.configuring .pane {
  padding-block: 22px;
  min-width: 0;
  background: radial-gradient(ellipse at 0% 40%, #bbd4df, #edf3f5 80%);
}
.configuring .pane > * {
  max-width: 514px;
  min-width: 0;
  padding: 20px clamp(20px, 3vw, 36px) 25px;
  border-radius: 22px;
  border: 1px solid #fff;
  background: var(--glass-ice);
  -webkit-backdrop-filter: var(--frost);
  backdrop-filter: var(--frost);
  box-shadow: 0 12px 42px #0827370b;
}
.configuring h1 {
  font-size: clamp(34px, 4vw, 47px);
}
@media (max-width: 800px) {
  .configuring .team {
    height: calc(60px + env(safe-area-inset-top));
    background: #081219;
    justify-content: center;
  }
  .configuring .team .wordmark {
    width: 78px;
  }
  .configuring .caption {
    display: none;
  }
  .configuring .pane {
    display: block;
    background: var(--paper);
    padding: 0 20px calc(28px + env(safe-area-inset-bottom));
  }
  .configuring .pane > * {
    margin: auto;
    padding: 10px 0;
    border: none;
    box-shadow: none;
    background: none;
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
@media (min-width: 801px) and (max-width: 1050px) {
  .configuring {
    grid-template-columns: 40% 1fr;
  }
  .configuring .pane {
    padding-inline: 20px;
  }
}
</style>
