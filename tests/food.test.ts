import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  aisles,
  eligible,
  groceries,
  ingredients,
  meals,
  menu,
  migrateFood,
  planned,
  protein,
  updatePlan,
  validFood,
  type Food,
} from '../src/food'
import { empty, parseBackup, serialize } from '../src/data'

test('25 recettes et photos distinctes, références et rayons complets', () => {
  assert.equal(meals.length, 25)
  const files = new Set<string>()
  for (const meal of meals) {
    const pic = readFileSync('public/food/' + meal.id + '.webp')
    assert.equal(pic.subarray(8, 12).toString(), 'WEBP')
    files.add(pic.toString('base64'))
    assert.ok(meal.name && meal.alternative && meal.steps && meal.protein > 0 && meal.time > 0)
    for (const [name, n, u] of meal.items) {
      assert.ok(n > 0 && ['g', 'ml', 'pièce'].includes(u))
      assert.ok(aisles[ingredients[name].aisle])
      assert.ok(ingredients[name].per100 !== null || name === 'Huile d’olive')
      assert.ok(ingredients[name].code || name === 'Skyr nature')
    }
  }
  assert.equal(files.size, 25)
  assert.equal(meals[0].protein, Math.round(2 * 9.3 + 0.6 * 14.2 + 1.5 * 0.49 + 0.2 * 15.7))
})
test('8 menus distincts, 14 plats principaux différents chaque semaine dont 11 végétariens', () => {
  const weeks = new Set<string>()
  for (let w = 0; w < 8; w++) {
    const plans = Array.from({ length: 7 }, (_, i) => menu({}, 7 * w + i))
    weeks.add(JSON.stringify(plans))
    const mains = plans.flatMap((ids) => ids.slice(1, 3))
    assert.equal(new Set(mains).size, 14)
    assert.equal(mains.filter((i) => meals[i].vegetarian).length, 11)
    assert.ok(plans.every((ids) => ids.every(eligible)))
  }
  assert.equal(weeks.size, 8)
})
test('Remplacement et portions recalculent protéines et achats sans perdre les autres coches ni les repas consommés', () => {
  const db = empty(),
    data = db.cycles[0].food
  const get = (name: string) => groceries(data, 0).find((item) => item.name === name)
  const salmon = get('Filet de saumon cru')!,
    banana = get('Banane')!
  data.shop = { [salmon.key]: salmon.qty, [banana.key]: banana.qty }
  data.eaten = { '0-2': { id: 14, qty: 1 } }
  const base = protein(planned(data, 0))
  updatePlan(data, 0, 2, 14, 2)
  assert.equal(protein(planned(data, 0)), base + meals[14].protein)
  assert.equal(get(salmon.name)?.qty, 280)
  assert.equal(data.shop[banana.key], banana.qty)
  assert.equal(data.shop[salmon.key], undefined)
  updatePlan(data, 0, 2, 8, 2)
  assert.equal(protein(planned(data, 0)), base - meals[14].protein + 2 * meals[8].protein)
  assert.equal(get(salmon.name), undefined)
  assert.equal(get('Tofu ferme nature égoutté')?.qty, 360)
  assert.equal(data.shop[banana.key], banana.qty)
  assert.deepEqual(data.eaten['0-2'], { id: 14, qty: 1 })
  assert.deepEqual(parseBackup(serialize(db)).cycles[0].food, data)
})
test('Collation exclue du menu et des courses à la demande', () => {
  const data: Food = {}
  const before = protein(planned(data, 0))
  const apples = () => groceries(data, 0).find((item) => item.name === 'Pomme')!.qty
  const n = apples()
  updatePlan(data, 0, 3, 21, 0)
  assert.equal(apples(), n - 1)
  assert.equal(protein(planned(data, 0)), before - meals[21].protein)
  updatePlan(data, 0, 3, 21, 1)
  assert.equal(apples(), n)
})
test('Import V2 préserve les positions cochées même si le menu a changé de version', () => {
  const v2 = { meals: { '1-2': 10 }, shop: { '0-0': true, '0-1': false } }
  const migrated = migrateFood(v2)
  const first = groceries(migrated, 0)[0]
  assert.equal(migrated.shop?.[first.key], first.qty)
  assert.deepEqual(menu(migrated, 1), [1, 8, 10, 22])
  assert.ok(validFood(migrated))
  assert.throws(() => migrateFood({ meals: {}, shop: { '3-96': true } }))
  assert.throws(() => migrateFood({ meals: { '55-2': 30 }, shop: {} }))
})
test('Import des menus refuse champs étrangers, ingrédients inconnus et quantités aberrantes', () => {
  for (const malformed of [
    [],
    null,
    1,
    { meals: null },
    { meals: { '55-2': 1 } },
    { portions: { '56-2': 2 } },
    { eaten: { '1-2': { id: 14, qty: 0 } } },
    { eaten: { '1-2': { id: 14, qty: 13 } } },
    { shop: { '2-pain': true } },
    { favorites: { 25: true } },
    { skipSnack: { 1: 1 } },
    { other: {} },
  ]) {
    assert.equal(validFood(malformed), false)
  }
  assert.ok(validFood({}))
})
