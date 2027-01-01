import test from 'node:test'
import assert from 'node:assert/strict'
import { empty, newCycle, parseBackup, serialize, type DB } from '../src/data'
import { adjustDay, adjustWeek, proposal, proposeWeek, targets } from '../src/foodPersonal'
import {
  plate,
  planned,
  groceries,
  energy,
  protein,
  personalMenu,
  updatePlan,
  validFood,
  meals,
  scales,
  type Food,
} from '../src/food'

function profile(change: Partial<DB> = {}): DB {
  return {
    ...empty(),
    age: 38,
    height: 177,
    base: 85,
    goal: 79,
    sex: 'male',
    objective: 'strength',
    activity: 'moderate',
    ...change,
  }
}
test('Équations adultes, arrondis et choix de ne pas communiquer sa formule', () => {
  const target = targets(profile(), 0)!
  assert.equal(target.energy, 2900)
  assert.equal(target.maintenance, target.energy)
  assert.deepEqual([target.min, target.max], [128, 162])
  assert.equal(targets(profile({ sex: 'female' }), 0)?.energy, 2500)
  assert.ok(targets(profile({ activity: 'low' }), 0)!.energy! < target.energy!)
  assert.ok(targets(profile({ activity: 'high' }), 0)!.energy! > target.energy!)
  const r = targets(profile({ sex: 'unspecified' }), 0)!
  assert.deepEqual(r.estimates, [2500, 2900])
  assert.equal(r.energy, null)
  assert.equal(proposal({}, 0, r), undefined)
})
test('Poids du jour ou antérieur, y compris au changement de cycle', () => {
  const p = profile()
  assert.equal(targets(p, 1)?.measured, false)
  const c = p.cycles[0]
  c.logs[49] = { day: 49, level: 1, kind: c.kinds[49], weight: 82 }
  p.cycles.push(newCycle('2027-02-26'))
  const next = p.cycles[1]
  next.logs[3] = { day: 3, level: 1, kind: next.kinds[3], weight: 81 }
  assert.equal(targets(p, 0)?.weight, 82)
  assert.equal(targets(p, 3)?.weight, 81)
  assert.equal(targets(p, 5)?.measured, true)
})
test('Pas de réduction hors du périmètre ni avec un poids cible inapproprié', () => {
  for (const change of [
    { age: 18 },
    { age: 65 },
    { height: 125 },
    { base: 55 },
    { base: 120 },
    { base: NaN },
  ]) {
    assert.equal(targets(profile(change), 0), undefined)
  }
  for (const change of [{ goal: 85 }, { goal: 88 }, { goal: 45 }, { base: 78, goal: 75 }]) {
    const t = targets(profile({ objective: 'fat', ...change }), 0)!
    assert.equal(t.energy, t.maintenance)
  }
  assert.equal(targets(profile({ objective: 'fat' }), 0)!.energy, 2750)
})
test('Tous les plats ont une énergie positive, les pièces restent entières', () => {
  for (const { id, items } of meals) {
    for (const scale of scales) {
      const current = plate(id, scale)
      assert.ok(current.energy > 0 && current.protein > 0)
      for (const [i, [, n, u]] of items.entries()) {
        assert.equal(current.items[i][1], u === 'pièce' ? n : Math.round((n * scale) / 100))
      }
    }
  }
  assert.equal(plate(0).energy, Math.round(2 * 56 + 0.6 * 367 + 1.5 * 50.8 + 0.2 * 709.4))
})
test('Sur huit semaines, les propositions restent proches du repère et conservent les plats', () => {
  for (const p of [
    profile(),
    profile({ objective: 'fat' }),
    profile({ sex: 'female', height: 162, base: 58, objective: 'endurance' }),
  ]) {
    let count = 0
    const t = targets(p, 0)!
    for (let d = 0; d < 56; d++) {
      const data: Food = {}
      const proposed = proposal(data, d, t)
      assert.deepEqual(data, {})
      if (!proposed) continue
      count++
      const menu = personalMenu(proposed)
      assert.ok(Math.abs(energy(menu) - t.energy!) <= Math.min(150, t.energy! * 0.05))
      assert.ok(energy(menu) >= t.maintenance! - 150)
      assert.ok(protein(menu) >= Math.round(1.2 * p.base) && protein(menu) <= 2 * p.base)
      assert.deepEqual(
        proposed.map((x) => x.id),
        planned(data, d).map((x) => x.id),
      )
    }
    assert.ok(count >= 50)
  }
})
test('L’assiette s’ajuste par personne, les courses pour tous et le journal reste figé', () => {
  const db = profile(),
    data = db.cycles[0].food
  updatePlan(data, 0, 2, 14, 2)
  const base = planned(data, 0)
  const banana = groceries(data, 0).find((g) => g.name === 'Banane')!
  data.shop = { [banana.key]: banana.qty, '0-Filet de saumon cru': 280 }
  data.favorites = { 14: true }
  const t = targets(db, 0)
  const suggestion = proposal(data, 0, t)!
  adjustDay(data, 0, suggestion)
  const today = planned(data, 0)
  assert.ok(today[2].scale! > 100)
  assert.equal(today[2].qty, 2)
  assert.equal(
    groceries(data, 0).find((g) => g.name === 'Filet de saumon cru')?.qty,
    Math.round((140 * today[2].scale!) / 100) * 2,
  )
  assert.deepEqual(data.shop, { [banana.key]: banana.qty })
  assert.deepEqual(data.favorites, { 14: true })
  assert.equal(energy(today) - energy(personalMenu(today)), plate(14, today[2].scale).energy)
  adjustDay(data, 0)
  assert.deepEqual(planned(data, 0), base)
  adjustDay(data, 0, suggestion)
  data.eaten = { '0-2': { ...today[2], qty: 1 } }
  assert.equal(proposal(data, 0, t), undefined)
  adjustDay(data, 0)
  assert.deepEqual(planned(data, 0), today)
  updatePlan(data, 0, 2, 8, 1)
  assert.deepEqual(data.eaten['0-2'], { ...today[2], qty: 1 })
  assert.deepEqual(parseBackup(serialize(db)).cycles[0].food, data)
})
test('Une collation supprimée reste absente, les assiettes aberrantes sont refusées', () => {
  const data: Food = { scale: { '0-3': 115 } }
  updatePlan(data, 0, 3, 21, 0)
  assert.deepEqual(data.scale, {})
  const choices = proposal(data, 0, targets(profile({ sex: 'female' }), 0))
  assert.equal(choices?.[3].qty, 0)
  for (const s of [0, 74, 103, 151, '100', null]) {
    assert.equal(validFood({ scale: { '0-1': s } }), false)
    assert.equal(validFood({ eaten: { '0-1': { id: 14, qty: 1, scale: s } } }), false)
  }
})
test('La semaine ignore les repas notés, les jours décochés et la semaine suivante', () => {
  const db = profile(),
    data = db.cycles[0].food
  data.eaten = { '1-1': { id: 15, qty: 1 } }
  const options = proposeWeek(data, 6, db)
  assert.deepEqual(
    options.map((x) => x.date),
    [0, 1, 2, 3, 4, 5, 6],
  )
  assert.equal(options[1].reason, 'Repas enregistré')
  assert.equal(options[0].reason, '')
  const baseline = groceries(data, 0)
  data.shop = Object.fromEntries(baseline.map((x) => [x.key, x.qty]))
  adjustWeek(data, 6, [...options, ...proposeWeek(data, 7, db)], [0, 1, 3, 4, 5, 6, 7])
  assert.deepEqual(planned(data, 1), planned({}, 1))
  assert.deepEqual(planned(data, 2), planned({}, 2))
  assert.deepEqual(planned(data, 7), planned({}, 7))
  assert.notDeepEqual(planned(data, 0), planned({}, 0))
  assert.equal(proposeWeek(data, 0, db)[0].reason, 'Déjà ajusté')
  const after = groceries(data, 0)
  for (const prev of baseline) {
    assert.equal(
      data.shop[prev.key],
      after.find((x) => x.key === prev.key)?.qty === prev.qty ? prev.qty : undefined,
    )
  }
})
