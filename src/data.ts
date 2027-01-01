import {
  plan,
  score,
  kindAt,
  checkSchedule,
  scoreError,
  type Assessment,
  validAssessment,
  type Kind,
  type Level,
  type ScoreLog,
} from './sport'
import { migrateFood, validFood, type Food } from './food'
export const key = 'elan.v3',
  legacyKey = 'elan-wod-2027',
  backupKey = 'elan.avant-import',
  runKey = 'elan.chrono',
  draftKey = 'elan.brouillon'
export const levels = ['Allégé', 'Standard', 'Plus']
export const weeks = [
  'Étalonnage',
  'Régularité',
  'Densité',
  'Décharge',
  'Relance',
  'Progression',
  'Performance',
  'Retest',
]
export type Log = ScoreLog & {
  day: number
  kind: Kind
  level: Level
  done?: boolean
  initial?: string
  mins?: number
  weight?: number
  load?: number
  variant?: string
  pain?: number
  rpe?: number
  feel?: number
  after?: string
  notes?: string
  walk?: number
  km?: number
  cardio?: string
  laps?: number[]
  legacy?: boolean
  [name: string]: any
}
export type Cycle = {
  weeks?: number
  assessment?: Assessment
  start: string
  kinds: Kind[]
  box: Record<number, Kind>
  logs: Record<number, Log>
  food: Food
}
export function newCycle(start = '2027-01-01', weeks = 8, assessment?: Assessment): Cycle {
  if (
    !Number.isInteger(weeks) ||
    weeks < 1 ||
    weeks > 8 ||
    (assessment !== undefined && !validAssessment(assessment))
  )
    throw new RangeError('Programme invalide')
  return {
    start,
    ...(weeks !== 8 ? { weeks } : {}),
    ...(assessment ? { assessment: { ...assessment } } : {}),
    kinds: Array.from({ length: 56 }, (_, i) => kindAt(i)),
    box: {},
    logs: {},
    food: {},
  }
}
export function empty() {
  return {
    objective: 'balance' as 'balance' | 'fat' | 'strength' | 'endurance',
    sex: 'unspecified' as 'female' | 'male' | 'unspecified',
    activity: 'moderate' as 'low' | 'moderate' | 'high',
    name: 'Alex',
    base: 85,
    goal: 79,
    age: 38,
    height: 177,
    push: '',
    limits: '',
    sound: false,
    force: '07:30',
    mobil: '19:00',
    walk: '12:45',
    cycles: [newCycle()],
  }
}
export type DB = ReturnType<typeof empty>
export const localISO = (t = new Date()) =>
  new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
export const relative = (start: string, t = localISO()) =>
  Math.round((Date.parse(t) - Date.parse(start)) / 86400000)
export const totalDays = (c?: Cycle) => (c?.weeks ?? 8) * 7
export const clamp = (n: number, c?: Cycle) => Math.max(0, Math.min(totalDays(c) - 1, n))
export const dateAt = (start: string, d: number) => new Date(Date.parse(start) + d * 86400000)
export const fmt = (
  start: string,
  d: number,
  opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' },
) =>
  dateAt(start, d)
    .toLocaleDateString('fr-FR', { ...opts, timeZone: 'UTC' })
    .replace(/\b1 /, '1er ')
export const short = (start: string, d: number) => fmt(start, d, { day: 'numeric', month: 'short' })
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const describe = (l: Log, c?: Cycle) => {
  const p = plan(l.day, l.level, l.kind, c?.assessment)
  return {
    ...score(p, l),
    plan: p,
    protocol: [
      l.legacy ? 'V2' : 'V3',
      p.protocol,
      l.load ?? '?',
      l.variant?.trim().toLowerCase() || '',
    ].join('|'),
  }
}
export function historyRows(db: DB) {
  return db.cycles
    .flatMap((c, index) =>
      Object.values(c.logs).map((log) => ({ log, index, start: c.start, ...describe(log, c) })),
    )
    .reverse()
}
export function records(db: DB) {
  const best = new Map<string, ReturnType<typeof historyRows>[number]>()
  for (const row of historyRows(db)) {
    if (!row.log.done || row.value == null || row.log.load == null) continue
    if (row.value > (best.get(row.protocol)?.value ?? -Infinity)) best.set(row.protocol, row)
  }
  return Array.from(best.values())
}
export function check(v: unknown): asserts v {
  if (!v) throw Error('Sauvegarde invalide. Vérifie le fichier, aucune modification effectuée.')
}
const object = (x: any) => x !== null && typeof x === 'object' && !Array.isArray(x)
const text = (v: any, max = 1600) => typeof v === 'string' && v.length <= max
const num = (v: any, a: number, b: number) => Number.isFinite(v) && v >= a && v <= b
const dayKey = (k: string) => /^(?:[0-9]|[1-4]\d|5[0-5])$/.test(k)
function validateProfile(v: any) {
  check(
    object(v) &&
      text(v.name, 24) &&
      v.name.trim() &&
      typeof v.sound === 'boolean' &&
      num(v.base, 25, 350) &&
      num(v.goal, 25, 350),
  )
  for (const k of ['force', 'mobil', 'walk'])
    check(typeof v[k] === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v[k]))
}
const ranges: Record<string, [number, number]> = {
  rpe: [0, 10],
  pain: [0, 10],
  feel: [1, 5],
  weight: [25, 350],
  load: [0, 300],
  mins: [0, 1440],
  walk: [0, 1440],
  sleep: [0, 24],
  waist: [30, 250],
  ease: [1, 5],
}
function validateFields(l: Log, c?: Cycle) {
  for (const [k, a] of Object.entries(l)) {
    check(/^[a-zA-Z][a-zA-Z0-9_]{0,40}$/.test(k) && !['constructor', 'prototype'].includes(k))
    if (['done', 'nofloor', 'finished', 'legacy'].includes(k)) check(typeof a === 'boolean')
    else if (['kind', 'notes', 'initial', 'after', 'cardio', 'variant'].includes(k)) check(text(a))
    else if (k === 'laps') {
      check(Array.isArray(a) && a.every((n) => num(n, 0, 600)))
      // La V2 pouvait conserver les temps initiaux après une correction manuelle.
      if (!l.legacy) {
        check(a.every((n) => n > 0) && a.reduce((sum, n) => sum + n, 0) <= 600)
        if (l.rounds != null) check(a.length <= l.rounds)
      }
    } else if (Object.hasOwn(ranges, k)) check(num(a, ...ranges[k]))
    else check(num(a, 0, 9999))
  }
  if (!l.legacy) {
    if (l.kind !== 'C') check(l.time === undefined)
    if (l.kind !== 'B') check(l.minutes === undefined)
    if (l.kind !== 'A' && l.kind !== 'C') check(l.reps === undefined)
  }
  check([0, 1, 2].includes(l.level) && !scoreError(plan(l.day, l.level, l.kind, c?.assessment), l))
}
export function parseBackup(raw: string): DB {
  const { version, elan: v } = JSON.parse(raw)
  validateProfile(v)
  if (version === 2) {
    check(object(v.logs) && object(v.swap))
    const db = empty(),
      c = db.cycles[0]
    for (const k of ['name', 'sound', 'force', 'mobil', 'walk', 'base', 'goal'] as const)
      Object.assign(db, { [k]: v[k] })
    for (const d in v.swap) {
      check(dayKey(d) && v.swap[d] === 'X' && 'ABC'.includes(kindAt(+d)))
      c.box[+d] = kindAt(+d)
      c.kinds[+d] = 'X'
    }
    check(!checkSchedule(c.kinds))
    for (const d in v.logs) {
      const a = v.logs[d]
      check(dayKey(d) && object(a))
      const l: Log = {
        ...a,
        day: +d,
        kind: c.kinds[+d],
        level: a.level ?? (Math.floor(+d / 7) === 3 ? 0 : 1),
        legacy: true,
      }
      if (a.success != null) l.minutes = a.success
      if (a.extra != null) l.reps = a.extra
      if (a.resultSec) l.time = a.resultSec
      if (a.laps != null) {
        check(text(a.laps, 800) && /^[0-9,]*$/.test(a.laps))
        l.laps = a.laps.split(',').filter(Boolean).map(Number)
      }
      validateFields(l, c)
      c.logs[+d] = l
    }
    c.food = migrateFood(v)
    return db
  }
  check(
    version === 3 &&
      num(v.age, 18, 110) &&
      num(v.height, 100, 250) &&
      text(v.push) &&
      text(v.limits) &&
      Array.isArray(v.cycles) &&
      v.cycles.length,
  )
  v.objective ??= 'balance'
  v.sex ??= 'unspecified'
  v.activity ??= 'moderate'
  check(
    ['balance', 'fat', 'strength', 'endurance'].includes(v.objective) &&
      ['low', 'moderate', 'high'].includes(v.activity) &&
      ['female', 'male', 'unspecified'].includes(v.sex),
  )
  for (const c of v.cycles) {
    check(
      object(c) &&
        typeof c.start === 'string' &&
        /^\d{4}-\d\d-\d\d$/.test(c.start) &&
        dateAt(c.start, 0).toISOString().slice(0, 10) === c.start,
    )
    check(
      Array.isArray(c.kinds) &&
        c.kinds.length === 56 &&
        (c.weeks === undefined || (Number.isInteger(c.weeks) && num(c.weeks, 1, 8))) &&
        (c.assessment === undefined || validAssessment(c.assessment)) &&
        !checkSchedule(c.kinds) &&
        object(c.box) &&
        object(c.logs) &&
        validFood(c.food),
    )
    for (const d in c.box)
      check(dayKey(d) && +d < totalDays(c) && c.kinds[+d] === 'X' && ['A', 'B', 'C'].includes(c.box[d]))
    const original = c.kinds.map((k: Kind, i: number) => (k === 'X' ? c.box[i] : k))
    check(!checkSchedule(original) && !original.includes('X'))
    for (const d in c.logs) {
      const l = c.logs[d]
      check(dayKey(d) && +d < totalDays(c) && object(l) && l.day === +d && l.kind === c.kinds[+d])
      validateFields(l, c)
    }
  }
  return v
}
export const serialize = (db: DB) => JSON.stringify({ version: 3, elan: db })
export function restore(raw: string, db: DB, storage: Storage = localStorage, prefix = '') {
  const incoming = parseBackup(raw)
  storage.setItem(prefix + backupKey, storage.getItem(prefix + key) ?? serialize(db))
  storage.setItem(prefix + key, serialize(incoming))
  return incoming
}
