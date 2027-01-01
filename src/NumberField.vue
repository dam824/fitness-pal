<script setup lang="ts">
import { ref } from 'vue'
const value = defineModel<number>()
const props = defineProps<{
  label: string
  min?: number
  max?: number
  integer?: boolean
  required?: boolean
  placeholder?: string
}>()
// Sur iOS, le clavier français peut émettre une virgule même si le navigateur n'accepte que le point.
const raw = ref(value.value == null ? '' : String(value.value).replace('.', ','))
function update(e: Event) {
  const el = e.target as HTMLInputElement
  const s = el.value.trim().replace(',', '.')
  const n = Number(s),
    min = props.min ?? 0,
    max = props.max ?? 9999
  const valid =
    (!s && !props.required) ||
    ((props.integer ? /^\d+$/ : /^\d+(?:\.\d+)?$/).test(s) && n >= min && n <= max)
  el.setCustomValidity(
    valid
      ? ''
      : 'Indique un nombre ' + (props.integer ? 'entier ' : '') + 'entre ' + min + ' et ' + max + '.',
  )
  value.value = s && valid ? n : undefined
}
</script>
<template>
  <label class="field"
    >{{ label
    }}<input
      type="text"
      lang="fr"
      :required
      :placeholder
      :inputmode="integer ? 'numeric' : 'decimal'"
      v-model="raw"
      @input="update"
  /></label>
</template>
