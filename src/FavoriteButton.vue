<script setup lang="ts">
import { ref } from 'vue'
import { Heart, HeartOutline } from './icons'

const props = defineProps<{ liked: boolean; label: string }>()
const emit = defineEmits<{ toggle: [] }>()
const pulse = ref(false)
function toggle() {
  pulse.value = !props.liked
  emit('toggle')
}
</script>

<template>
  <button
    type="button"
    class="heart"
    :class="{ pulse }"
    :aria-label="label"
    :aria-pressed="liked"
    @click="toggle"
    @animationend="pulse = false"
  >
    <component :is="liked ? Heart : HeartOutline" :size="22" />
  </button>
</template>

<style scoped>
.heart {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  color: white;
  --focus: white;
}
.heart::before,
.heart::after {
  content: '';
  position: absolute;
  inset: 4px;
  border-radius: inherit;
}
.heart::before {
  background: linear-gradient(145deg, #ffffff25, #10182025 72%);
  -webkit-backdrop-filter: blur(9px) saturate(145%) brightness(0.65);
  backdrop-filter: blur(9px) saturate(145%) brightness(0.65);
  box-shadow:
    inset 0 1px 1px #ffffff94,
    inset 0 0 0 1px #ffffff40,
    0 2px 8px #08131828;
}
.heart svg {
  position: relative;
  filter: drop-shadow(0 1px 2px #19090945);
}
.heart[aria-pressed='true'] svg {
  color: #ff5266;
  filter: drop-shadow(0 1px 2px #6b09157a);
}
@media (hover: hover) {
  .heart:hover::before {
    background-color: #ffffff24;
  }
}
@media (prefers-reduced-motion: no-preference) {
  .heart.pulse svg {
    animation: beat 440ms cubic-bezier(0.3, 0.8, 0.4, 1);
  }
  .heart.pulse::after {
    border: 1.5px solid #ffbac2;
    animation: ripple 440ms ease-out both;
  }
}
@keyframes beat {
  0% {
    transform: scale(0.62);
  }
  38% {
    transform: scale(1.34);
  }
  68% {
    transform: scale(0.92);
  }
  100% {
    transform: scale(1);
  }
}
@keyframes ripple {
  from {
    transform: scale(0.6);
    opacity: 1;
  }
  to {
    transform: scale(1.38);
    opacity: 0;
  }
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .heart::before {
    background: #101a21bf;
  }
}
@media (prefers-reduced-transparency: reduce) {
  .heart::before {
    background: #162733;
  }
}
</style>
