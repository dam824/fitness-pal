<script setup lang="ts">
import { ref, computed, watchEffect, onMounted } from 'vue'
import { Play, Pause, Maximize2, Minimize2, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { phaseImage, moves } from './moves'
import Sheet from './Sheet.vue'
import Anatomy from './Anatomy.vue'
const anatomy = ref(true)
const props = defineProps<{ id: string; animate?: boolean }>()
defineEmits(['close'])
const m = computed(() => moves[props.id])
const frame = ref(0),
  playing = ref(false),
  wide = ref(false),
  slow = ref(false)
const next = (i: number) =>
  (frame.value = (frame.value + i + m.value.phases.length) % m.value.phases.length)
onMounted(() => {
  for (let i in m.value.phases) {
    let im = new Image()
    im.src = phaseImage(props.id, +i)
  }
})
watchEffect((clean) => {
  if (!playing.value) return
  const ms = props.id === 'strict' ? [1500, 1500, 1000, 1000][frame.value] : 1450
  const t = setTimeout(() => next(1), ms * (slow.value ? 2 : 1))
  clean(() => clearTimeout(t))
})
</script>
<template>
  <Sheet :title="m.name" :wide @close="wide ? (wide = false) : $emit('close')">
    <div class="switch" v-if="!wide">
      <button
        :aria-pressed="anatomy"
        @click="
          () => {
            playing = false
            anatomy = true
          }
        "
      >
        Muscles 3D
      </button>
      <button :aria-pressed="!anatomy" @click="anatomy = false">Technique</button>
    </div>
    <Anatomy v-if="anatomy" :id :key="id" :animate @close="$emit('close')" />
    <template v-else>
      <div class="studio">
        <button class="ic enlarge" aria-label="Changer la taille" @click="wide = !wide">
          <Minimize2 v-if="wide" /><Maximize2 v-else />
        </button>
        <img :src="phaseImage(id, frame)" class="radiograph" :alt="m.phases[frame]" />
        <div class="frames">
          <button
            v-for="(_, i) in m.phases"
            :key="i"
            :aria-label="'Position ' + (i + 1)"
            :class="{ current: i === frame }"
            @click="
              () => {
                playing = false
                frame = i
              }
            "
          ></button>
        </div>
        <div class="legend" aria-live="polite">
          <b>0{{ frame + 1 }}</b> {{ m.phases[frame] }}
        </div>
        <div class="tools">
          <button
            class="ic"
            aria-label="Position précédente"
            @click="
              () => {
                playing = false
                next(-1)
              }
            "
          >
            <ChevronLeft />
          </button>
          <button class="ic" :aria-label="playing ? 'Pause' : 'Lecture'" @click="playing = !playing">
            <Pause v-if="playing" /><Play v-else fill="currentColor" />
          </button>
          <button
            class="ic"
            aria-label="Position suivante"
            @click="
              () => {
                playing = false
                next(1)
              }
            "
          >
            <ChevronRight />
          </button>
          <button
            class="ic"
            :aria-label="(slow ? '0,5×' : '1×') + ' · Ralenti'"
            :aria-pressed="slow"
            @click="slow = !slow"
          >
            {{ slow ? '0,5' : '1' }}×
          </button>
        </div>
      </div>
      <template v-if="!wide">
        <p class="eyebrow">{{ m.category }} · {{ m.unit }}</p>
        <div v-for="(tip, i) in m.tips" :key="i" class="tip">
          <b>0{{ i + 1 }}</b> {{ tip }}
        </div>
        <dl>
          <template
            v-for="(v, k) in {
              Tempo: m.tempo,
              Souffle: m.breath,
              Muscles: m.muscles,
              'À éviter': m.error,
              'Plus facile': m.easy,
              Progression: m.hard,
            }"
            ><dt>{{ k }}</dt>
            <dd>{{ v }}</dd></template
          >
        </dl>
        <button class="primary" @click="$emit('close')">Fermer la fiche</button></template
      >
    </template>
  </Sheet>
</template>
<style scoped>
.switch {
  display: flex;
  gap: 25px;
  margin: -7px 0 14px;
  border-bottom: 1px solid var(--line);
}
.switch button {
  color: var(--gray);
  font-size: 15px;
  position: relative;
}
.switch button[aria-pressed='true'] {
  color: var(--ink);
}
.switch button[aria-pressed='true']::after {
  content: '';
  height: 2px;
  background: #00adc7;
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
}
.studio {
  background: #0b1c28;
  color: white;
  border-radius: 14px;
  position: relative;
  text-align: center;
  padding: 8px 12px;
}
.studio img {
  width: 100%;
  height: clamp(170px, 27dvh, 310px);
  display: block;
  object-fit: contain;
}
.enlarge {
  position: absolute;
  right: 4px;
  top: 4px;
}
.tools,
.frames,
.legend,
.tip {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.tools {
  gap: 18px;
}
.tools button:nth-child(2) {
  background: var(--action);
  color: white;
  border-radius: 50%;
}
.legend {
  font-size: 14px;
  font-weight: 750;
  min-height: 44px;
  margin: -6px 0 8px;
  line-height: 1.35;
}
.frames {
  gap: 5px;
  margin: -12px 0;
}
.frames button {
  flex: 1;
  display: grid;
  align-items: center;
}
.frames button:after {
  content: '';
  height: 4px;
  background: #547180;
  border-radius: 8px;
}
.frames button.current:after {
  background: var(--hot);
}
.tip {
  align-items: baseline;
  justify-content: start;
  padding: 9px 0;
}
b {
  color: var(--action);
  font-size: 13px;
  font-weight: 800;
}
dl {
  display: grid;
  grid-template-columns: 94px 1fr;
  gap: 13px 10px;
  border-top: 1px solid var(--line);
  padding: 20px 0;
  font-size: 14px;
}
dt {
  font-weight: 800;
}
dd {
  margin: 0;
}
.wide .studio img {
  height: calc(100dvh - 255px - env(safe-area-inset-bottom) - env(safe-area-inset-top));
}
.wide .studio {
  max-width: 1100px;
  margin: auto;
}
.wide .tools {
  padding-bottom: 8px;
}
@media (orientation: landscape) and (max-height: 530px) {
  .wide .studio {
    display: grid;
    grid-template-columns: 1fr 32%;
    align-items: center;
  }
  .wide .studio img {
    grid-row: span 3;
    height: calc(100dvh - 112px);
  }
  .tools {
    gap: 4px;
  }
  .wide .frames {
    margin: 24px 0 0;
  }
}

.studio .radiograph {
  background: radial-gradient(closest-side, #15384a, transparent);
}
.studio .legend b {
  color: var(--hot);
}
.studio .tools button:nth-child(2) {
  background: var(--hot);
  color: #0b1c28;
}
.studio .tools button:last-child {
  font-variant-numeric: tabular-nums;
  font-size: 14px;
}
.studio .ic {
  color: inherit;
}
.studio .enlarge {
  border-radius: 50%;
  background: #102633b3;
  backdrop-filter: blur(8px);
}
</style>
