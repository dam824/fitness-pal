import { ingredients, recipes, type Ingredient } from './foodRecipes'
export { aisles, ingredients } from './foodRecipes'

const alternatives = [
  'Remplace la poire par une pomme croquante.',
  'En saison, essaie des courgettes à la place des champignons.',
  'Pour une pâte sans banane, utilise un peu de compote de pomme épaisse.',
  'Remplace les noix par des amandes effilées.',
  'La purée de noisettes se marie aussi au cacao.',
  'Garnis les crêpes de poireaux fondants à la place des épinards.',
  'Essaie la poire râpée avec une pincée de cannelle.',
  'Pour une version végétale, émiette du tofu fumé à la place de la feta.',
  'Le chou-fleur peut remplacer le brocoli. Coupe-le très fin.',
  'Utilise des haricots blancs pour une garniture plus crémeuse.',
  'Hors saison, cuis des épinards surgelés selon le paquet avant de les incorporer.',
  'Pour une version végétale, remplace le poisson par du tofu grillé.',
  'Utilise du quinoa cuit selon le paquet à la place de la semoule.',
  'Garnis les galettes de champignons poêlés plutôt que d’épinards.',
  'Tu peux remplacer les pommes de terre par des dés de patate douce.',
  'Les haricots noirs conviennent aussi, une fois cuits et égouttés.',
  'Remplace la volaille par des dés de tofu fumé poêlés.',
  'À la place du poireau, incorpore des champignons bien dorés.',
  'Utilise des penne pour une version facile à emporter.',
  'Hors saison, essaie des dés de courge rôtie à la place des petits pois.',
  'Utilise des lentilles corail et adapte le temps de cuisson selon le paquet.',
  'Remplace les amandes par des cerneaux de noix.',
  'Remplace le skyr par du fromage blanc.',
  'Pour varier, choisis une pomme au lieu de l’orange.',
  'Remplace les quartiers d’orange par des dés de poire.',
]
export const slots = ['Petit déjeuner', 'Déjeuner', 'Dîner', 'Collation']
export type Portion = { id: number; qty: number; scale?: number }
export const scales = Array.from({ length: 16 }, (_, i) => 75 + i * 5)
export function plate(id: number, scale = 100) {
  const items = recipes[id].items.map(([name, qty, unit]): Ingredient => [
    name,
    unit === 'pièce' ? qty : Math.round((qty * scale) / 100),
    unit,
  ])
  let protein = 0,
    energy = 0
  for (const [name, n] of items) {
    const ref = ingredients[name]
    const fraction = (ref.grams * n) / 100
    if (ref.per100 !== null) protein += fraction * ref.per100
    energy += fraction * ref.kcal
  }
  return { items, protein: Math.round(protein), energy: Math.round(energy) }
}
export const meals = recipes.map((m, id) => ({
  ...m,
  ...plate(id),
  id,
  alternative: alternatives[id],
  vegetarian: ![11, 14, 16].includes(id),
  toGo: [0, 3, 6, 7, 8, 9, 12, 15, 18, 21, 22, 23, 24].includes(id),
}))
export type Food = {
  start?: string
  weeks?: number
  meals?: Record<string, number>
  portions?: Record<string, number>
  scale?: Record<string, number>
  eaten?: Record<string, Portion>
  shop?: Record<string, number>
  favorites?: Record<number, boolean>
  skipSnack?: Record<number, boolean>
}
export const mealKey = (day: number, slot: number) => day + '-' + slot
export const week = (day: number) => Math.floor(day / 7)
// Jour civil UTC : un changement d’heure ne décale ni les menus ni les pesées.
const dayMs = 86_400_000
export function validFoodDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value
}
export function foodCalendar(data: Food, sportStart: string) {
  const start = data.start ?? sportStart
  const weeks = data.weeks ?? 8
  const days = weeks * 7
  const end = new Date(Date.parse(start) + (days - 1) * dayMs).toISOString().split('T')[0]
  return { start, weeks, end, days }
}
export function foodDay(data: Food, sportStart: string, dateISO: string) {
  return (Date.parse(dateISO) - Date.parse(data.start ?? sportStart)) / dayMs
}
export function inFoodPlan(data: Food, d: number) {
  return Number.isInteger(d) && d >= 0 && d < (data.weeks ?? 8) * 7
}
type SportPeriod = { start: string; weeks?: number }
export function foodNavigation(
  data: Food,
  sport: SportPeriod,
  sportDay: number,
  now: string,
  requestedDate?: string,
) {
  const plan = foodCalendar(data, sport.start)
  const separate = plan.start !== sport.start || plan.weeks !== (sport.weeks ?? 8)
  const requested = validFoodDate(requestedDate) ? foodDay(data, sport.start, requestedDate) : -1
  const actual = foodDay(data, sport.start, now)
  const entry = separate ? (inFoodPlan(data, requested) ? requested : actual) : sportDay
  return { separate, actual, index: Math.max(0, Math.min(plan.days - 1, entry)) }
}
export function minimumFoodWeeks(data: Food) {
  return Math.max(1, ...Object.keys(data.eaten ?? {}).map((k) => week(Number(k.split('-')[0])) + 1))
}
export function setFoodCalendar(data: Food, sportStart: string, start: string, weeks: number) {
  if (!validFoodDate(start) || !Number.isInteger(weeks) || weeks < minimumFoodWeeks(data) || weeks > 8)
    return false
  if (!validFoodDate(foodCalendar({ start, weeks }, sportStart).end)) return false
  if (Object.keys(data.eaten ?? {}).length && start !== (data.start ?? sportStart)) return false
  // Les menus et achats raccourcis restent disponibles en cas de prolongation.
  data.start = start
  data.weeks = weeks
  return true
}
export function eligible(id: number, slot: number) {
  return (
    Number.isInteger(id) &&
    (slot === 0 ? id >= 0 && id < 7 : slot === 3 ? id >= 21 && id < 25 : id >= 7 && id < 21)
  )
}
export function menu(data: Food, d: number) {
  if (!inFoodPlan(data, d)) return []
  const w = week(d),
    i = d % 7
  // Each week's permutation keeps 14 distinct lunches/dinners, mixing both pools.
  const a = 7 + ((i + 2 * w) % 7),
    b = 14 + ((i + 3 * w) % 7)
  const swap = (i + w) % 3 === 1
  const plan = [(d + w) % 7, swap ? b : a, swap ? a : b, 21 + (d % 4)]
  return plan.map((id, j) => data.meals?.[mealKey(d, j)] ?? id)
}
export function planned(data: Food, d: number): Portion[] {
  return menu(data, d).map((id, j) => ({
    id,
    ...(data.scale?.[mealKey(d, j)] ? { scale: data.scale[mealKey(d, j)] } : {}),
    qty: j === 3 && data.skipSnack?.[d] ? 0 : (data.portions?.[mealKey(d, j)] ?? 1),
  }))
}
export function protein(items: Portion[]) {
  return items.reduce((total, x) => total + plate(x.id, x.scale).protein * x.qty, 0)
}
export function energy(items: Portion[]) {
  return items.reduce((total, x) => total + plate(x.id, x.scale).energy * x.qty, 0)
}
// Le nombre de convives ne modifie pas les besoins d’une personne.
export function personalMenu(items: Portion[]) {
  return items.map((x) => ({ ...x, qty: Math.min(1, x.qty) }))
}
/** Une absence dans le journal ne vaut jamais un repas à zéro kcal. */
export function foodWeekReview(data: Food, w: number) {
  if (!Number.isInteger(w) || !inFoodPlan(data, w * 7)) return
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = w * 7 + i
    const plan = personalMenu(planned(data, day))
    const logged = slots.map((_, s) => data.eaten?.[mealKey(day, s)])
    const entries = logged.filter((x): x is Portion => !!x)
    const complete = plan.every((item, s) => !item.qty || !!logged[s])
    return { day, plan, entries, complete }
  })
  const complete = days.filter((x) => x.complete)
  const mean = (items: Portion[], count: number) => ({
    energy: Math.round(energy(items) / count),
    protein: Math.round(protein(items) / count),
  })
  return {
    days,
    planned: mean(
      days.flatMap((x) => x.plan),
      7,
    ),
    eaten: complete.length
      ? mean(
          complete.flatMap((x) => x.entries),
          complete.length,
        )
      : undefined,
    complete: complete.length,
    meals: days.reduce((n, x) => n + x.entries.length, 0),
  }
}
export function groceries(data: Food, w: number) {
  const all = new Map<string, { name: string; unit: string; qty: number; aisle: number; key: string }>()
  if (!Number.isInteger(w) || !inFoodPlan(data, w * 7)) return []
  for (let d = w * 7; d < w * 7 + 7; d++) {
    for (const { id, qty, scale } of planned(data, d)) {
      if (!qty) continue
      for (const [name, n, unit] of plate(id, scale).items) {
        all.set(name, {
          name,
          unit,
          qty: (all.get(name)?.qty || 0) + qty * n,
          aisle: ingredients[name].aisle,
          key: w + '-' + name,
        })
      }
    }
  }
  return [...all.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}
// A change to an unrelated ingredient never invalidates an existing check.
export function updatePlan(data: Food, d: number, slot: number, id: number, qty: number) {
  if (
    !inFoodPlan(data, d) ||
    !Number.isInteger(slot) ||
    slot < 0 ||
    slot > 3 ||
    !eligible(id, slot) ||
    !Number.isInteger(qty) ||
    qty > 12 ||
    qty < (slot === 3 ? 0 : 1)
  )
    throw Error('Repas ou quantité invalide')
  const k = mealKey(d, slot)
  ;(data.meals ??= {})[k] = id
  ;(data.portions ??= {})[k] = qty || 1
  if (slot === 3) (data.skipSnack ??= {})[d] = qty === 0
  if (!qty && data.scale) delete data.scale[k]
  keepChecks(data, d)
}
export function keepChecks(data: Food, d: number) {
  if (data.shop && inFoodPlan(data, d)) {
    const w = week(d),
      list = groceries(data, w)
    for (const key in data.shop) {
      if (key.startsWith(w + '-') && !list.some((x) => x.key === key && x.qty === data.shop![key]))
        delete data.shop[key]
    }
  }
}
function record(x: unknown): x is Record<string, any> {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}
const dayRe = /^(?:[0-9]|[1-4]\d|5[0-5])$/
function validSlot(k: string) {
  return dayRe.test(k.slice(0, -2)) && /-[0-3]$/.test(k)
}
function validQty(x: unknown) {
  return typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= 12
}
function validMap(m: unknown, check: (k: string, v: any) => boolean) {
  return m === undefined || (record(m) && Object.entries(m).every(([k, v]) => check(k, v)))
}
export function validFood(data: unknown): boolean {
  return (
    record(data) &&
    Object.keys(data).every((k) =>
      [
        'start',
        'weeks',
        'meals',
        'shop',
        'eaten',
        'favorites',
        'portions',
        'scale',
        'skipSnack',
      ].includes(k),
    ) &&
    (data.weeks === undefined ||
      (Number.isInteger(data.weeks) && data.weeks >= 1 && data.weeks <= 8)) &&
    (data.start === undefined ||
      (validFoodDate(data.start) && validFoodDate(foodCalendar(data, data.start).end))) &&
    validMap(data.meals, (k, v) => validSlot(k) && eligible(v, Number(k.at(-1)))) &&
    validMap(data.scale, (k, v) => validSlot(k) && scales.includes(v)) &&
    validMap(data.portions, (k, v) => validSlot(k) && validQty(v)) &&
    validMap(
      data.eaten,
      (k, v) =>
        validSlot(k) &&
        inFoodPlan(data, Number(k.slice(0, -2))) &&
        record(v) &&
        eligible(v.id, Number(k.at(-1))) &&
        validQty(v.qty) &&
        (v.scale === undefined || scales.includes(v.scale)),
    ) &&
    validMap(data.favorites, (k, v) => /^(?:[0-9]|1\d|2[0-4])$/.test(k) && typeof v === 'boolean') &&
    validMap(data.skipSnack, (k, v) => dayRe.test(k) && typeof v === 'boolean') &&
    validMap(
      data.shop,
      (k, v) =>
        /^[0-7]-/.test(k) &&
        Object.hasOwn(ingredients, k.slice(2)) &&
        Number.isInteger(v) &&
        v > 0 &&
        v < 100000,
    )
  )
}
export function migrateFood(v2: {
  meals: Record<string, number>
  shop: Record<string, boolean>
}): Food {
  if (
    !record(v2?.meals) ||
    !validFood({ meals: v2.meals }) ||
    !record(v2.shop) ||
    !validMap(v2.shop, (k, v) => /^[0-7]-(?:[0-9]|[1-4]\d|5[0-2])$/.test(k) && typeof v === 'boolean')
  ) {
    throw Error('Menu V2 invalide')
  }
  const migrated: Required<Pick<Food, 'meals' | 'shop'>> = { meals: { ...v2.meals }, shop: {} }
  for (let w = 0; w < 8; w++) {
    const checked = Object.keys(v2.shop).filter((k) => k.startsWith(w + '-') && v2.shop[k])
    if (!checked.length) continue
    // Restore the exact V2 menu of a checked week, then match the old sorted index.
    for (let d = w * 7; d < w * 7 + 7; d++) {
      const i = ((d % 7) + w) % 7
      ;[i, 7 + i, 14 + i, 21 + (i % 4)].forEach((id, j) => (migrated.meals[mealKey(d, j)] ??= id))
    }
    const list = groceries(migrated, w)
    for (const key of checked) {
      const item = list[Number(key.slice(2))]
      if (!item) throw Error('Liste V2 invalide')
      migrated.shop[item.key] = item.qty
    }
  }
  return migrated
}
