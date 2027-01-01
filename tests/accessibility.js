import { fixture } from './session-fixture.js'
import { silence } from './silence.js'
import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch()
const errors = [],
  scans = []
try {
  const ctx = await b.newContext({
    viewport: { width: 393, height: 852 },
    locale: 'fr-FR',
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const p = await ctx.newPage()
  p.setDefaultTimeout(4500)
  await p.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'))
  await silence(p)
  await p.goto('http://127.0.0.1:8793/')
  await scan('connexion', '.gate form')
  await fixture(p, process.argv[2] || 'http://127.0.0.1:8793/')
  const click = (name) => p.getByRole('button', { name, exact: true }).last().click()
  async function scan(name, selector) {
    await p.waitForSelector(selector)
    scans.push(name)
    const report = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    for (const v of report.violations)
      errors.push([name, v.id, v.nodes[0].target, v.nodes[0].failureSummary])
  }
  await scan('accueil', '.cover')
  await click('Profil et réglages')
  await scan('profil', 'dialog')
  await click('Fermer')
  for (const [name, selector] of [
    ['Programme', '.schedule'],
    ['Mouvements', '.feature .film button[aria-pressed=true]'],
    ['Nutrition', '.food'],
    ['Suivi', '.blank'],
  ]) {
    await click(name)
    await scan(name, selector)
    if (name === 'Mouvements') {
      await p.locator('.feature .watch').click()
      const dialog = p.locator('dialog[open]')
      await dialog.locator('.figure .reset, .figure img').waitFor({ timeout: 12000 })
      if (await dialog.locator('.play3d').count()) {
        await dialog.getByRole('button', { name: 'Reprendre', exact: true }).waitFor()
        await scan('décomposition', 'dialog .tools3d input[type=range]')
        await click('Vue initiale')
      }
      await scan('anatomie', 'dialog .figure .reset, dialog .static-zones')
      await p.screenshot({ path: 'qa/anatomie.png' })
      await click('Technique')
      await scan('fiche', 'dialog .studio img')
      await click('Fermer')
    }
  }
  await click('Ajouter un bilan')
  await scan('bilan', 'dialog form')
  await click('Fermer')
  await click('Quitter sans enregistrer')
  await click('Aujourd’hui')
  await click('Lancer la séance')
  await click('En forme · Standard')
  await scan('chrono', '.clockbody')
  assert.deepEqual(errors, [])
  console.log('axe-core · aucun échec détecté sur les ' + scans.length + ' vues inspectées')
} finally {
  await b.close()
}
