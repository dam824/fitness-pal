import test from 'node:test'
import assert from 'node:assert/strict'
import { empty, historyRows, records, type Log } from '../src/data'
import { plan, kindAt } from '../src/sport'
import { weekReview, dailyCue, recordProgress, sumKnown } from '../src/coach'

function setup() {
  const db = empty(),
    c = db.cycles[0]
  function log(day: number, patch: Partial<Log> = {}) {
    c.logs[day] = { day, kind: kindAt(day), level: 1, ...patch }
  }
  return { db, c, log }
}

test('Le suivi distingue les données absentes, les zéros et les durées décimales', () => {
  const { db, c, log } = setup()
  assert.equal(sumKnown([undefined]), null)
  assert.equal(sumKnown([undefined, 0]), 0)
  assert.equal(weekReview(c, 0, db).sessionTime, null)
  log(0, { done: true, mins: 23.2, walk: 10.1 })
  log(1, { done: false, walk: 7.3 })
  log(2, { weight: 74 })
  log(7, { done: true, mins: 24 })
  const review = weekReview(c, 0, db)
  assert.equal(review.days.length, 7)
  assert.equal(review.completed, 1)
  assert.equal(review.sessionTime, 40.6)
})

test('Les semaines 1 et 4 gardent le créneau C facultatif, même en box', () => {
  const { db, c, log } = setup()
  const profile = { ...db, objective: 'strength' as const }
  assert.equal(weekReview(c, 0, { ...db, objective: 'balance' }).formula.target, 4)
  assert.equal(weekReview(c, 1, profile).formula.target, 3)
  assert.equal(weekReview(c, 3, profile).formula.target, 2)
  c.box[5] = 'C'
  c.kinds[5] = 'X'
  log(5, { done: true, kind: 'X', mins: 30 })
  log(0, { done: true, mins: 24 })
  assert.equal(weekReview(c, 0, profile).formula.actual, 1)
  assert.equal(weekReview(c, 0, profile).completed, 2)
  log(3, { done: true, mins: 24 })
  assert.equal(weekReview(c, 0, profile).reached, true)
})

test('Les objectifs de marche et de vélo utilisent les jours et minutes réellement déclarés', () => {
  const { db, c, log } = setup()
  const endurance = { ...db, objective: 'endurance' as const, activity: 'low' as const }
  assert.equal(weekReview(c, 0, endurance).formula.actual, null)
  assert.equal(weekReview(c, 0, endurance).formula.target, 30)
  assert.equal(weekReview(c, 7, { ...endurance, activity: 'high' }).formula.target, 90)
  log(0, { walk: 15, cardio: 'bike', done: true, mins: 24 })
  log(1, { walk: 15, cardio: 'walk' })
  log(2, { walk: 0 })
  assert.equal(weekReview(c, 0, endurance).formula.actual, 30)
  const fat = weekReview(c, 0, { ...endurance, objective: 'fat' })
  assert.equal(fat.formula.actual, 2)
  assert.equal(fat.reached, true)
})

test('La récupération prime sur l’objectif, sans tenir compte des bilans futurs', () => {
  const { db, log } = setup()
  const profile = { ...db, objective: 'strength' as const }
  const cue = (d: number) => dailyCue(profile, d, plan(d, 1))
  log(0, { done: true, after: 'tired' })
  log(3, { pain: 3 })
  assert.equal(cue(0).title, 'Récupération')
  assert.equal(cue(2).title, 'Récupération')
  assert.equal(cue(3).title, 'Priorité à la récupération')
  assert.equal(cue(6).caution, true)
  assert.equal(cue(7).caution, false)
  log(4, { after: 'worse' })
  assert.equal(cue(7).caution, true)
  log(4, { pain: 0 })
  log(5, { rpe: 9 })
  assert.equal(cue(7).title, 'Récupération')
})

test('Les consignes reprennent les doses réelles et la semaine allégée', () => {
  const { db } = setup()
  const profile = { ...db, objective: 'strength' as const }
  assert.match(dailyCue(profile, 0, plan(0, 0)).text, /3 pompes/)
  assert.match(dailyCue(profile, 0, plan(0, 1)).text, /4 pompes/)
  assert.match(dailyCue(profile, 14, plan(14, 1)).text, /5 pompes/)
  assert.match(dailyCue(profile, 3, plan(3, 1)).text, /6 soulevés/)
  assert.match(dailyCue(profile, 5, plan(5, 1)).text, /25 s/)
  assert.equal(dailyCue(profile, 21, plan(21, 1)).title, 'Semaine allégée')
})

test('La consigne de rythme exige tous les temps de tour', () => {
  const { db, log } = setup()
  const profile = { ...db, objective: 'endurance' as const }
  const cue = () => dailyCue(profile, 7, plan(7, 1), historyRows(db)[0])
  const result = { done: true, load: 8, rounds: 3, reps: 2 }
  log(0, { ...result, laps: [120, 145] })
  assert.doesNotMatch(cue().text, /25 s/)
  log(0, { ...result, laps: [120, 135, 145] })
  assert.match(cue().text, /25 s/)
})

test('Un écart de record exige les mêmes doses, charge, niveau, version et variante', () => {
  const { db, log } = setup()
  const first = { done: true, load: 8, rounds: 3, reps: 2 }
  const best = { ...first, rounds: 4 }
  log(0, first)
  const progress = () => recordProgress(records(db)[0], historyRows(db))
  for (const patch of [
    { load: 10 },
    { level: 0 as const },
    { variant: 'Appui' },
    { legacy: true },
    { done: false },
  ]) {
    log(7, { ...best, ...patch })
    assert.equal(progress(), null)
  }
  log(14, best)
  assert.equal(progress(), null)
  log(49, best)
  assert.match(progress()!, /\+31 reps/)
})

test('Un For Time terminé après un essai incomplet ne confond jamais secondes et répétitions', () => {
  const { db, log } = setup()
  const result = { done: true, load: 8 }
  log(5, { ...result, rounds: 3, reps: 0 })
  log(12, { ...result, rounds: 4, time: 545 })
  const progress = () => recordProgress(records(db)[0], historyRows(db))
  assert.equal(progress(), 'Objectif de tours atteint')
  log(5, { ...result, rounds: 4, time: 560 })
  assert.match(progress()!, /15 secondes gagnées/)
})
