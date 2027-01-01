import { moves } from './moves'
import { fmt, short, type Cycle, type DB, type Log, type historyRows } from './data'
import { plan, type Kind, type Plan } from './sport'

export type Objective = DB['objective']
type SessionRow = ReturnType<typeof historyRows>[number]
export const objectives: Record<Objective, string> = {
  balance: 'Équilibre',
  strength: 'Force',
  endurance: 'Endurance',
  fat: 'Perte de masse grasse',
}
const force = (k: Kind) => 'ABCX'.includes(k)
const mob = (k: Kind) => 'MN'.includes(k)
const count = (n: number, s: string) => n + ' ' + s + (n > 1 ? 's' : '')
export const number = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 })
export const minutes = (n: number) => number(n) + ' min'

// Sans valeur saisie, on ne peut pas déduire une absence d'activité.
export function sumKnown(values: (number | undefined)[]) {
  const measured = values.filter((v): v is number => v != null)
  return measured.length ? Math.round(measured.reduce((a, b) => a + b) * 100) / 100 : null
}

export function weekReview(c: Cycle, w: number, profile: DB) {
  const goal = profile.objective || 'balance'
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = w * 7 + i,
      kind = c.kinds[d],
      log: Log | undefined = c.logs[d]
    const optional = (kind === 'C' || c.box[d] === 'C') && (w === 0 || w === 3)
    const done = !!log?.done && (force(kind) || mob(kind))
    const title = plan(d, log?.level ?? 1, kind, c.assessment).title
    const date = fmt(c.start, d, { weekday: 'short', day: 'numeric', month: 'long' })
    const status = done
      ? 'séance réalisée'
      : log?.walk
        ? 'sortie enregistrée'
        : log
          ? 'bilan enregistré'
          : 'voir la journée'
    return {
      d,
      kind,
      optional,
      done,
      log,
      date,
      label: date + ', ' + title + ', ' + status,
      weekday: fmt(c.start, d, { weekday: 'short' }).slice(0, 2),
      num: fmt(c.start, d, { day: 'numeric' }),
    }
  })
  const slots = days.filter((x) => !x.optional && (force(x.kind) || mob(x.kind)))
  const logs = days.flatMap((day) => (day.log ? [day.log] : []))
  const completed = days.filter((day) => day.done).length
  const sessionTime = sumKnown(logs.flatMap((l) => [l.walk, l.mins]))
  const optionalCompleted = days.filter((x) => x.optional && x.done).length
  const activity = profile.activity || 'moderate'
  const outings = activity === 'low' ? 2 : 3
  const easyMinutes = [15, 15, 20, 20, 20, 25, 25, 30][w]
  const formula = {
    balance: {
      name: 'Séances du programme',
      target: slots.length,
      actual: slots.filter((x) => x.done).length,
      unit: 'séances',
      reason: optionalCompleted
        ? 'Séance facultative réalisée en plus.'
        : days.some((x) => x.optional)
          ? 'La séance facultative reste libre.'
          : 'Force, box et mobilité.',
    },
    strength: {
      name: 'Force et box',
      target: slots.filter((x) => force(x.kind)).length,
      actual: slots.filter((x) => force(x.kind) && x.done).length,
      unit: 'séances',
      reason: days.some((x) => x.optional)
        ? 'La troisième séance reste facultative.'
        : 'Garde un jour facile entre deux efforts intenses.',
    },
    fat: {
      name: 'Jours de marche ou de vélo',
      actual: logs.filter((l) => l.walk && l.walk > 0).length,
      target: outings,
      unit: 'jours',
      reason: 'Un trajet, même court, compte pour la journée.',
    },
    endurance: {
      name: 'Marche et vélo',
      actual: sumKnown(logs.map((l) => l.walk)),
      target: outings * easyMinutes,
      unit: 'min',
      reason:
        'Repère souple de ' + outings + ' sorties de ' + easyMinutes + ' min, à fractionner si besoin.',
    },
  }[goal]
  const result = formula.actual
  const reached = result != null && result >= formula.target
  return {
    days,
    completed,
    sessionTime,
    goal,
    formula,
    reached,
    range: short(c.start, w * 7) + ' – ' + short(c.start, w * 7 + 6),
  }
}

export function dailyCue(profile: DB, day: number, p: Plan, previous?: SessionRow) {
  const objective = profile.objective || 'balance'
  const c = profile.cycles.at(-1)!
  const entry = c.logs[day]
  const cue = (text: string, title = objectives[objective], caution = false) => ({
    title,
    text,
    caution,
  })
  const logs = Object.values(c.logs)
    .filter((l) => l.day <= day && l.day >= day - 3)
    .sort((a, b) => b.day - a.day)
  const pain = logs.find((l) => l.pain || l.after === 'worse')
  if (pain)
    return cue(
      'Gêne notée le ' +
        short(c.start, pain.day).replace(/\.$/, '') +
        '. Si elle persiste, laisse le geste de côté et demande un avis médical avant de le reprendre.',
      'Priorité à la récupération',
      true,
    )
  if (entry?.done && entry.after !== 'tired') {
    if (entry.rpe != null && entry.rpe >= 9)
      return cue(
        'Tu as noté ' +
          entry.rpe +
          '/10 d’effort. Laisse la récupération guider ta prochaine séance et note ton état le lendemain.',
        'Après la séance',
      )
    if (!entry.after)
      return cue(
        'Demain, note comment tu récupères. Ce repère aidera à ajuster le prochain effort.',
        'Après la séance',
      )
    return cue(
      'Tu as renseigné ta récupération. Compare tes sensations lors du prochain passage à la même charge.',
      'Bilan complet',
    )
  }
  const tired = logs.find(
    (l) => l.day >= day - 2 && (l.after === 'tired' || (l.rpe ?? 0) >= 9 || (l.feel ?? 5) <= 2),
  )
  if (tired)
    return cue(
      'Le ' +
        short(c.start, tired.day) +
        ', tu as signalé ' +
        (tired.after === 'tired'
          ? 'de la fatigue'
          : tired.rpe != null && tired.rpe >= 9
            ? 'un effort de ' + tired.rpe + '/10'
            : 'une séance difficile') +
        '. Si tu manques encore d’énergie, privilégie le repos.',
      'Récupération',
      true,
    )
  if (p.kind === 'R' || p.kind === 'W') {
    if (entry?.walk)
      return cue(
        minutes(entry.walk) + ' enregistrées. Garde le reste de la journée libre.',
        'Sortie du jour',
      )
    if (objective === 'endurance' || objective === 'fat')
      return cue(
        'Si tu en as envie, marche ou pédale à une allure qui te permet de parler facilement. Le repos complet reste une option.',
      )
    return cue(
      'Laisse les muscles sollicités récupérer. Un entraînement manqué peut rester derrière toi.',
      'Repos',
    )
  }
  if (p.kind === 'X')
    return cue(
      'Précise ton objectif et les efforts de la semaine au coach. Ce cours prend la place du WOD maison.',
    )
  if (mob(p.kind))
    return cue(
      p.kind === 'N' && p.steps.some((s) => s.items.some((it) => it.id === 'cat'))
        ? 'Si l’appui sur les genoux est inconfortable, fais le dos rond assis, les mains sur les cuisses.'
        : 'Alterner les côtés aide à repérer une différence d’aisance. Reste dans une amplitude confortable.',
      'Mobilité',
    )
  if (Math.floor(day / 7) === 3)
    return cue(
      p.kind === 'B'
        ? 'Les quotas diminuent. Garde les secondes libres pour respirer.'
        : 'Après chaque tour, prends 30 secondes de récupération dans les dix minutes du WOD.',
      'Semaine allégée',
    )
  if (objective === 'strength') {
    const first = p.steps.find((s) => s.mode === 'strength')!.items[0]
    if (!['strict', 'hinge1', 'hollow'].includes(first.id))
      return cue(
        moves[first.id].name +
          ' · ' +
          first.dose +
          '. Garde une amplitude confortable sur les quatre séries.',
      )
    if (first.id === 'strict')
      return cue(
        'Vise 4 séries de ' +
          count(first.reps, 'pompe') +
          '. Descends en 3 s et marque 1 s en bas. Arrête la série si le bassin tombe.',
      )
    if (first.id === 'hollow')
      return cue(
        'Sur les ' +
          first.reps +
          ' s de tenue, garde le bas du dos au sol. Replie les jambes dès que le contact se perd.',
      )
    return cue(
      'Fais ' +
        first.reps +
        ' soulevés par côté, charge près de la jambe. Arrête la série avant de perdre le contrôle du dos.',
    )
  }
  if (objective === 'endurance') {
    const laps = previous?.log.laps
    if (laps && laps.length >= 2 && laps.length === previous?.log.rounds) {
      const delta = laps.at(-1)! - laps[0]
      if (delta > 0)
        return cue(
          'Le dernier tour a pris ' +
            delta +
            ' s de plus que le premier. Pars plus doucement pour garder une cadence régulière.',
        )
      return cue(
        'Ton dernier tour était aussi rapide ou plus rapide que le premier. Reprends cette cadence si elle reste confortable.',
      )
    }
    return cue(
      p.kind === 'B'
        ? 'Garde une allure reproductible sur les dix minutes. Utilise le temps libre pour retrouver ton souffle.'
        : 'Valide chaque tour pour repérer les écarts de temps au bilan. Choisis une allure régulière dès le départ.',
    )
  }
  if (objective === 'fat')
    return cue(
      'Garde une exécution nette en force. Les jours de marche ou de vélo comptent aussi dans ton suivi.',
    )
  if (profile.activity === 'low')
    return cue(
      'Commence à un rythme confortable. Si les séries demandent plus de 45 s, essaie le niveau Allégé.',
    )
  return cue(
    p.optional
      ? 'Cette séance est facultative. Décide selon ta récupération et garde une marge sur chaque série.'
      : p.focus,
  )
}

// Mesure le progrès réellement comparable. Les secondes du For Time ne sont jamais soustraites à des reps.
export function recordProgress(best: SessionRow, all: SessionRow[]) {
  const matched = all.filter((x) => x.log.done && x.value != null && x.protocol === best.protocol)
  const baseline = matched.at(-1)
  if (matched.length < 2 || !baseline || best.value == null || baseline.value == null) return null
  const delta = best.value - baseline.value
  if (delta === 0) return 'Premier score toujours en tête'
  if (best.plan.kind === 'C' && best.log.time != null) {
    if (baseline.log.time == null) return 'Objectif de tours atteint'
    return count(delta, 'seconde') + ' gagnée' + (delta === 1 ? '' : 's') + ' depuis le premier test'
  }
  if (best.plan.kind === 'B') return '+' + count(delta, 'minute') + ' depuis le premier test'
  return '+' + count(delta, 'rep') + ' depuis le premier test'
}
