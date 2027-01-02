import { fixture, readJournal } from './session-fixture.js'
import { silence } from './silence.js'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'

// Starts with an isolated, empty browser context. Pass the server URL as the first argument.
const base = process.argv[2] || 'http://127.0.0.1:8793/'
for (const driver of [chromium, webkit]) {
  const browser = await driver.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 393, height: 852 },
      locale: 'fr-FR',
      isMobile: true,
      hasTouch: true,
    })
    const errors = []
    page.setDefaultTimeout(7500)
    page.on('pageerror', (error) => errors.push(String(error)))
    await page.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'))
    const action = driver === webkit ? 'tap' : 'click'
    const click = (name) => page.getByRole('button', { name, exact: true }).last()[action]()
    const check = async (name) => {
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.images].filter((el) => el.loading !== 'lazy').map((img) => img.decode()),
        )
      })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        name,
      )
      assert.equal(
        await page.evaluate(() =>
          Array.from(document.querySelectorAll('dialog[open]')).some(
            (x) => x.scrollWidth > x.clientWidth + 1,
          ),
        ),
        false,
        name,
      )
      if (driver === chromium && [393, 'list', 'recipe'].includes(name)) {
        await page.screenshot({
          path: 'qa/nutrition-' + { 393: 'menu', list: 'courses', recipe: 'recette' }[name] + '.png',
        })
      }
      if (process.env.FOOD_QA)
        await page.screenshot({
          path: process.env.FOOD_QA + '/food-' + driver.name() + '-' + name + '.png',
        })
    }
    await silence(page)
    await fixture(page, base)
    await click('Nutrition')
    await page.waitForSelector('.food')
    for (const [width, height] of [
      [393, 852],
      [430, 932],
      [1280, 920],
      [375, 667],
    ]) {
      await page.setViewportSize({ width, height })
      await check(width)
    }
    await click('Courses')
    await page.locator('.columns label').first()[action]()
    await check('list')
    await click('Menu')
    await click('Remplacer')
    await check('swap')
    await page.locator('dialog .mini').first()[action]()
    await page.locator('.food .cover')[action]()
    await click('Ajouter une portion')
    assert.match(await page.locator('dialog').innerText(), /320\s*g/)
    assert.match(await page.locator('dialog').innerText(), /62\s*g au total/)
    await check('recipe')
    await click('J’ai mangé')
    await check('record')
    await click('Enregistrer')
    await page.reload()
    await click('Nutrition')
    await page.waitForSelector('.food')
    const food = () => readJournal(page).then((d) => d.cycles[0].food)
    const data = await food()
    assert.equal(data.eaten['0-2'].qty, 1)
    assert.equal(data.portions['0-2'], 2)
    assert.equal(data.shop['0-Banane'], 4)
    await click('Recettes')
    await click('Favoris')
    await check('empty')
    await click('Tout')
    const firstHeart = page.getByRole('button', { name: /^Favori · / }).first()
    assert.equal(await firstHeart.getAttribute('aria-pressed'), 'false')
    await firstHeart[action]()
    assert.equal(await firstHeart.getAttribute('aria-pressed'), 'true')
    const filters = page.getByRole('group', { name: 'Filtrer les recettes' })
    await filters.getByRole('button', { name: 'Tout', exact: true }).press('ArrowRight')
    assert.equal(
      await filters.getByRole('button', { name: 'Favoris' }).getAttribute('aria-pressed'),
      'true',
    )
    assert.equal(await page.locator('.browse .mini').count(), 1)
    await check('favorite')
    await page.locator('.browse .mini').first()[action]()
    const detailHeart = page.getByRole('button', { name: 'Recette favorite' })
    assert.equal(await detailHeart.getAttribute('aria-pressed'), 'true')
    await detailHeart[action]()
    assert.equal(await detailHeart.getAttribute('aria-pressed'), 'false')
    await click('Choisir pour le petit déjeuner')
    await page.locator('.batch')[action]()
    await check('batch')
    await click('Remplacer le déjeuner de demain')
    await click('Fermer')
    await click('Suivant')
    assert.equal((await food()).meals['1-1'], data.meals['0-2'])
    assert.deepEqual(errors, [])
    console.log(driver.name(), 'OK')
  } finally {
    await browser.close()
  }
}
