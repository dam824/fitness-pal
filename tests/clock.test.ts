import test from 'node:test'
import assert from 'node:assert/strict'
import { hit, result, stamp, startRun, tick, type Run } from '../src/clock'
import { plan, score, type Kind, type Level, type Plan, type ScoreLog } from '../src/sport'

type Summary = { done: boolean; mins: number; laps?: number[] } & ScoreLog
function start(kind: Kind, level: Level = 1) {
  const day = ['A', 'M', 'R', 'B', 'N', 'C'].indexOf(kind)
  return { r: startRun(day, level, kind, 'En forme'), p: plan(day, level, kind) }
}

// Utilise le moteur de production et de petites avancées irrégulières qui passent les limites de bloc.
function advance(r: Run, p: Plan, ms: number) {
  let state = tick(r, p, 0)
  while (ms > 0) {
    const delta = Math.min(1791, ms)
    state = tick(r, p, delta)
    ms -= delta
  }
  return state
}
const beginWod = 720_000
const endWod = 1_320_000

test('Les chronos du cycle s’arrêtent exactement à leur durée, sans inclure le dépassement', () => {
  for (const kind of ['A', 'B', 'C', 'M', 'N'] as const) {
    for (const level of [0, 1, 2] as const) {
      const { r, p } = start(kind, level)
      const mins = kind === 'M' || kind === 'N' ? 12 : 24
      const end = mins * 60_000
      assert.equal(advance(r, p, end - 1), 'running')
      assert.equal(r.index, p.steps.length - 1)
      assert.equal(tick(r, p, 230), 'end')
      assert.equal(tick(r, p, 120), 'end')
      assert.equal(r.active, end)
      assert.equal(r.elapsed, 0)
      assert.equal(r.index, p.steps.length)
      assert.deepEqual(r.hits, [])
      assert.deepEqual(r.laps, [])
      assert.equal(result(r, true).mins, mins)
      assert.equal(result(r, true).done, true)
    }
  }
})

test('De l’échauffement à la force puis au WOD, la pause conserve la prochaine dose', () => {
  const { r, p } = start('A')
  advance(r, p, 239_998)
  assert.equal(p.steps[r.index].mode, 'rest')
  assert.equal(p.steps[r.index].items[0].id, 'strict')
  tick(r, p, 2)
  assert.equal(r.elapsed, 0)
  assert.equal(p.steps[r.index].mode, 'strength')
  assert.equal(p.steps[r.index].items[0].reps, 4)
  advance(r, p, 45_217)
  assert.equal(p.steps[r.index].mode, 'rest')
  assert.equal(r.elapsed, 217)
  assert.equal(p.steps[r.index].items[0].id, 'row')
  hit(r, p)
  assert.deepEqual(r.hits, [])
  assert.deepEqual(r.laps, [])
  advance(r, p, beginWod - 1 - r.active)
  assert.deepEqual(p.steps[r.index].items, p.wod)
  tick(r, p, 2)
  assert.equal(p.steps[r.index].mode, 'amrap')
  assert.equal(r.elapsed, 1)
  assert.equal(stamp(Math.ceil((600000 - r.elapsed) / 1000)), '10:00')
  advance(r, p, endWod - 1 - r.active)
  assert.equal(stamp(Math.ceil((600000 - r.elapsed) / 1000)), '00:01')
  tick(r, p, 1)
  assert.equal(p.steps[r.index].block, 'Retour au calme')
  assert.equal(p.steps[r.index].items[0].id, 'march')
})

test('Interruption ou delta invalide, rechargement JSON puis reprise à la même milliseconde', () => {
  const { r, p } = start('A')
  advance(r, p, beginWod + 32_780)
  hit(r, p)
  advance(r, p, 4_341)
  const snapshot = JSON.stringify(r)
  for (const ms of [2501, 15_000, 3600_000, Infinity, NaN, -20]) {
    assert.equal(tick(r, p, ms), 'pause')
    assert.equal(JSON.stringify(r), snapshot)
  }
  const resume: Run = JSON.parse(snapshot)
  const restored = plan(resume.day, resume.level, resume.kind)
  assert.equal(tick(resume, restored, 0), 'running')
  assert.deepEqual(resume, r)
  assert.equal(p.steps[resume.index].mode, 'amrap')
  assert.equal(resume.elapsed, 37_121)
  assert.equal(resume.active, beginWod + 37_121)
  assert.deepEqual(resume.laps, [33])
  tick(resume, restored, 200)
  assert.equal(resume.elapsed, 37_321)
})

test('AMRAP, double appui ignoré, tour annulé et saisie des reps partielles au bilan', () => {
  const { r, p } = start('A')
  advance(r, p, beginWod)
  for (const seconds of [125, 91, 145, 127]) {
    advance(r, p, seconds * 1000)
    hit(r, p)
  }
  hit(r, p)
  assert.deepEqual(r.laps, [125, 216, 361, 488])
  advance(r, p, 29_000)
  hit(r, p)
  assert.equal(r.laps.pop(), 517)
  advance(r, p, 1_440_000 - r.active)
  const summary: Summary = result(r, true)
  assert.equal(summary.rounds, 4)
  assert.deepEqual(summary.laps, [125, 91, 145, 127])
  assert.equal(summary.time, undefined)
  assert.deepEqual(score(p, { ...summary, reps: 7 }), {
    label: '4 tours + 7 reps',
    value: 131,
    total: 131,
  })
})

test('EMOM, valider ou annuler au repos conserve la minute écoulée', () => {
  const { r, p } = start('B')
  advance(r, p, beginWod)
  for (let minute = 1; minute <= 10; minute++) {
    assert.equal(p.steps[r.index].round, minute)
    assert.equal(p.steps[r.index].mode, 'emom')
    advance(r, p, 43_800)
    hit(r, p)
    advance(r, p, 3_900)
    assert.equal(p.steps[r.index].mode, 'rest')
    if (minute === 2 || minute === 7) hit(r, p)
    advance(r, p, 12_300)
  }
  assert.equal(p.steps[r.index].block, 'Retour au calme')
  assert.deepEqual(r.hits, [1, 3, 4, 5, 6, 8, 9, 10])
  advance(r, p, 120_000)
  const summary: Summary = result(r, true)
  assert.equal(summary.minutes, 8)
  assert.equal(summary.rounds, undefined)
  assert.equal(score(p, summary).value, 8)
})

test('For Time, dernier passage contrôlé et chrono distinct du temps de séance', () => {
  const { r, p } = start('C')
  advance(r, p, beginWod)
  for (let i = 1; i <= 5; i++) {
    advance(r, p, 98_200)
    hit(r, p)
  }
  assert.deepEqual(r.laps, [99, 197, 295, 393])
  advance(r, p, 1_440_000 - r.active)
  const summary: Summary = result(r, true)
  assert.equal(summary.time, 393)
  assert.equal(summary.mins, 24)
  assert.equal(summary.rounds, 4)
  assert.equal(score(p, summary).label, '6 min 33 s')
})

test('For Time, pas de chrono final si la limite intervient avant le dernier tour', () => {
  const { r, p } = start('C')
  advance(r, p, beginWod)
  for (let i = 0; i < 3; i++) {
    advance(r, p, 182_000)
    hit(r, p)
  }
  advance(r, p, endWod - r.active)
  assert.equal(p.steps[r.index].block, 'Retour au calme')
  hit(r, p)
  advance(r, p, 120_000)
  const summary: Summary = result(r, true)
  assert.equal(summary.time, undefined)
  assert.equal(summary.rounds, 3)
  assert.equal(score(p, { ...summary, reps: 5 }).total, 3 * p.per + 5)
})

test('Fin anticipée ou étape sautée, aucune validation de séance implicite', () => {
  for (const kind of ['A', 'B', 'C'] as const) {
    const { r, p } = start(kind)
    advance(r, p, 93_000)
    const early: Summary = result(r, false)
    assert.equal(early.mins, 1.55)
    assert.equal(early.done, false)
    assert.equal(early.minutes, undefined)
    assert.equal(early.rounds, undefined)
    assert.equal(early.time, undefined)
    r.skipped = true
    r.index++
    r.elapsed = 0
    advance(r, p, 1_440_000)
    assert.equal(result(r, true).done, false)
    assert.ok(result(r, true).mins < 24)
  }
})

test('Sans validation, un WOD même terminé ne crée aucune performance et un appui tardif est ignoré', () => {
  for (const kind of ['A', 'B', 'C'] as const) {
    const { r, p } = start(kind)
    advance(r, p, beginWod)
    const initial: Summary = result(r, false)
    assert.equal(initial.minutes, undefined)
    assert.equal(initial.rounds, undefined)
    advance(r, p, 720_000)
    assert.equal(r.index, p.steps.length)
    hit(r, p)
    const end: Summary = result(r, true)
    assert.equal(end.done, true)
    assert.equal(end.minutes, undefined)
    assert.equal(end.rounds, undefined)
    assert.equal(score(p, end).value, undefined)
  }
})
