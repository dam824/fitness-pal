import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import {
  backupKey,
  clamp,
  dateAt,
  describe,
  draftKey,
  empty,
  fmt,
  historyRows,
  key,
  legacyKey,
  localISO,
  newCycle,
  parseBackup,
  records,
  relative,
  restore,
  runKey,
  serialize,
  type DB,
  type Log,
} from '../src/data'

// Les champs et leurs types correspondent au JSON produit par le formulaire de la V2.
function v2() {
  return {
    version: 2,
    elan: {
      name: 'André',
      base: 84.9,
      goal: 80,
      force: '06:35',
      mobil: '18:30',
      walk: '13:15',
      sound: false,
      swap: { 7: 'X', 10: 'X' },
      meals: { '0-1': 15 },
      shop: { '0-0': true, '0-1': false },
      logs: {
        0: {
          done: true,
          mins: 24,
          level: 1,
          rounds: 4,
          extra: 7,
          laps: '131,137,135,156',
          weight: 84.5,
          load: 8,
          rpe: 6,
          pain: 0,
          initial: '0',
          feel: 4,
          ex_strict: 16,
          ex_row: 64,
          waist: 90,
          sleep: 7.5,
          ease: 3,
          after: 'ok',
          notes: 'Reprise\nRégulier.',
        },
        1: { done: true, mins: 12, ex_lizard: 85 },
        2: { cardio: 'bike', walk: 38, km: 12.4 },
        3: { done: true, mins: 24, level: 0, success: 8, load: 8 },
        5: {
          done: true,
          mins: 24,
          level: 1,
          rounds: 4,
          extra: 0,
          resultSec: 507,
          laps: '110,119,136,142',
          load: 8,
        },
        7: { done: true, mins: 45, load: 12, rounds: 6, notes: 'Box' },
        21: { weight: 83.8 },
      },
    },
  }
}

function amrap(day: number, patch: Partial<Log> = {}): Log {
  return { day, kind: 'A', level: 1, done: true, mins: 24, load: 8, rounds: 4, reps: 7, ...patch }
}

function example() {
  const db = empty()
  db.name = 'André'
  const first = db.cycles[0]
  first.logs[0] = amrap(0, {
    weight: 84.5,
    rpe: 6,
    pain: 0,
    ex_row: 64,
    variant: 'Appui haut',
    notes: 'Facile',
  })
  first.kinds[3] = 'X'
  first.box[3] = 'B'
  first.logs[3] = { day: 3, kind: 'X', level: 1, done: true, mins: 45 }
  first.food = {
    favorites: { 0: true },
    meals: { '1-2': 18 },
    portions: { '1-2': 2 },
    eaten: { '1-2': { id: 14, qty: 1 } },
  }
  const second = newCycle('2027-03-26')
  second.logs[0] = amrap(0, { reps: 9 })
  db.cycles.push(second)
  return db
}

// localStorage isolé du vrai journal et du reste des tests.
function storage(t: TestContext, blockedKey = '') {
  const current = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = new Map<string, string>()
  const writes: string[] = []
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (k === blockedKey) throw new DOMException('Stockage saturé', 'QuotaExceededError')
        writes.push(k)
        store.set(k, v)
      },
    },
  })
  t.after(() => {
    if (current) Object.defineProperty(globalThis, 'localStorage', current)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  return { store, writes }
}

test('Profil initial, journal vide, bornes du cycle et changement d’heure', () => {
  const db = empty()
  assert.deepEqual([db.name, db.age, db.height, db.base, db.goal], ['Alex', 38, 177, 85, 79])
  assert.deepEqual(records(db), [])
  assert.deepEqual(historyRows(db), [])
  const { start } = db.cycles[0]
  assert.equal(start, '2027-01-01')
  assert.equal(fmt(start, 0), 'vendredi 1er janvier')
  assert.equal(fmt(start, 55), 'jeudi 25 février')
  assert.equal(relative(start, '2026-12-31'), -1)
  assert.equal(relative(start, '2027-02-26'), 56)
  assert.equal(clamp(-1), 0)
  assert.equal(clamp(56), 55)
  for (const date of ['2027-03-26', '2027-10-28', '2028-02-29']) {
    for (let d = 0; d < 56; d++)
      assert.equal(relative(date, dateAt(date, d).toISOString().slice(0, 10)), d)
  }
  assert.equal(localISO(new Date(2027, 0, 1, 0, 1)), start)
  assert.equal(localISO(new Date(2027, 0, 1, 23, 59)), start)
})

test('Migration V2 sans modification de la source, avec bilans, mobilité, vélo, box, plats et achats', (t) => {
  const { store, writes } = storage(t)
  const old = v2()
  store.set(legacyKey, JSON.stringify(old.elan))
  const db = parseBackup(JSON.stringify(old))
  assert.deepEqual(writes, [])
  assert.equal(store.get(legacyKey), JSON.stringify(old.elan))
  assert.deepEqual(
    [db.name, db.base, db.goal, db.force, db.mobil, db.walk, db.sound],
    ['André', 84.9, 80, '06:35', '18:30', '13:15', false],
  )
  const c = db.cycles[0]
  assert.deepEqual(c.box, { 7: 'A', 10: 'B' })
  assert.equal(c.kinds[7], 'X')
  assert.equal(c.kinds[10], 'X')
  assert.equal(c.logs[7].kind, 'X')
  assert.equal(c.logs[7].mins, 45)
  assert.equal(c.logs[21].level, 0)
  assert.equal(c.logs[0].legacy, true)
  assert.equal(c.logs[0].reps, 7)
  assert.equal(c.logs[0].weight, 84.5)
  assert.equal(c.logs[0].load, 8)
  assert.equal(c.logs[0].pain, 0)
  assert.equal(c.logs[0].notes, old.elan.logs[0].notes)
  assert.deepEqual(c.logs[0].laps, [131, 137, 135, 156])
  assert.equal(describe(c.logs[0]).total, 131)
  assert.equal(c.logs[1].ex_lizard, 85)
  assert.equal(c.logs[2].cardio, 'bike')
  assert.equal(c.logs[2].km, 12.4)
  assert.equal(describe(c.logs[3]).value, 8)
  assert.equal(c.logs[5].time, 507)
  assert.equal(describe(c.logs[5]).label, '8 min 27 s')
  assert.equal(c.food.meals?.['0-1'], 15)
  assert.deepEqual(Object.keys(c.food.shop ?? {}), ['0-Amandes non salées'])
  assert.deepEqual(parseBackup(serialize(db)), db)
})

test('Export et relecture V3 avec deux cycles indépendants, ordre du suivi et protocoles', () => {
  const db = example()
  const raw = serialize(db)
  assert.equal(JSON.parse(raw).version, 3)
  const restored = parseBackup(raw)
  assert.deepEqual(restored, db)
  const rows = historyRows(restored)
  assert.deepEqual(
    rows.map((r) => [r.index, r.log.day]),
    [
      [1, 0],
      [0, 3],
      [0, 0],
    ],
  )
  assert.equal(rows[0].start, '2027-03-26')
  assert.equal(rows[2].start, '2027-01-01')
  assert.equal(rows[2].log.weight, 84.5)
  assert.equal(rows[0].log.weight, undefined)
  assert.notEqual(rows[0].protocol, rows[2].protocol)
  restored.cycles[1].logs[0].reps = 3
  assert.equal(restored.cycles[0].logs[0].reps, 7)
  assert.equal(db.cycles[1].logs[0].reps, 9)
  assert.deepEqual(restored.cycles[1].food, {})
})

test('Les records sont recalculés après correction ou suppression du bilan comparable', () => {
  const db = empty()
  const c = db.cycles[0]
  c.logs[0] = amrap(0, { variant: 'Appui haut' })
  c.logs[7] = amrap(7, { variant: ' appui HAUT ', reps: 12 })
  assert.deepEqual(
    records(db).map((row) => row.total),
    [136],
  )
  c.logs[7].reps = 2
  assert.deepEqual(
    records(db).map((row) => row.total),
    [131],
  )
  delete c.logs[0]
  assert.deepEqual(
    records(db).map((row) => row.total),
    [126],
  )
  db.cycles.push(newCycle('2027-02-26'))
  db.cycles[1].logs[0] = amrap(0, { variant: 'Appui haut', reps: 19 })
  assert.equal(records(db).length, 1)
  assert.equal(records(db)[0].index, 1)
  assert.equal(records(db)[0].total, 143)
})

test('Niveau, protocole, variante, charge et V2 sont séparés. Le poids personnel est indépendant', () => {
  const base = amrap(0)
  const protocol = describe(base).protocol
  assert.equal(describe({ ...base, weight: 80 }).protocol, protocol)
  assert.equal(describe(amrap(49)).protocol, protocol)
  for (const change of [
    { level: 0 },
    { day: 14 },
    { day: 21 },
    { load: 12 },
    { load: 0 },
    { variant: 'mains hautes' },
    { legacy: true },
  ] as const) {
    assert.notEqual(describe({ ...base, ...change }).protocol, protocol)
  }
  const db = empty()
  for (const patch of [
    { done: false },
    { load: undefined },
    { rounds: undefined, reps: undefined },
    { reps: undefined },
  ]) {
    db.cycles[0].logs[0] = amrap(0, patch)
    assert.equal(historyRows(db).length, 1)
    assert.equal(records(db).length, 0)
  }
  db.cycles[0].logs[0] = amrap(0, { rounds: 0, reps: 0 })
  assert.equal(records(db)[0].total, 0)
})

test('La restauration copie le journal précédent avant la première écriture V3', (t) => {
  const { store, writes } = storage(t)
  const old = example()
  const original = serialize(old)
  store.set(key, original)
  store.set(legacyKey, JSON.stringify(v2().elan))
  const incoming = restore(JSON.stringify(v2()), old)
  assert.deepEqual(writes, [backupKey, key])
  assert.equal(store.get(backupKey), original)
  assert.equal(store.get(key), serialize(incoming))
  assert.equal(store.get(legacyKey), JSON.stringify(v2().elan))
  assert.equal(serialize(old), original)
})

test('Première restauration avec journal seulement en mémoire', (t) => {
  const { store } = storage(t)
  const db = example()
  restore(serialize(empty()), db)
  assert.deepEqual(parseBackup(store.get(backupKey)!), db)
})

test('Si la copie de sécurité échoue, le journal reste intact', (t) => {
  const { store, writes } = storage(t, backupKey)
  const db = example()
  store.set(key, serialize(db))
  assert.throws(() => restore(serialize(empty()), db), { name: 'QuotaExceededError' })
  assert.deepEqual(writes, [])
  assert.equal(store.get(key), serialize(db))
})

test('Si la deuxième écriture échoue, les deux copies restent lisibles', (t) => {
  const { store, writes } = storage(t, key)
  const db = example()
  store.set(key, serialize(db))
  assert.throws(() => restore(serialize(empty()), db), { name: 'QuotaExceededError' })
  assert.deepEqual(writes, [backupKey])
  assert.equal(store.get(key), serialize(db))
  assert.equal(store.get(backupKey), serialize(db))
})

test('Fichiers invalides V2 et V3 refusés avant toute écriture, même après un premier import valide', (t) => {
  const { store, writes } = storage(t)
  store.set(runKey, 'chrono')
  store.set(draftKey, 'brouillon')
  const db = restore(serialize(example()), empty())
  const before = [...store]
  const initial = serialize(db)
  writes.length = 0
  const invalid = ['{', 'null', '{}', '[]', JSON.stringify({ ...v2(), version: 4 })]
  const changesV2 = [
    { sound: 'oui' },
    { name: '' },
    { force: '25:00' },
    { goal: -1 },
    { swap: { 1: 'X' } },
    { swap: { 0: 'X', 3: 'X', 5: 'X' } },
    { logs: { 56: {} } },
    { logs: { 0: { level: 3 } } },
    { logs: { 0: { laps: '12,erreur' } } },
    { logs: { 3: { success: 11 } } },
    { logs: { 0: { rounds: 1, extra: 31 } } },
    { meals: { '0-1': 27 } },
    { shop: { '0-0': 'oui' } },
  ]
  for (const patch of changesV2) {
    invalid.push(JSON.stringify({ version: 2, elan: { ...v2().elan, ...patch } }))
  }
  const changesV3: ((db: DB) => void)[] = [
    (v) => (v.cycles.length = 0),
    (v) => (v.age = 2),
    (v) => (v.height = 600),
    (v) => (v.cycles[0].start = '2027-02-30'),
    (v) => v.cycles[0].kinds.pop(),
    (v) => (v.cycles[0].kinds[5] = 'R'),
    (v) => (v.cycles[0].box = {}),
    (v) => (v.cycles[0].logs[0].kind = 'C'),
    (v) => (v.cycles[0].logs[0].day = 1),
    (v) => (v.cycles[0].logs[0].weight = -1),
    (v) => (v.cycles[1].logs[0].reps = 31),
    (v) => (v.cycles[0].food.portions = { '1-2': -2 }),
    (v) => (v.cycles[0].food.eaten = { '1-5': { id: 25, qty: 1 } }),
  ]
  for (const mutate of changesV3) {
    const v = example()
    mutate(v)
    invalid.push(serialize(v))
  }
  for (const [i, raw] of invalid.entries()) {
    assert.throws(() => restore(raw, db), 'Fichier invalide accepté, cas ' + i)
    assert.deepEqual(writes, [])
    assert.deepEqual([...store], before)
    assert.equal(serialize(db), initial)
  }
})

test('Import strict des horaires, des remplacements et des unités de mesure', () => {
  for (const force of [['07:45'], '24:00', '00:60', 830]) {
    assert.throws(() => parseBackup(JSON.stringify({ version: 2, elan: { ...v2().elan, force } })))
    assert.throws(() => parseBackup(JSON.stringify({ version: 3, elan: { ...empty(), force } })))
  }
  for (const [field, bad] of Object.entries({
    rpe: 120,
    pain: 11,
    feel: 0,
    weight: 0,
    mins: 1441,
    walk: 1441,
    load: 9999,
    ease: 6,
    sleep: 26,
    waist: 0,
  })) {
    const db = example()
    db.cycles[0].logs[0][field] = bad
    assert.throws(() => parseBackup(serialize(db)), field)
  }
  const db = example()
  db.cycles[0].box[3] = 'X'
  assert.throws(() => parseBackup(serialize(db)))
  db.cycles[0].box = { 3: 'B', 4: 'C' }
  assert.throws(() => parseBackup(serialize(db)))
  db.cycles[0].box = { 3: 'B', 99: 'A' }
  assert.throws(() => parseBackup(serialize(db)))
})

test('Un temps intermédiaire partiel est admis. La durée totale et le format du WOD restent cohérents', () => {
  const db = example()
  const log = db.cycles[0].logs[0]
  Object.assign(log, { mins: 1440, weight: 25, load: 0, feel: 1, pain: 0, rpe: 10, laps: [120, 118] })
  assert.deepEqual(parseBackup(serialize(db)), db)
  for (const invalid of [
    { laps: [450, 151] },
    { laps: [110, 110, 110, 110, 110] },
    { laps: [-1] },
    { laps: [0] },
    { time: 450 },
    { minutes: 8 },
  ]) {
    const copy = structuredClone(db)
    Object.assign(copy.cycles[0].logs[0], invalid)
    assert.throws(() => parseBackup(serialize(copy)))
  }
  const old = v2()
  old.elan.logs[0].rounds = 3
  const corrected = parseBackup(JSON.stringify(old))
  assert.equal(corrected.cycles[0].logs[0].rounds, 3)
  assert.deepEqual(corrected.cycles[0].logs[0].laps, [131, 137, 135, 156])
  assert.deepEqual(parseBackup(serialize(corrected)), corrected)
})
