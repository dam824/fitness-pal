<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { X } from './icons'
defineProps<{ title: string; wide?: boolean }>()
defineEmits(['close'])
const el = ref<HTMLDialogElement>()
onMounted(() => {
  el.value!.showModal()
  el.value!.scrollTop = 0
})
onUnmounted(() => el.value?.close())
</script>
<template>
  <dialog
    ref="el"
    :class="{ wide }"
    :aria-label="title"
    @cancel.prevent="$emit('close')"
    @click.self="$emit('close')"
  >
    <div class="paper">
      <div class="sheethead glass-bar">
        <h2>{{ title }}</h2>
        <button class="ic" aria-label="Fermer" @click="$emit('close')"><X /></button>
      </div>
      <slot />
    </div>
  </dialog>
</template>
<style>
body:has(dialog[open]) {
  overflow: hidden;
}
dialog {
  background: linear-gradient(145deg, #f8fcfdeb, #f6f9faf7 52%);
  box-shadow: var(--ice-rim);
  color: inherit;
  max-width: none;
  width: min(560px, 100%);
  margin: auto;
  border: 0;
  border-radius: 28px;
  max-height: 92dvh;
  overscroll-behavior: contain;
  padding: 0;
}
dialog::backdrop {
  background: #050b1294;
  backdrop-filter: blur(9px);
  -webkit-backdrop-filter: blur(9px);
}
.paper {
  padding: 0 22px calc(24px + env(safe-area-inset-bottom));
}
.sheethead {
  position: sticky;
  top: 0;
  padding: 14px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  z-index: 3;
  margin-inline: -12px;
  padding-inline: 12px;
}
.sheethead .ic {
  background: #d7e3e990;
  box-shadow: var(--ice-rim);
  border-radius: 50%;
  flex: none;
}
dialog.wide {
  padding-top: env(safe-area-inset-top);
  padding-inline: env(safe-area-inset-left) env(safe-area-inset-right);
  width: 100%;
  height: 100dvh;
  max-height: none;
  border-radius: 0;
}
@media (max-width: 600px) {
  dialog {
    margin: auto auto 0;
    border-radius: 22px 22px 0 0;
    max-height: calc(98dvh - env(safe-area-inset-top));
  }
  .paper {
    padding-inline: 18px;
  }
}
</style>
