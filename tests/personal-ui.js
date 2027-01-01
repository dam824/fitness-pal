import { chromium, webkit } from 'playwright'
import { silence } from './silence.js'
import { base, fixture, readJournal } from './session-fixture.js'
import assert from 'node:assert/strict'
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch(
    engine === chromium ? { args: ['--enable-unsafe-swiftshader'] } : {},
  )
  try {
    const p = await browser.newPage({
      viewport: { width: 375, height: 812 },
      isMobile: true,
      hasTouch: true,
      locale: 'fr-FR',
    })
    const failures = []
    p.on('pageerror', (err) => failures.push(err.message))
    p.on('response', (r) => {
      if (r.status() >= 400) failures.push([r.status(), r.url()])
    })
    p.setDefaultTimeout(10500)
    await silence(p)
    await fixture(p)
    const action = engine === webkit ? 'tap' : 'click'
    const click = (name) => p.getByRole('button', { name, exact: true }).last()[action]()
    await p.waitForSelector('.daily')
    await p.goto(base + '#depart')
    await p.waitForSelector('.setup .assessment')
    await p.getByLabel('Mon objectif').selectOption('strength')
    for (const f of await p.locator('.assessment fieldset').all())
      await f.locator('button').first()[action]()
    assert.match(await p.locator('.setup .preview').innerText(), /Pompes au mur/i)
    await click('Choisir mes dates')
    await p.getByLabel('Premier jour').fill('2031-02-05')
    await p.getByLabel('Durée du cycle').selectOption('2')
    await p.getByRole('switch')[action]()
    await p.getByLabel('Premier repas').fill('2031-02-08')
    await p.getByLabel('Durée des menus').selectOption('3')
    const sync = p.waitForResponse(
      (r) => r.url().endsWith('/journal') && r.request().method() === 'PUT',
    )
    await click('Mettre à jour mon programme')
    assert.equal((await sync).status(), 200)
    await p.reload()
    await p.waitForSelector('.daily .future')
    assert.match(await p.locator('.future').innerText(), /5 février/)
    assert.equal(await p.locator('.dinner').count(), 0)
    assert.match(await p.locator('.outline').innerText(), /Pompes au mur/)
    await click('Programme')
    await p.waitForSelector('.cycle')
    assert.equal(await p.locator('.cycle button').count(), 2)
    await click('Semaine suivante')
    assert(await p.getByRole('button', { name: 'Semaine suivante' }).isDisabled())
    await click('Nutrition')
    const cal = p.locator('.calendarLink')
    await cal.waitFor()
    assert.match(await cal.innerText(), /8 février/i)
    await cal[action]()
    await p.getByLabel('Jour à afficher').fill('2031-02-28')
    await click('Valider le calendrier')
    assert.match(await cal.innerText(), /28 février/i)
    assert(await p.getByRole('button', { name: 'Suivant', exact: true }).isDisabled())
    await click('Programme')
    await p.waitForSelector('.cycle')
    assert.equal((await p.locator('.cycle button[aria-pressed=true]').innerText()).slice(0, 2), 'S2')
    await p.goto(base + '#mouvements')
    await p.waitForSelector('.library')
    await click('Mon programme')
    assert.ok((await p.locator('.library button').count()) < 32)
    assert.match(await p.locator('.library').innerText(), /Pompes au mur/)
    assert.doesNotMatch(await p.locator('.library').innerText(), /Pompes tempo/)
    await p.goto(base + '#mouvements/wallPush')
    await p.waitForSelector('dialog .figure img, dialog .layers')
    const data = await readJournal(p)
    assert.equal(data.cycles.length, 1)
    assert.equal(data.cycles[0].food.start, '2031-02-08')
    assert.equal(data.cycles[0].weeks, 2)
    assert.equal(data.cycles[0].food.weeks, 3)
    assert.deepEqual(failures, [])
    console.log(
      engine.name(),
      '· Programme sans charge, départ mercredi, menus samedi, limites, liens directs et synchronisation OK',
    )
  } finally {
    await browser.close()
  }
}
