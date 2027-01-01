/** Les indices sont relatifs au premier jour du cycle, quelle que soit sa date. */
export type Kind = 'A' | 'B' | 'C' | 'M' | 'N' | 'X' | 'R' | 'W'
export type Level = 0 | 1 | 2
export type Assessment = {
  objective: 'balance' | 'fat' | 'strength' | 'endurance'
  frequency: 0 | 1 | 2
  push: 0 | 1 | 2
  stamina: 0 | 1 | 2
  weight: boolean
}

export function validAssessment(value: unknown): value is Assessment {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const a = value as Assessment
  return (
    Object.keys(a).length === 5 &&
    ['objective', 'frequency', 'push', 'stamina', 'weight'].every((k) => Object.hasOwn(a, k)) &&
    ['balance', 'fat', 'strength', 'endurance'].includes(a.objective) &&
    [a.frequency, a.push, a.stamina].every((n) => [0, 1, 2].includes(n)) &&
    typeof a.weight === 'boolean'
  )
}

export function suggestedLevel(a?: Assessment): Level {
  if (!a) return 1
  if (a.frequency === 0 || a.stamina === 0 || a.push < 2) return 0
  return a.frequency === 2 && a.stamina === 2 ? 2 : 1
}
export type Prescription = {
  id: string
  reps: number
  unit: string
  kg?: number
  dose: string
}
export type Step = {
  block: string
  seconds: number
  items: Prescription[]
  mode: 'guided' | 'strength' | 'rest' | 'amrap' | 'emom' | 'time'
  round: number
  total: number
}
export type Plan = {
  kind: Kind
  title: string
  optional: boolean
  focus: string
  effort: number
  steps: Step[]
  wod: Prescription[]
  format: string
  per: number
  rounds: number
  protocol: string
}

type Home = 'A' | 'B' | 'C'
const cycle: Kind[] = ['A', 'M', 'R', 'B', 'N', 'C', 'R']
const sessions: Record<Kind, [string, string, string[]]> = {
  A: ['Le repère', 'AMRAP', ['strict', 'row', 'step', 'goblet', 'climber']],
  B: ['Le moteur', 'EMOM', ['hinge1', 'pike', 'split', 'tap', 'row', 'air']],
  C: ['Le sprint', 'For Time', ['hollow', 'row', 'thruster', 'beast', 'strict', 'boxer']],
  M: ['Hanches et tronc', 'Mobilité', ['lizard', 'shift', 'hinge', 'bridge', 'hollow', 'side']],
  N: ['Dos et épaules', 'Mobilité', ['cat', 'rotate', 'wall', 'lizard', 'reach', 'side']],
  X: ['CrossFit en box', 'À la box', []],
  R: ['Repos complet', 'Récupération', []],
  W: ['Marche libre', 'Récupération', []],
}

// Les deux premières colonnes sont les séries de force. Les suivantes composent le WOD.
const targets: Record<Home, number[][]> = {
  A: [
    [3, 6, 3, 6, 12],
    [4, 8, 5, 10, 16],
    [6, 10, 6, 12, 24],
  ],
  B: [
    [4, 2, 4, 8, 4, 4],
    [6, 3, 6, 10, 5, 6],
    [7, 5, 8, 12, 6, 8],
  ],
  C: [
    [15, 6, 6, 8, 2, 16],
    [25, 8, 8, 10, 4, 24],
    [35, 10, 10, 12, 6, 28],
  ],
}
const weeks = [
  'Garde deux répétitions en réserve en force. Note ton premier score à une allure régulière.',
  'Reprends les mêmes variantes. Repère le moment où ta cadence change.',
  'La première série de chaque duo de force progresse. Arrête-toi si le geste se dégrade.',
  'Semaine allégée. Les séries de force sont plus courtes.',
  'Retrouve les séries de la troisième semaine. Garde deux répétitions en réserve.',
  'À volume égal, soigne la fin de chaque répétition. Garde la même amplitude du début à la fin.',
  'Garde une cadence régulière. Compare le premier et le dernier passage si tu récupères bien.',
  'Refais le test de départ avec le même niveau, la même charge et les mêmes variantes.',
]

export function kindAt(day: number): Kind {
  if (!Number.isInteger(day) || day < 0 || day >= 56) throw new RangeError('Jour hors du cycle')
  return cycle[day % 7]
}

function isHome(k: Kind): k is Home {
  return k === 'A' || k === 'B' || k === 'C'
}

export function checkSchedule(kinds: Kind[]): string {
  if (!kinds.length || kinds.length % 7 || kinds.length > 56) return 'Choisis des semaines entières.'
  for (let i = 0; i < kinds.length; i += 7) {
    const week = kinds.slice(i, i + 7)
    const home = week.filter(isHome)
    const box = week.filter((k) => k === 'X').length
    if (box > 2) return 'Deux séances en box maximum par semaine.'
    if (home.length + box !== 3 || new Set(home).size !== home.length)
      return 'Garde trois créneaux distincts de force ou de box cette semaine.'
    if (
      !week.includes('M') ||
      !week.includes('N') ||
      week.filter((k) => k === 'R' || k === 'W').length !== 2
    )
      return 'Garde deux séances de mobilité différentes et deux jours de récupération.'
  }
  const intense = (k: Kind) => isHome(k) || k === 'X'
  if (kinds.some((k, i) => i > 0 && intense(k) && intense(kinds[i - 1])))
    return 'Prévois un jour facile entre deux séances de force ou de box.'
  return ''
}

function guided(id: string, seconds = 45): Prescription {
  const alternate = ['lizard', 'side', 'shift', 'rotate'].includes(id)
  // Les élévations et flexions de bras sont simultanées et toujours à vide.
  const warmCue =
    id === 'frontRaise'
      ? ' · à hauteur d’épaule'
      : id === 'curl'
        ? ' · bras ensemble, à vide'
        : id === 'overhead'
          ? ' · sans charge'
          : ''
  const dose =
    id === 'hollow'
      ? '3 × 10 s · repos 5 s'
      : id === 'cat'
        ? '45 s · ou assis'
        : seconds + ' s' + (alternate ? ' · alterne' : warmCue)
  return { id, reps: seconds, unit: 's', dose }
}

const repCues: Record<string, string> = {
  step: ' · sans saut',
  march: ' · 1 pas = 1',
  calfRaise: ' · sans rebond',
  halfSquat: ' · 2 s en bas',
  wallPush: ' · au mur',
  crunch: ' · lentement',
}

function prescribe(id: string, reps: number, strength: boolean): Prescription {
  const unit =
    id === 'hollow'
      ? 's'
      : id === 'row'
        ? 'par bras'
        : id === 'hinge1'
          ? 'par côté'
          : ['climber', 'tap', 'split', 'beast', 'boxer', 'march', 'shift', 'rotate'].includes(id)
            ? 'au total'
            : reps === 1
              ? 'rep'
              : 'reps'
  const weighted = ['row', 'hinge1', 'goblet', 'thruster'].includes(id)
  const cue = strength && id === 'strict' ? ' · 3 s ↓ + 1 s' : (repCues[id] ?? '')
  const dose = reps + ' ' + unit + (weighted ? ' · 8 kg' : cue)
  return weighted ? { id, reps, unit, dose, kg: 8 } : { id, reps, unit, dose }
}

function quotas(k: Home, level: Level, week: number) {
  const n = [...targets[k][level]]
  if (week === 3) {
    // Réduire la force au même niveau, sans modifier la taille des tours libres A et C.
    n[0] = k === 'C' ? n[0] - 5 : Math.max(1, n[0] - 2)
    n[1] = Math.max(1, n[1] - (k === 'B' ? 1 : 2))
    if (k === 'B') {
      n[2] -= 2
      n[3] -= 2
      n[4] -= 1
      n[5] -= 2
    }
  } else if ([2, 4, 5, 6].includes(week)) {
    // Un seul levier. La durée de travail reste plafonnée, même en Plus.
    n[0] += k === 'C' ? 5 : 1
  }
  return n
}

type Objective = Assessment['objective']
type Circuits = Record<Objective, Record<Home, string[]>>

// Deux gestes de force, puis un tour (A, C) ou les deux paires du WOD (B).
// Les tours libres ne contiennent ni tenue en secondes ni dose par bras ou par côté.
const trained: Circuits = {
  balance: { A: sessions.A[2], B: sessions.B[2], C: sessions.C[2] },
  strength: {
    A: ['strict', 'row', 'split', 'tap', 'goblet'],
    B: ['hinge1', 'strict', 'split', 'beast', 'row', 'air'],
    C: ['hollow', 'row', 'goblet', 'tap', 'strict', 'split'],
  },
  fat: {
    A: ['strict', 'row', 'step', 'air', 'boxer'],
    B: ['goblet', 'tap', 'split', 'boxer', 'row', 'climber'],
    C: ['bridge', 'row', 'step', 'climber', 'air', 'boxer'],
  },
  endurance: {
    A: ['split', 'row', 'step', 'climber', 'boxer'],
    B: ['hinge1', 'tap', 'air', 'boxer', 'row', 'climber'],
    C: ['hollow', 'row', 'air', 'tap', 'step', 'boxer'],
  },
}

// En reprise, la poussée se fait debout, au mur. Les élévations des talons
// et le demi-squat avec pause restent en force, hors de la course au score.
// Les binômes de 45 s du WOD B restent entièrement debout.
const restart: Circuits = {
  balance: {
    A: ['wallPush', 'row', 'air', 'boxer', 'hinge'],
    B: ['calfRaise', 'row', 'air', 'rotate', 'hinge', 'march'],
    C: ['halfSquat', 'row', 'reach', 'march', 'bridge', 'crunch'],
  },
  strength: {
    A: ['wallPush', 'row', 'air', 'bridge', 'crunch'],
    B: ['halfSquat', 'row', 'hinge', 'reach', 'shift', 'boxer'],
    C: ['calfRaise', 'row', 'air', 'march', 'wallPush', 'hinge'],
  },
  fat: {
    A: ['halfSquat', 'row', 'march', 'boxer', 'hinge'],
    B: ['calfRaise', 'row', 'wallPush', 'boxer', 'air', 'march'],
    C: ['wallPush', 'row', 'air', 'boxer', 'bridge', 'crunch'],
  },
  endurance: {
    A: ['calfRaise', 'row', 'march', 'air', 'boxer'],
    B: ['wallPush', 'row', 'march', 'air', 'boxer', 'reach'],
    C: ['halfSquat', 'row', 'march', 'boxer', 'air', 'hinge'],
  },
}
const preparation: Record<Objective, string[]> = {
  balance: ['boxer', 'hinge', 'air', 'tap'],
  strength: ['march', 'wall', 'hinge', 'air'],
  fat: ['march', 'hinge', 'air', 'boxer'],
  endurance: ['march', 'rotate', 'air', 'boxer'],
}
// Les deux autres jours sollicitent d'autres articulations sans ajouter de charge.
const easyPreparation: Record<Home, Record<Objective, string[]>> = {
  A: {
    balance: ['march', 'frontRaise', 'hinge', 'reach'],
    strength: ['march', 'wall', 'curl', 'hinge'],
    fat: ['march', 'rotate', 'frontRaise', 'air'],
    endurance: ['march', 'curl', 'rotate', 'boxer'],
  },
  B: {
    balance: ['march', 'curl', 'hinge', 'rotate'],
    strength: ['march', 'frontRaise', 'air', 'rotate'],
    fat: ['march', 'hinge', 'curl', 'boxer'],
    endurance: ['march', 'frontRaise', 'hinge', 'reach'],
  },
  C: {
    balance: ['boxer', 'rotate', 'wall', 'air'],
    strength: ['march', 'hinge', 'frontRaise', 'reach'],
    fat: ['march', 'curl', 'reach', 'hinge'],
    endurance: ['boxer', 'wall', 'hinge', 'air'],
  },
}
const intention: Record<Objective, string> = {
  balance: 'Alterne contrôle et souffle régulier.',
  strength: 'Contrôle chaque descente et garde deux répétitions de marge.',
  fat: 'Cherche une allure que tu pourras répéter toute la semaine.',
  endurance: 'Pars assez doucement pour tenir une cadence régulière pendant dix minutes.',
}

// La dose suit le geste, jamais la position du geste remplacé dans la séance.
// Les mouvements alternés gardent des nombres pairs et la tenue reste inférieure à 45 s.
const doseByMove: Record<string, [number, number, number]> = {
  strict: [3, 4, 5],
  pike: [2, 3, 4],
  hollow: [10, 20, 30],
  row: [5, 7, 8],
  hinge1: [4, 5, 6],
  goblet: [5, 7, 9],
  thruster: [4, 6, 8],
  split: [4, 6, 8],
  air: [6, 8, 10],
  step: [3, 4, 5],
  tap: [6, 8, 10],
  beast: [6, 8, 10],
  climber: [10, 14, 18],
  boxer: [12, 18, 24],
  march: [12, 18, 24],
  hinge: [5, 7, 9],
  bridge: [6, 8, 10],
  wall: [4, 6, 8],
  reach: [3, 4, 5],
  shift: [4, 6, 8],
  rotate: [6, 8, 10],
  wallPush: [5, 7, 9],
  halfSquat: [4, 5, 6],
  calfRaise: [5, 6, 8],
  crunch: [5, 7, 9],
}
const paired = ['tap', 'beast', 'split', 'climber', 'boxer', 'march', 'shift', 'rotate']

function personalised(k: Home, level: Level, week: number, a: Assessment) {
  const gentle = suggestedLevel(a) === 0
  const reduced = a.stamina === 0 || a.frequency === 0
  // S1, S2 et S8 partagent le même étalon. Une seule évolution par phase.
  const progression = [2, 4, 5, 6].includes(week)
  const alternate = week === 5 || week === 6
  const benchmark = !gentle && a.objective === 'balance' && a.weight && !alternate
  const warm = [...(gentle ? easyPreparation[k] : preparation)[a.objective]]
  if (a.stamina === 0 && warm.includes('air')) warm[warm.indexOf('air')] = 'side'
  if (!gentle && !benchmark) {
    if (k === 'B') warm[2] = 'frontRaise'
    if (k === 'C') warm[2] = 'overhead'
    if (k === 'A' && a.objective === 'strength') warm[1] = 'curl'
  }
  if (alternate) [warm[1], warm[2]] = [warm[2], warm[1]]
  const ids = [...(gentle ? restart : trained)[a.objective][k]]
  if (reduced && ids.includes('shift')) ids[ids.indexOf('shift')] = 'march'
  if (!a.weight) {
    for (let i = 0; i < ids.length; i++) {
      if (ids[i] === 'row') {
        if (i >= 2) ids[i] = ids.includes('hinge') ? 'march' : 'hinge'
        else if (gentle) {
          if (k === 'A') ids[i] = ids.includes('bridge') ? 'wall' : 'bridge'
          else if (k === 'B') ids[i] = a.push > 0 && a.stamina > 0 ? 'hollow' : 'wall'
          else ids[i] = ids.includes('crunch') ? 'hinge' : 'crunch'
        } else ids[i] = ids.includes('bridge') ? 'hollow' : 'bridge'
      } else if (ids[i] === 'hinge1') ids[i] = 'hinge'
      else if (ids[i] === 'goblet' || ids[i] === 'thruster') ids[i] = 'air'
    }
  }
  // En S6 et S7, changer le point de départ du circuit ou inverser les deux paires.
  if (alternate) ids.push(...ids.splice(2, k === 'B' ? 2 : 1))
  const doses = benchmark
    ? quotas(k, level, week)
    : ids.map((id, i) => {
        const strength = i < 2
        let n = doseByMove[id][level]
        if (k === 'B' && !strength) n = Math.round(n * 0.7)
        if (gentle) n *= reduced ? 0.6 : 0.8
        if (week === 3 && (strength || k === 'B')) n *= 0.65
        const step = paired.includes(id) ? 2 : id === 'hollow' ? 5 : 1
        n = Math.max(step, Math.round(n / step) * step)
        if (progression && i === 0 && !reduced) n += step
        if (id === 'strict') n = Math.min(n, strength ? 5 : 4)
        return n
      })
  const cue = gentle
    ? a.stamina === 0
      ? 'Fais des pauses dès que ton souffle s’accélère.'
      : a.frequency === 0
        ? 'Pour ta reprise, garde une amplitude facile.'
        : 'Travaille sans prendre appui sur les mains au sol.'
    : ''
  const focus = [
    intention[a.objective],
    ids.includes('calfRaise') ? 'Monte sans rebond. Arrête si le tendon est douloureux.' : cue,
    alternate
      ? 'Le circuit démarre sur un autre geste.'
      : week === 2 && reduced
        ? 'Garde les mêmes doses et prends le temps de récupérer.'
        : week === 2 && !benchmark && ids[0] === 'strict' && level === 2
          ? 'Garde la même dose et soigne la pause en bas.'
          : weeks[week],
  ]
    .filter(Boolean)
    .join(' ')
  return { warm, ids, doses, benchmark, focus, gentle, reduced }
}

export function plan(day: number, level: Level, kind?: Kind, assessment?: Assessment): Plan {
  const initial = kindAt(day)
  const k = kind ?? initial
  if (assessment !== undefined && !validAssessment(assessment)) throw new RangeError('Profil inconnu')
  if (![0, 1, 2].includes(level) || !Object.hasOwn(sessions, k)) throw new RangeError('Choix inconnu')
  const week = Math.floor(day / 7)
  const [title, format, ids] = sessions[k]
  const steps: Step[] = []
  const result: Plan = {
    kind: k,
    title,
    format,
    steps,
    optional: k === 'C' && (week === 0 || week === 3),
    effort: 0,
    focus: '',
    wod: [],
    per: 0,
    rounds: 0,
    protocol: k,
  }
  // Chaque pause garde le numéro de la minute qui vient de se terminer.
  // Son aperçu est ajouté une fois la suite des blocs connue.
  function minute(
    block: string,
    mode: 'guided' | 'strength' | 'emom',
    items: Prescription[],
    round: number,
    total: number,
  ) {
    steps.push({ block, mode, items, seconds: 45, round, total })
    steps.push({ block, mode: 'rest', items: [], seconds: 15, round, total })
  }
  if (isHome(k)) {
    const adapted = assessment && personalised(k, level, week, assessment)
    const doses = adapted?.doses ?? quotas(k, level, week)
    const items = (adapted?.ids ?? ids).map((id, i) => prescribe(id, doses[i], i < 2))
    const wod = items.slice(2)
    result.wod = wod
    result.rounds = k === 'C' ? level + 3 : 0
    // En EMOM la mesure est le nombre de minutes, pas un nombre de répétitions par tour.
    if (k !== 'B') result.per = wod.reduce((sum, item) => sum + item.reps, 0)
    result.effort = week === 3 ? 5 : level === 0 ? 6 : [7, 7, 8, 5, 7, 8, 8, 8][week]
    if (adapted?.gentle) result.effort = (adapted.reduced ? 4 : 5) - (week === 3 ? 1 : 0)
    result.focus =
      (adapted?.focus ?? weeks[week]) +
      (week === 3
        ? k === 'B'
          ? ' Les deux quotas par minute baissent aussi.'
          : ' Récupère 30 s après chaque tour.'
        : '')
    // Le numéro de semaine seul ne permet pas de reconnaître un test identique.
    // Les variantes et charges effectivement déclarées restent à comparer au bilan.
    result.protocol = ['v3', k, level, doses.join('.'), week === 3 ? 'léger' : 'normal'].join('/')
    const warm = adapted?.warm ?? ['boxer', 'hinge', 'air', 'tap']
    if (adapted && !adapted.benchmark) {
      result.protocol = [
        'v4',
        k,
        level,
        warm.join('.'),
        items.map((it) => it.id + ':' + it.reps + ':' + (it.kg ?? 0)).join('.'),
        result.rounds,
        week === 3 ? 'léger' : 'normal',
      ].join('/')
    }
    warm.forEach((id, i) => minute('Échauffement', 'guided', [guided(id)], i + 1, 4))
    for (let i = 0; i < 8; i++) minute('Force', 'strength', [items[i % 2]], i + 1, 8)
    if (k === 'B') {
      for (let i = 0; i < 10; i++) {
        const first = (i % 2) * 2
        minute('EMOM', 'emom', wod.slice(first, first + 2), i + 1, 10)
      }
    } else {
      steps.push({
        block: format,
        mode: k === 'A' ? 'amrap' : 'time',
        items: wod,
        seconds: 600,
        round: 1,
        total: result.rounds,
      })
    }
    const cool = ['march', 'breath']
    cool.forEach((id, i) =>
      steps.push({
        block: 'Retour au calme',
        mode: 'guided',
        items: [guided(id, 60)],
        seconds: 60,
        round: i + 1,
        total: 2,
      }),
    )
  } else if (k === 'M' || k === 'N') {
    result.effort = 3
    result.focus =
      k === 'M'
        ? 'Alterne les côtés à chaque répétition. Fractionne le hollow hold et garde le bas du dos au sol.'
        : 'Respire librement. Pour éviter l’appui sur les genoux, fais le dos rond assis, mains sur les cuisses.'
    const gentle = suggestedLevel(assessment) === 0
    const mobility = gentle
      ? k === 'M'
        ? ['rotate', 'shift', 'hinge', 'bridge', 'wall', 'side']
        : ['march', 'rotate', 'wall', 'hinge', 'reach', 'side']
      : ids
    if (gentle) {
      result.focus =
        'Respire librement. Alterne les côtés à petite amplitude, sans appui sur les genoux.'
      result.protocol = [k, ...mobility].join('/')
    }
    for (let tour = 1; tour <= 2; tour++) {
      mobility.forEach((id) => minute('Mobilité', 'guided', [guided(id)], tour, 2))
    }
  } else if (k === 'X') {
    result.focus =
      'Le cours remplace le WOD maison. Signale les efforts récents et toute gêne à ton coach.'
  } else {
    result.focus =
      k === 'R'
        ? 'Pas de séance à rattraper. À ton rythme, note ta récupération de la veille.'
        : 'Choisis une allure à laquelle tu peux parler facilement.'
  }
  steps.forEach((step, i) => {
    if (step.mode === 'rest') step.items = steps[i + 1]?.items ?? [guided('breath', 15)]
  })
  return result
}

export type ScoreLog = {
  rounds?: number
  reps?: number
  minutes?: number
  time?: number
  finished?: boolean
}
export type Score = { label: string; total?: number; value?: number }

function count(n: number, max: number) {
  return Number.isInteger(n) && n >= 0 && n <= max
}

export function scoreError(p: Plan, log: ScoreLog): string {
  const { rounds, reps, minutes, time, finished } = log
  if (!isHome(p.kind)) return ''
  if (p.kind === 'B')
    return minutes != null && !count(minutes, 10) ? 'Indique de 0 à 10 minutes validées.' : ''
  if (rounds != null && !count(rounds, p.rounds || 600)) return 'Vérifie le nombre de tours complets.'
  if (reps != null && !count(reps, p.per - 1)) return 'Indique de 0 à ' + (p.per - 1) + ' reps en plus.'
  if (rounds == null && reps != null && reps > 0)
    return 'Précise les tours complets, même si tu en as fait zéro.'
  if (p.kind === 'C') {
    if (time != null && (!count(time, 600) || time === 0))
      return 'Le temps final doit être compris entre 1 et 600 secondes.'
    if ((time != null || finished) && (finished === false || (rounds != null && rounds !== p.rounds)))
      return 'Seuls les ' + p.rounds + ' tours complets donnent un temps final.'
    if ((time != null || finished || rounds === p.rounds) && reps)
      return 'Aucune répétition en plus après le dernier tour.'
  }
  return ''
}

export function score(p: Plan, log: ScoreLog): Score {
  const { rounds, reps, minutes, time } = log
  if (!isHome(p.kind) || scoreError(p, log)) return { label: '' }
  if (p.kind === 'B')
    return minutes == null ? { label: '' } : { label: minutes + ' / 10 min', value: minutes }
  if (p.kind === 'C' && time != null) {
    const total = p.per * p.rounds
    // Même à la limite du chrono, une arrivée précède tout tour incomplet.
    return {
      label: Math.floor(time / 60) + ' min ' + String(time % 60).padStart(2, '0') + ' s',
      total,
      value: total + 600 - time,
    }
  }
  if (rounds == null) return { label: '' }
  const tours = rounds + (rounds > 1 ? ' tours' : ' tour')
  if (p.kind === 'C' && rounds === p.rounds)
    return { label: tours + ' · sans chrono', total: rounds * p.per }
  if (reps == null) return { label: tours }
  const total = rounds * p.per + reps
  return { label: tours + ' + ' + reps + (reps > 1 ? ' reps' : ' rep'), total, value: total }
}
