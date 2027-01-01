import test from 'node:test'
import assert from 'node:assert/strict'
import { checkSchedule, kindAt, plan, score, scoreError, type Step, type Kind } from '../src/sport'

const levels = [0, 1, 2] as const
const kinds = Array.from({ length: 56 }, (_, i) => kindAt(i))
const sum = (steps: Step[]) => steps.reduce((seconds, step) => seconds + step.seconds, 0)
const ids = (step: Step) => step.items.map((item) => item.id)
const home = ['A', 'B', 'C'] as const

test('Les 56 jours respectent le calendrier du 1er janvier au 25 février 2027', () => {
  assert.equal(new Date(Date.UTC(2027, 0, 1 + 55)).toISOString().slice(0, 10), '2027-02-25')
  assert.equal(checkSchedule(kinds), '')
  for (let week = 0; week < 8; week++) {
    assert.equal(kinds.slice(week * 7, week * 7 + 7).join(''), 'AMRBNCR')
  }
  for (const n of [-1, 0.1, 56, NaN]) assert.throws(() => kindAt(n), RangeError)
})

test('168 séances préparées, durée, force, transitions et tous les mouvements', () => {
  const gestures = new Set<string>()
  for (const level of levels) {
    for (let d = 0; d < 56; d++) {
      const p = plan(d, level)
      assert.equal(p.kind, kinds[d])
      assert.equal(p.optional, d === 5 || d === 26)
      const steps = p.steps
      for (const [i, step] of steps.entries()) {
        assert.ok(step.items.length)
        for (const item of step.items) {
          gestures.add(item.id)
          assert.ok(item.reps > 0 && item.dose && item.unit)
          if (item.kg != null) assert.equal(item.kg, 8)
        }
        if (step.mode !== 'rest') continue
        assert.equal(step.seconds, 15)
        assert.equal(steps[i - 1].seconds, 45)
        if (steps[i + 1]) assert.deepEqual(step.items, steps[i + 1].items)
        else assert.deepEqual(ids(step), ['breath'])
      }
      if (p.kind === 'R') {
        assert.equal(steps.length, 0)
        continue
      }
      if (p.kind === 'M' || p.kind === 'N') {
        assert.equal(sum(steps), 720)
        for (const tour of [1, 2]) {
          assert.equal(
            steps.filter((s) => s.mode === 'guided' && s.round === tour && s.total === 2).length,
            6,
          )
        }
        continue
      }
      assert.equal(sum(steps), 1440)
      for (const [name, seconds] of Object.entries({
        Échauffement: 240,
        Force: 480,
        [p.format]: 600,
        'Retour au calme': 120,
      })) {
        assert.equal(sum(steps.filter((s) => s.block === name)), seconds)
      }
      const strength = steps.filter((s) => s.mode === 'strength')
      assert.equal(strength.length, 8)
      for (const [i, s] of strength.entries()) {
        assert.deepEqual(s.items, strength[i % 2].items)
        assert.equal(s.round, i + 1)
        assert.equal(s.total, 8)
      }
      if (p.kind !== 'B') {
        assert.equal(steps.filter((s) => s.mode === 'amrap' || s.mode === 'time').length, 1)
        assert.equal(
          p.per,
          p.wod.reduce((n, it) => n + it.reps, 0),
        )
      }
    }
  }
  assert.equal(gestures.size, 25)
})

test('Premier vendredi, Standard, 4 × 2 minutes alternées puis 31 reps par tour', () => {
  const p = plan(0, 1)
  const strength = p.steps.filter((s) => s.mode === 'strength').flatMap((s) => s.items)
  assert.deepEqual(
    strength.map((it) => it.id),
    Array(4).fill(['strict', 'row']).flat(),
  )
  for (const it of strength) {
    if (it.id === 'strict') {
      assert.equal(it.reps, 4)
      assert.match(it.dose, /3 s ↓ \+ 1 s/)
    } else {
      assert.equal(it.reps, 8)
      assert.equal(it.unit, 'par bras')
      assert.equal(it.kg, 8)
    }
  }
  assert.equal(p.format, 'AMRAP')
  assert.deepEqual(
    p.wod.map((it) => [it.id, it.reps]),
    [
      ['step', 5],
      ['goblet', 10],
      ['climber', 16],
    ],
  )
  assert.equal(p.wod[1].kg, 8)
  assert.equal(p.wod[2].unit, 'au total')
  assert.equal(p.per, 31)
  assert.deepEqual(score(p, { rounds: 4, reps: 7 }), {
    label: '4 tours + 7 reps',
    value: 131,
    total: 131,
  })
})

test('Décharge aux trois niveaux et retour au test de départ sans changer de protocole', () => {
  for (const k of home) {
    const protocols = new Set<string>()
    for (const level of levels) {
      const base = plan(0, level, k)
      const ramp = plan(14, level, k)
      const light = plan(21, level, k)
      const last = plan(49, level, k)
      const force = (steps: Step[]) =>
        steps.filter((s) => s.mode === 'strength').reduce((n, s) => n + s.items[0].reps, 0)
      assert.equal(base.protocol, last.protocol)
      assert.deepEqual(base.steps, last.steps)
      assert.ok(force(light.steps) < force(base.steps) && force(ramp.steps) > force(base.steps))
      assert.ok(light.effort < base.effort)
      for (const p of [base, ramp, light]) protocols.add(p.protocol)
    }
    assert.equal(protocols.size, 9)
  }
})

test('EMOM, deux gestes dans chaque fenêtre de 45 s, aucun report de minute', () => {
  const p = plan(3, 1)
  const minutes = p.steps.filter((s) => s.mode === 'emom')
  assert.equal(minutes.length, 10)
  minutes.forEach((s, i) => {
    assert.equal(s.round, i + 1)
    assert.equal(s.total, 10)
    assert.equal(s.seconds, 45)
    assert.deepEqual(ids(s), i % 2 ? ['row', 'air'] : ['split', 'tap'])
  })
  for (const minutes of [0, 5, 10]) assert.equal(score(p, { minutes }).value, minutes)
  for (const minutes of [-1, 0.25, 11]) assert.ok(scoreError(p, { minutes }))
})

test('For Time, temps plus court gagnant et tour incomplet classé derrière une arrivée', () => {
  for (const level of levels) {
    const p = plan(5, level)
    assert.equal(p.rounds, 3 + level)
    const partial = score(p, { rounds: p.rounds - 1, reps: p.per - 1, finished: false })
    const complete = score(p, { rounds: p.rounds, time: 600, finished: true })
    const faster = score(p, { time: 486, finished: true })
    assert.equal(faster.label, '8 min 06 s')
    assert.ok(faster.value! > complete.value! && complete.value! > partial.value!)
    assert.equal(complete.total, p.per * p.rounds)
    assert.equal(partial.total, p.per * p.rounds - 1)
    assert.equal(score(p, { rounds: p.rounds }).value, undefined)
    for (const invalid of [
      { rounds: 1, time: 80 },
      { time: 601 },
      { time: 0 },
      { time: 1, finished: false },
      { rounds: p.rounds, reps: 1 },
      { rounds: p.rounds + 1 },
      { rounds: 1, reps: p.per },
    ]) {
      assert.ok(scoreError(p, invalid))
      assert.equal(score(p, invalid).value, undefined)
    }
  }
})

test('Saisie manquante, invalide ou nulle', () => {
  for (const k of kinds) assert.deepEqual(score(plan(0, 1, k), {}), { label: '' })
  const p = plan(0, 1)
  assert.equal(score(p, { rounds: 1 }).value, undefined)
  assert.equal(score(p, { rounds: 0, reps: 0 }).value, 0)
  assert.equal(score(p, { rounds: 0, reps: 24 }).total, 24)
  for (const invalid of [
    { reps: 2 },
    { rounds: -1 },
    { rounds: 1.5 },
    { rounds: 0, reps: 31 },
    { rounds: 2, reps: -1 },
    { rounds: NaN },
    { rounds: Infinity },
  ]) {
    assert.ok(scoreError(p, invalid))
    assert.equal(score(p, invalid).value, undefined)
  }
})

test('Déplacements et remplacements en box à la frontière entre deux semaines', () => {
  const swap = (a: number, b: number) => {
    const copy = [...kinds]
    ;[copy[a], copy[b]] = [copy[b], copy[a]]
    return copy
  }
  assert.equal(checkSchedule(swap(0, 1)), '')
  assert.ok(checkSchedule(swap(5, 6)))
  assert.equal(checkSchedule(swap(0, 5)), '')
  for (let week = 0; week < 8; week++) {
    const copy: Kind[] = [...kinds]
    for (const offset of [0, 3, 5]) {
      const day = week * 7 + offset
      copy[day] = 'X'
      assert.equal(plan(day, 1, 'X').steps.length, 0)
      if (offset === 5) assert.ok(checkSchedule(copy))
      else assert.equal(checkSchedule(copy), '')
    }
  }
  assert.ok(checkSchedule([]))
  assert.ok(checkSchedule(kinds.slice(1)))
  assert.ok(checkSchedule(['X', 'X', 'A', 'M', 'N', 'R', 'R']))
  assert.ok(checkSchedule(['A', 'M', 'R', 'B', 'M', 'C', 'R']))
})
