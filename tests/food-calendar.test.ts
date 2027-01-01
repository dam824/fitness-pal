import test from 'node:test'
import assert from 'node:assert/strict'
import { empty, newCycle, parseBackup, serialize } from '../src/data'
import {
  foodCalendar,
  foodDay,
  foodNavigation,
  foodWeekReview,
  minimumFoodWeeks,
  setFoodCalendar,
  inFoodPlan,
  validFoodDate,
  validFood,
  planned,
  menu,
  mealKey,
  updatePlan,
  groceries,
  energy,
  protein,
  type Food,
} from '../src/food'
import { targets, proposal, proposeWeek, adjustDay, adjustWeek } from '../src/foodPersonal'

const sport = '2027-01-01'
test('Navigation indépendante pour une autre durée ou un autre début, y compris depuis le dîner', () => {
  const c = { start: sport, weeks: 2 }
  assert.deepEqual(foodNavigation({ weeks: 2 }, c, 3, '2027-01-05'), {
    separate: false,
    index: 3,
    actual: 4,
  })
  const long = { weeks: 6 }
  assert.deepEqual(foodNavigation(long, c, 13, '2027-01-22'), { separate: true, index: 21, actual: 21 })
  assert.equal(foodNavigation(long, c, 13, '2027-01-22', '2027-01-04').index, 3)
  const delayed = { start: '2027-01-09', weeks: 2 }
  assert.equal(foodNavigation(delayed, c, 13, '2027-01-03').index, 0)
  assert.equal(foodNavigation(delayed, c, 13, '2027-02-25').index, 13)
  assert.equal(foodNavigation(delayed, c, 10, '2027-01-12', '2027-01-11').index, 2)
  assert.equal(foodNavigation(delayed, c, 10, '2027-01-12', '2027-01-01').index, 3)
})
test('Le dernier poids du sport court reste disponible pour la suite du plan de repas', () => {
  const db = empty()
  const c = Object.assign(newCycle(sport), { weeks: 1 })
  c.food = { weeks: 5 }
  db.cycles = [c]
  c.logs[6] = { day: 6, kind: c.kinds[6], level: 1, weight: 75 }
  c.logs[12] = { day: 12, kind: c.kinds[12], level: 1, weight: 77 }
  assert.equal(targets(db, 32)?.weight, 75)
})
test('Calendrier implicite des anciens cycles, début indépendant et fin inclusive', () => {
  const db = empty(),
    c = db.cycles[0]
  c.start = sport
  assert.deepEqual(foodCalendar({}, sport), { start: sport, end: '2027-02-25', weeks: 8, days: 56 })
  assert.equal(foodDay({}, sport, '2026-12-31'), -1)
  assert.ok(setFoodCalendar(c.food, sport, '2028-02-28', 2))
  assert.equal(c.start, sport)
  assert.deepEqual(foodCalendar(c.food, sport), {
    start: '2028-02-28',
    end: '2028-03-12',
    weeks: 2,
    days: 14,
  })
  assert.equal(foodDay(c.food, sport, '2028-02-29'), 1)
  assert.equal(foodDay(c.food, sport, '2028-03-12'), 13)
  assert.equal(foodDay(c.food, sport, '2028-03-13'), 14)
  assert.deepEqual(parseBackup(serialize(db)).cycles[0].food, c.food)
})
test('Import strict des dates et du nombre de semaines', () => {
  for (const start of [
    '2028-02-30',
    '2027-02-29',
    '2027-11-31',
    '2027-7-01',
    '2027-04-04T20:00Z',
    '0000-01-01',
    null,
    true,
    20,
  ]) {
    assert.equal(validFoodDate(start), false)
    assert.equal(validFood({ start }), false)
  }
  for (const weeks of ['2', 0, -1, 8.5, 9, null, Infinity, true])
    assert.equal(validFood({ weeks }), false)
  assert.equal(validFood({ start: '9999-12-31' }), false)
  for (let weeks = 1; weeks <= 8; weeks++) {
    const data = { start: '2027-03-25', weeks }
    assert.ok(validFood(data))
    const { end } = foodCalendar(data, sport)
    assert.equal(foodDay(data, sport, end), 7 * weeks - 1)
    assert.ok(inFoodPlan(data, 7 * weeks - 1))
    assert.ok(!inFoodPlan(data, 7 * weeks))
  }
})
test('Les dates du journal ne peuvent être décalées ni sortir de la période', () => {
  const data: Food = { eaten: { '14-2': { id: 14, qty: 1 } } }
  const before = structuredClone(data)
  assert.equal(minimumFoodWeeks(data), 3)
  assert.equal(setFoodCalendar(data, sport, '2027-01-02', 8), false)
  assert.equal(setFoodCalendar(data, sport, sport, 2), false)
  assert.deepEqual(data, before)
  assert.equal(validFood({ ...data, weeks: 2 }), false)
  assert.ok(setFoodCalendar(data, sport, sport, 3))
  assert.ok(validFood(data))
  assert.equal(setFoodCalendar(data, '2027-01-02', '2027-01-02', 4), false)
})
test('Un raccourcissement masque les achats et personnalisations sans les détruire', () => {
  const db = empty(),
    data = db.cycles[0].food
  db.sex = 'male'
  updatePlan(data, 7, 2, 14, 2)
  const basket = groceries(data, 1)
  data.shop = Object.fromEntries(basket.map((x) => [x.key, x.qty]))
  const menu7 = planned(data, 7)
  const week2 = proposeWeek(data, 7, db)
  const target = targets(db, 7)
  assert.ok(setFoodCalendar(data, sport, sport, 1))
  assert.equal(targets(db, 7), undefined)
  assert.equal(foodWeekReview(data, 1), undefined)
  assert.deepEqual(groceries(data, 1), [])
  assert.deepEqual(proposeWeek(data, 7, db), [])
  for (const d of [-1, 0.5, 7, 55, 56]) {
    assert.deepEqual(menu(data, d), [])
    assert.deepEqual(planned(data, d), [])
    assert.equal(proposal(data, d, target), undefined)
    assert.throws(() => updatePlan(data, d, 2, 14, 1))
  }
  const before = structuredClone(data)
  adjustDay(data, 7, menu7)
  adjustWeek(data, 7, week2, [7, 8, 9])
  assert.deepEqual(data, before)
  assert.deepEqual(parseBackup(serialize(db)).cycles[0].food, data)
  assert.ok(setFoodCalendar(data, sport, sport, 2))
  assert.deepEqual(planned(data, 7), menu7)
  assert.deepEqual(groceries(data, 1), basket)
  assert.deepEqual(data.shop, before.shop)
})
test('Les pesées suivent les dates civiles même avant ou après le cycle sportif', () => {
  const db = empty()
  db.base = 85
  db.cycles = [newCycle(sport), newCycle('2027-02-26')]
  const [a, b] = db.cycles
  a.logs[54] = { day: 54, level: 1, kind: a.kinds[54], weight: 82 }
  b.logs[0] = { day: 0, level: 1, kind: b.kinds[0], weight: 81 }
  b.logs[4] = { day: 4, level: 1, kind: b.kinds[4], weight: 80 }
  b.food = { start: '2027-02-23', weeks: 3 }
  assert.equal(targets(db, 0)?.weight, 85)
  assert.equal(targets(db, 1)?.weight, 82)
  assert.equal(targets(db, 1)?.measuredDate, '2027-02-24')
  assert.equal(targets(db, 3)?.weight, 81)
  assert.equal(targets(db, 6)?.weight, 81)
  assert.equal(targets(db, 7)?.weight, 80)
  b.food.start = '2027-06-01'
  assert.equal(targets(db, 0)?.weight, 80)
})
test('Bilan sur sept jours, portions personnelles et aucun zéro imputé en cas de journal incomplet', () => {
  const data: Food = { weeks: 1 }
  const original = foodWeekReview(data, 0)!
  updatePlan(data, 0, 2, 14, 4)
  assert.deepEqual(foodWeekReview(data, 0)?.planned, original.planned)
  data.eaten = { '1-1': { id: 15, qty: 1 } }
  assert.equal(foodWeekReview(data, 0)?.eaten, undefined)
  updatePlan(data, 0, 3, 21, 0)
  const logged = planned(data, 0)
    .slice(0, 3)
    .map((p) => ({ ...p, qty: 1, scale: 90 }))
  logged.forEach((p, i) => (data.eaten![mealKey(0, i)] = p))
  const review = foodWeekReview(data, 0)!
  assert.equal(review.days.length, 7)
  assert.equal(review.meals, 4)
  assert.equal(review.complete, 1)
  assert.deepEqual(review.eaten, { energy: energy(logged), protein: protein(logged) })
})
