import test from 'node:test'
import assert from 'node:assert/strict'
import {
  plan,
  score,
  scoreError,
  suggestedLevel,
  validAssessment,
  type Assessment,
  type Plan,
} from '../src/sport'
import { moves } from '../src/moves'

const levels = [0, 1, 2] as const
const goals = ['balance', 'fat', 'strength', 'endurance'] as const
const home = ['A', 'B', 'C'] as const
const profile: Assessment = { objective: 'balance', frequency: 2, stamina: 2, push: 2, weight: true }
const all: Assessment[] = []
for (const objective of goals)
  for (const frequency of levels)
    for (const push of levels)
      for (const stamina of levels)
        for (const weight of [true, false]) all.push({ objective, frequency, push, stamina, weight })
const prep = (p: Plan) =>
  p.steps.filter((x) => x.block === 'Échauffement' && x.mode === 'guided').map((x) => x.items[0].id)
const force = (p: Plan) =>
  p.steps
    .filter((x) => x.mode === 'strength')
    .slice(0, 2)
    .map((x) => x.items[0])
const circuit = (p: Plan) => [...force(p), ...p.wod].map((x) => x.id)

test('Évaluation complète et typée, sans coercition des réponses', () => {
  assert.equal(all.length, 216)
  for (const a of all) assert.equal(validAssessment(a), true)
  for (const field of Object.keys(profile)) {
    const incomplete: Partial<Assessment> = { ...profile }
    delete incomplete[field as keyof Assessment]
    assert.equal(validAssessment(incomplete), false)
  }
  for (const invalid of [
    null,
    undefined,
    [],
    5,
    {},
    { objective: 'balance' },
    { ...profile, weight: 'false' },
    { ...profile, push: '2' },
    { ...profile, stamina: -1 },
    { ...profile, frequency: 1.5 },
    { ...profile, objective: 'other' },
    { ...profile, unrelated: 1 },
    { ...profile, stamina: 3 },
  ]) {
    assert.equal(validAssessment(invalid), false)
  }
  assert.throws(() => plan(0, 1, 'A', { ...profile, weight: 1 } as unknown as Assessment), RangeError)
})

test('Conseil de niveau fondé sur la capacité, indépendamment de la charge et du but choisi', () => {
  assert.equal(suggestedLevel(), 1)
  for (const a of all) {
    const recommended =
      !a.frequency || !a.stamina || a.push < 2 ? 0 : a.frequency === 2 && a.stamina === 2 ? 2 : 1
    assert.equal(suggestedLevel(a), recommended)
  }
})

test('Équilibre en Standard avec matériel, témoin et retest compatibles avec les journaux antérieurs', () => {
  const base = plan(0, 1)
  for (const day of [0, 7, 49]) {
    const p = plan(day, 1, 'A', profile)
    assert.equal(p.protocol, base.protocol)
    assert.deepEqual(p.steps, base.steps)
    assert.deepEqual(score(p, { rounds: 4, reps: 7 }), {
      label: '4 tours + 7 reps',
      total: 131,
      value: 131,
    })
  }
  assert.deepEqual(plan(0, 1), base)
})

test('Les quatre objectifs choisissent réellement des exercices et des mises en route différents', () => {
  for (const push of levels)
    for (const weight of [false, true])
      for (const k of home) {
        const sessions = goals.map((objective) =>
          plan(0, 1, k, { ...profile, objective, push, weight }),
        )
        assert.equal(new Set(sessions.map((s) => prep(s).join(','))).size, goals.length)
        assert.equal(new Set(sessions.map((s) => circuit(s).join(','))).size, goals.length)
        assert.equal(new Set(sessions.map((s) => s.protocol)).size, goals.length)
        assert.equal(new Set(sessions.map((s) => s.focus)).size, goals.length)
      }
})

test('Tous profils, 8 semaines et 3 niveaux, sans matériel absent ni appui inadapté', () => {
  const weighted = new Set(['goblet', 'row', 'hinge1', 'thruster'])
  const excluded = new Set([
    'strict',
    'pike',
    'tap',
    'climber',
    'step',
    'beast',
    'cat',
    'lizard',
    'hinge1',
    'thruster',
    'split',
  ])
  const protocols = new Map<string, string>()
  for (const a of all)
    for (const level of levels) {
      for (let d = 0; d < 56; d++) {
        const p = plan(d, level, undefined, a)
        const mobile = p.kind === 'M' || p.kind === 'N'
        const rest = p.kind === 'R'
        assert.equal(
          p.steps.reduce((n, s) => n + s.seconds, 0),
          rest ? 0 : mobile ? 720 : 1440,
        )
        for (const s of p.steps) {
          if (s.mode === 'rest') continue
          for (const it of s.items) {
            assert.ok(moves[it.id])
            assert.ok(Number.isInteger(it.reps) && it.reps > 0)
            if (weighted.has(it.id)) {
              assert.equal(a.weight, true)
              assert.equal(it.kg, 8)
              assert.match(it.dose, /8 kg/)
            } else assert.equal(it.kg, undefined)
            if (a.push < 2 || !a.stamina || !a.frequency) assert.equal(excluded.has(it.id), false)
            if (it.unit === 'au total') assert.equal(it.reps % 2, 0)
            if (it.id === 'row') assert.equal(it.unit, 'par bras')
            if (it.id === 'hinge1') assert.equal(it.unit, 'par côté')
          }
        }
        if (rest || mobile) continue
        assert.equal(
          p.steps.some((s) => s.items.some((x) => x.kg === 8)),
          a.weight,
        )
        assert.equal(new Set(prep(p)).size, 4)
        assert.equal(new Set(circuit(p)).size, circuit(p).length)
        assert.equal(p.steps.filter((s) => s.mode === 'strength').length, 8)
        const signature = JSON.stringify([prep(p), force(p), p.wod, p.rounds, p.kind, level])
        if (protocols.has(p.protocol)) assert.equal(signature, protocols.get(p.protocol))
        else protocols.set(p.protocol, signature)
        if (p.kind === 'B') {
          assert.equal(p.steps.filter((s) => s.mode === 'emom' && s.items.length === 2).length, 10)
          assert.equal(score(p, { minutes: 8 }).value, 8)
        } else {
          assert.ok(p.wod.every((it) => ['rep', 'reps', 'au total'].includes(it.unit)))
          assert.equal(
            p.per,
            p.wod.reduce((n, it) => n + it.reps, 0),
          )
          assert.ok(scoreError(p, { rounds: 1, reps: p.per }))
          assert.equal(score(p, { rounds: 1, reps: p.per - 1 }).total, p.per * 2 - 1)
          if (p.kind === 'C') {
            assert.equal(p.rounds, level + 3)
            assert.equal(score(p, { time: 599 }).total, p.rounds * p.per)
          }
        }
      }
    }
})

test('Récupération et retest pour chaque profil, sans mutation de la prescription d’origine', () => {
  for (const a of all)
    for (const k of home) {
      const start = plan(0, 1, k, a)
      const light = plan(21, 1, k, a)
      const change = plan(35, 1, k, a)
      const last = plan(49, 1, k, a)
      assert.ok(light.effort < start.effort)
      assert.ok(
        force(light).reduce((n, x) => n + x.reps, 0) < force(start).reduce((n, x) => n + x.reps, 0),
      )
      assert.notEqual(start.protocol, light.protocol)
      assert.notEqual(start.protocol, change.protocol)
      assert.notDeepEqual(
        start.wod.map((x) => x.id),
        change.wod.map((x) => x.id),
      )
      assert.equal(start.protocol, last.protocol)
      assert.deepEqual(start.steps, last.steps)
    }
})

test('En reprise, les trois jours alternent poussée au mur, demi-squat en pause et travail des mollets', () => {
  for (const a of all.filter((a) => suggestedLevel(a) === 0)) {
    const sessions = home.map((k) => plan(0, 0, k, a))
    const first = sessions.map((p) => force(p)[0].id)
    assert.deepEqual(first.sort(), ['calfRaise', 'halfSquat', 'wallPush'])
    const warmups = sessions.map(prep)
    assert.equal(new Set(warmups.map((x) => x.join(','))).size, 3)
    assert.ok(new Set(warmups.flat()).size >= 7)
    assert.ok(new Set(sessions.flatMap(circuit)).size >= 9)
    assert.ok(sessions.every((p) => !prep(p).includes('overhead')))
    assert.ok(sessions.every((p) => !p.wod.some((x) => x.id === 'calfRaise' || x.id === 'halfSquat')))
  }
})

test('Les sept gestes supplémentaires sont prescrits avec leur unité, leur matériel et le bon tempo', () => {
  const guided = ['curl', 'frontRaise', 'overhead']
  const strength = ['wallPush', 'halfSquat', 'calfRaise', 'crunch']
  const used = new Set<string>()
  for (const a of all)
    for (const k of home)
      for (const day of [0, 14, 35]) {
        const p = plan(day, 2, k, a)
        for (const s of p.steps) {
          if (s.mode === 'rest') continue
          for (const item of s.items) {
            if (!guided.includes(item.id) && !strength.includes(item.id)) continue
            used.add(item.id)
            assert.equal(item.kg, undefined)
            if (guided.includes(item.id)) {
              assert.equal(s.mode, 'guided')
              assert.equal(item.unit, 's')
              assert.equal(item.reps, s.seconds)
              assert.match(item.dose, /^45 s/)
              continue
            }
            assert.match(item.unit, /^reps?$/)
            if (item.id === 'halfSquat') {
              assert.equal(s.mode, 'strength')
              assert.match(item.dose, /2 s en bas/)
              assert.ok(item.reps * 6 <= s.seconds)
            }
            if (item.id === 'calfRaise') {
              assert.equal(s.mode, 'strength')
              assert.match(item.dose, /sans rebond/)
              assert.ok(item.reps * 5 <= s.seconds)
            }
            if (item.id === 'wallPush') assert.match(item.dose, /au mur/)
            if (item.id === 'crunch') assert.match(item.dose, /lentement/)
          }
        }
      }
  assert.deepEqual([...used].sort(), [...guided, ...strength].sort())
})
