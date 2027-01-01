import { connectStore, sync, status, deviceStore, localDocument, queue, scope } from './account'
import { computed, ref, watch } from 'vue'
import {
  runKey,
  draftKey,
  parseBackup,
  serialize,
  relative,
  clamp,
  localISO,
  type Log,
  type DB,
} from './data'
import { suggestedLevel, plan, type Level } from './sport'
import { result, startRun, type Run } from './clock'
export const error = ref(''),
  notice = ref(''),
  page = ref(0),
  sheet = ref(''),
  gesture = ref(''),
  gesturePlay = ref(false),
  requestedDate = ref<string>(),
  fresh = ref(false)
let toastId: number
export function toast(text: string) {
  notice.value = text
  clearTimeout(toastId)
  toastId = window.setTimeout(() => (notice.value = ''), 3800)
}
export function read(k: string) {
  try {
    return deviceStore().getItem(scope() + k)
  } catch {
    error.value = 'Stockage bloqué. Exporte tes données avant de quitter.'
    return null
  }
}
export function write(k: string, v?: string) {
  try {
    if (v === undefined) deviceStore().removeItem(scope() + k)
    else deviceStore().setItem(scope() + k, v)
  } catch {
    error.value = 'Stockage saturé ou indisponible. Exporte ton journal.'
  }
}
export const db = ref<DB>(parseBackup(localDocument()!))
export const cycle = computed(() => db.value.cycles.at(-1)!)
export const now = ref(localISO())
export const today = computed(() => relative(cycle.value.start, now.value))
export const day = ref(clamp(today.value, cycle.value)),
  level = ref<Level>(1)
export const week = computed(() => Math.floor(day.value / 7))
export const entry = computed(() => cycle.value.logs[day.value])
export const session = computed(() =>
  plan(day.value, level.value, cycle.value.kinds[day.value], cycle.value.assessment),
)
export const run = ref<Run>(),
  draft = ref<{ index: number; log: Log }>()
watch(
  day,
  () => {
    level.value = entry.value?.level ?? suggestedLevel(cycle.value.assessment)
  },
  { immediate: true },
)
watch(
  db,
  () => {
    if (serialize(db.value) !== localDocument()) queue(db.value)
  },
  { deep: true },
)
watch(draft, (v) => write(draftKey, v && JSON.stringify(v)), { deep: true })
export function go(i: number, d = day.value, foodDate?: string) {
  requestedDate.value = foodDate
  notice.value = ''
  sheet.value = ''
  day.value = clamp(d, cycle.value)
  page.value = i
  window.scrollTo(0, 0)
}
export function saveRun() {
  write(runKey, run.value && JSON.stringify(run.value))
}
export function begin(l: Level, mood: string) {
  level.value = l
  sheet.value = ''
  fresh.value = true
  run.value = startRun(day.value, l, session.value.kind, mood, cycle.value.assessment)
  saveRun()
  navigator.storage?.persist?.().catch(() => {})
}
export function edit(d = day.value, index = db.value.cycles.length - 1, patch: Partial<Log> = {}) {
  const c = db.value.cycles[index]
  const log: Log = { ...(c.logs[d] || { day: d, level: level.value, kind: c.kinds[d] }), ...patch }
  if (
    !c.logs[d] &&
    c.assessment &&
    'ABC'.includes(log.kind) &&
    !plan(d, log.level, log.kind, c.assessment).steps.some((step) => step.items.some((it) => it.kg))
  )
    log.load = 0
  draft.value = { index, log: JSON.parse(JSON.stringify(log)) }
  sheet.value = 'journal'
}
export function stop(full?: boolean) {
  if (full != null && run.value) edit(run.value.day, undefined, result(run.value, full))
  run.value = undefined
  saveRun()
  fresh.value = false
}
export function discardDraft() {
  draft.value = undefined
  sheet.value = ''
}
export function onSave(l: Log) {
  db.value.cycles[draft.value!.index].logs[l.day] = l
  if (draft.value!.index === db.value.cycles.length - 1 && l.day === day.value) level.value = l.level
  discardDraft()
  toast('Bilan enregistré')
  if (l.pain || l.after === 'worse') sheet.value = 'pain'
}
try {
  const rawRun = read(runKey),
    rawDraft = read(draftKey)
  if (rawDraft) {
    const v = JSON.parse(rawDraft)
    if (db.value.cycles[v.index]?.kinds[v.log.day] === v.log.kind) {
      draft.value = v
      sheet.value = 'journal'
    }
  } else if (rawRun) {
    const r = JSON.parse(rawRun)
    if (
      plan(r.day, r.level, r.kind, r.assessment).steps[r.index] &&
      cycle.value.kinds[r.day] === r.kind
    ) {
      day.value = r.day
      run.value = r
    }
  }
} catch {
  toast('Reprise indisponible. Le journal reste accessible.')
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    const t = today.value
    now.value = localISO()
    if (!run.value && !sheet.value && day.value === clamp(t, cycle.value))
      day.value = clamp(today.value, cycle.value)
  }
})

connectStore(
  () => Boolean(run.value || draft.value || sheet.value || gesture.value || page.value === 3),
  (updated) => {
    const previous = cycle.value.start
    db.value = updated
    if (previous !== cycle.value.start || day.value !== clamp(day.value, cycle.value))
      day.value = clamp(today.value, cycle.value)
    level.value = entry.value?.level ?? suggestedLevel(cycle.value.assessment)
    toast('Journal mis à jour')
  },
)

watch([sheet, page], () => {
  if (!sheet.value && page.value !== 3 && status.value.startsWith('Mise à jour')) void sync()
})
