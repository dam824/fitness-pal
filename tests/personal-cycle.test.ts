import { test } from 'node:test'
import assert from 'node:assert/strict'
import { newCycle, empty, serialize, parseBackup, historyRows, clamp, totalDays } from '../src/data'
import { plan, suggestedLevel, type Assessment } from '../src/sport'
const assessment: Assessment = {
  objective: 'endurance',
  push: 0,
  frequency: 0,
  stamina: 0,
  weight: false,
}
test('Deux calendriers sont conservés sans fausser les scores des cycles antérieurs', () => {
  const db = empty(),
    c = newCycle('2027-01-06', 2, assessment)
  c.food = { start: '2027-02-02', weeks: 5 }
  const old = db.cycles[0]
  old.logs[0] = { day: 0, level: 1, kind: 'A' }
  c.logs[0] = { day: 0, level: suggestedLevel(assessment), kind: 'A' }
  db.cycles.push(c)
  db.objective = assessment.objective
  const copy = parseBackup(serialize(db))
  assert.deepEqual(copy, db)
  assert.equal(totalDays(c), 14)
  assert.equal(clamp(55, c), 13)
  assert.equal(clamp(-4, c), 0)
  assert.equal(clamp(55, old), 55)
  const [second, first] = historyRows(copy)
  assert.equal(second.plan.protocol, plan(0, 0, 'A', assessment).protocol)
  assert.equal(first.plan.protocol, plan(0, 1, 'A').protocol)
  assert.notEqual(first.protocol, second.protocol)
})
test('Import refusé si dates, évaluation ou indices sortent des bornes du cycle', () => {
  for (const patch of [
    { weeks: 1.5 },
    { weeks: 0 },
    { weeks: 9 },
    { assessment: { ...assessment, push: 3 } },
    { assessment: { ...assessment, weight: 8 } },
    { logs: { 7: { day: 7, level: 1, kind: 'A' } } },
  ]) {
    const db = empty()
    db.cycles = [Object.assign(newCycle('2027-01-06', 1, assessment), patch)]
    assert.throws(() => parseBackup(serialize(db)))
  }
})
