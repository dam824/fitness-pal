import {
  inFoodPlan,
  keepChecks,
  mealKey,
  planned,
  plate,
  scales,
  week,
  type Food,
  type Portion,
} from './food'
import type { DB } from './data'

const goals = {
  balance: { label: 'Équilibre', min: 1.2, max: 1.6 },
  fat: { label: 'Perte de masse grasse', min: 1.4, max: 1.8 },
  strength: { label: 'Force', min: 1.5, max: 1.9 },
  endurance: { label: 'Endurance', min: 1.2, max: 1.7 },
}
const equations = {
  male: {
    low: [753.07, -10.83, 6.5, 14.1],
    moderate: [581.47, -10.83, 8.3, 14.94],
    high: [1004.82, -10.83, 6.52, 15.91],
  },
  female: {
    low: [584.9, -7.01, 5.72, 11.71],
    moderate: [575.77, -7.01, 6.6, 12.14],
    high: [710.25, -7.01, 6.54, 12.34],
  },
}
function latest(profile: DB, day: number, data: Food) {
  const dayMs = 86_400_000
  const mealDate = Date.parse(data.start ?? profile.cycles.at(-1)!.start) + day * dayMs
  let date = -Infinity,
    weight = profile.base
  for (const cycle of profile.cycles) {
    const start = Date.parse(cycle.start)
    const duration = cycle.weeks ?? 8
    if (start > mealDate) continue
    for (const [d, log] of Object.entries(cycle.logs)) {
      if (Number(d) >= duration * 7) continue
      const timestamp = start + Number(d) * dayMs
      if (log.weight != null && timestamp <= mealDate && timestamp >= date) {
        weight = log.weight
        date = timestamp
      }
    }
  }
  return {
    weight,
    measured: Number.isFinite(date),
    measuredDate: Number.isFinite(date) ? new Date(date).toISOString().slice(0, 10) : undefined,
  }
}
/** Santé Canada, tableaux du 19 novembre 2025, adultes hors grossesse et allaitement. */
export function targets(profile: DB, day: number, data = profile.cycles.at(-1)!.food) {
  if (!inFoodPlan(data, day)) return
  const { age, height, sex, activity, objective = 'balance', goal } = profile
  const { weight, measured, measuredDate } = latest(profile, day, data)
  const bmi = weight / (height / 100) ** 2
  // Refuser une réduction automatique sur des données incertaines ou hors du périmètre choisi.
  if (
    ![age, height, weight].every(Number.isFinite) ||
    age < 19 ||
    age > 64 ||
    bmi < 18.5 ||
    bmi >= 35 ||
    height < 135 ||
    height > 220 ||
    !activity
  )
    return
  const g = goals[objective]
  const min = Math.round(weight * g.min),
    max = Math.round(weight * g.max)
  const maintenance = (s: 'male' | 'female') => {
    const [a, b, c, d] = equations[s][activity]
    return a + b * age + c * height + d * weight
  }
  const round = (n: number) => Math.round(n / 50) * 50
  const estimates = (['female', 'male'] as const)
    .map((s) => round(maintenance(s)))
    .sort((a, b) => a - b)
  const known = sex === 'male' || sex === 'female'
  const baseline = known ? maintenance(sex) : null
  const reduction =
    baseline && objective === 'fat' && bmi >= 25 && goal < weight && goal / (height / 100) ** 2 >= 18.5
      ? Math.min(150, 0.05 * baseline)
      : 0
  return {
    label: g.label,
    min,
    max,
    weight,
    measured,
    measuredDate,
    estimates,
    maintenance: baseline ? round(baseline) : null,
    energy: baseline ? round(baseline - reduction) : null,
  }
}
export type Targets = NonNullable<ReturnType<typeof targets>>
/** Comparer des tailles d’assiette réalisables, sans changer de recette ni fractionner les œufs. */
export function proposal(data: Food, day: number, target: Targets | undefined) {
  if (
    !inFoodPlan(data, day) ||
    !target?.energy ||
    [0, 1, 2, 3].some((s) => data.eaten?.[mealKey(day, s)])
  )
    return
  const portions = planned(data, day)
  const wanted = target.energy
  const candidates = portions.map((p) =>
    p.qty === 0
      ? [{ energy: 0, protein: 0, scale: 100 }]
      : scales.map((scale) => {
          const { energy, protein } = plate(p.id, scale)
          return { energy, protein, scale }
        }),
  )
  // Ne pas promettre un ajustement lorsque la combinaison des plats le rend irréaliste.
  const minProtein = Math.round(1.2 * target.weight)
  const maxProtein = Math.floor(2 * target.weight)
  const energyTolerance = Math.min(150, wanted * 0.05)
  const floor = Math.max(wanted - energyTolerance, (target.maintenance ?? wanted) - 150)
  let bestScore = Infinity
  let best: Portion[] = []
  for (const a of candidates[0])
    for (const b of candidates[1])
      for (const c of candidates[2])
        for (const d of candidates[3]) {
          const kcal = a.energy + b.energy + c.energy + d.energy,
            grams = a.protein + b.protein + c.protein + d.protein
          if (
            grams < minProtein ||
            grams > maxProtein ||
            kcal < floor ||
            kcal > wanted + energyTolerance
          )
            continue
          const proteinGap = Math.max(0, target.min - grams, grams - target.max)
          const score =
            ((kcal - wanted) / 38) ** 2 +
            (proteinGap / 10) ** 2 +
            ((a.scale - 100) ** 2 +
              (b.scale - 100) ** 2 +
              (c.scale - 100) ** 2 +
              (d.scale - 100) ** 2) /
              1350
          if (score < bestScore) {
            bestScore = score
            const scales = [a.scale, b.scale, c.scale, d.scale]
            best = portions.map((p, i) => ({ ...p, scale: scales[i] }))
          }
        }
  return best.length ? best : undefined
}
function setSizes(data: Food, day: number, suggestion?: Portion[]) {
  if (!inFoodPlan(data, day) || [0, 1, 2, 3].some((s) => data.eaten?.[mealKey(day, s)])) return
  const map = (data.scale ??= {})
  for (let i = 0; i < 4; i++) {
    const k = mealKey(day, i),
      next = suggestion?.[i]?.scale ?? 100
    if (next === 100) delete map[k]
    else map[k] = next
  }
}
export function adjustDay(data: Food, day: number, suggestion?: Portion[]) {
  setSizes(data, day, suggestion)
  keepChecks(data, day)
}
export function proposeWeek(data: Food, day: number, profile: DB) {
  if (!inFoodPlan(data, day)) return []
  return Array.from({ length: 7 }, (_, i) => {
    const date = week(day) * 7 + i
    const current = planned(data, date)
    const goal = targets(profile, date, data)
    const suggestion = proposal(data, date, goal)
    const logged = current.some((_, slot) => data.eaten?.[mealKey(date, slot)])
    const differs = suggestion?.some((p, s) => (current[s].scale ?? 100) !== p.scale)
    const reason = logged
      ? 'Repas enregistré'
      : !suggestion
        ? 'À composer'
        : !differs
          ? 'Déjà ajusté'
          : ''
    return { date, suggestion, reason }
  })
}
export function adjustWeek(
  data: Food,
  day: number,
  options: ReturnType<typeof proposeWeek>,
  selected: number[],
) {
  if (!inFoodPlan(data, day)) return
  for (const { date, suggestion, reason } of options) {
    if (suggestion && !reason && week(date) === week(day) && selected.includes(date))
      setSizes(data, date, suggestion)
  }
  // Ne décocher que les quantités modifiées au terme de toute l’opération.
  keepChecks(data, day)
}
