import { fixture, readJournal } from './session-fixture.js'
import { silence } from './silence.js'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'
const { animated } = await tsImport('../src/anatomy.ts', import.meta.url)
const { moves } = await tsImport('../src/moves.ts', import.meta.url)
assert.ok(Object.keys(moves).length >= 32)
assert.deepEqual([...animated].sort(), Object.keys(moves).sort())
const base = process.argv[2] || 'http://127.0.0.1:8793/'
const v2 = {
  version: 2,
  elan: {
    name: 'Essai',
    base: 85,
    goal: 79,
    sound: false,
    force: '07:30',
    mobil: '19:00',
    walk: '12:45',
    logs: { 0: { level: 1, done: true, mins: 24, rounds: 3, extra: 4 } },
    swap: {},
    meals: {},
    shop: {},
  },
}
const problems = []
for (const engine of [chromium, webkit]) {
  const b = await engine.launch()
  try {
    const p = await b.newPage({
      viewport: { width: 393, height: 852 },
      locale: 'fr-FR',
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'no-preference',
    })
    p.setDefaultTimeout(4500)
    p.on('pageerror', (e) => problems.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error' && !m.text().includes('ERR_INTERNET_DISCONNECTED'))
        problems.push(m.text().slice(0, 125))
    })
    await p.clock.setFixedTime(new Date('2027-01-01T12:00:00Z'))
    const btn = (n) => p.getByRole('button', { name: n, exact: true }).last()
    const action = engine === webkit ? 'tap' : 'click'
    const click = (n) => btn(n)[action]()
    const field = (n, x) =>
      p
        .getByLabel(n, { exact: true })
        .last()
        .fill('' + x)
    const loc = (s) => p.locator(s).first()
    const visible = (s) => loc(s).waitFor()
    const read = () => readJournal(p)
    const dialog = p.locator('dialog[open]')
    async function waitPreview(parent) {
      const figure = p.locator(parent + ' .figure')
      await figure.waitFor()
      await figure.getByRole('status').waitFor({ state: 'hidden', timeout: 12000 })
      if (await figure.locator('img').count()) {
        await figure.locator('img').evaluate((img) => img.decode())
      } else {
        await figure.locator('canvas').waitFor()
      }
    }
    async function checkAnatomy() {
      const muscles = dialog.getByRole('button', { name: 'Muscles 3D', exact: true })
      await muscles.waitFor()
      assert.equal(await muscles.getAttribute('aria-pressed'), 'true')
      await dialog.locator('.figure .reset, .figure img').waitFor({ timeout: 12000 })
      const flat = dialog.locator('.figure img')
      if (!(await flat.count())) return true
      await flat.evaluate((img) => img.decode())
      assert.ok(await dialog.locator('.static-zones').first().innerText())
      assert.equal(await dialog.locator('.tools3d').count(), 0)
      return false
    }
    async function shot(name) {
      await p.evaluate(async () => {
        await document.fonts.ready
        await Promise.all(
          [...document.images].filter((el) => el.loading !== 'lazy').map((img) => img.decode()),
        )
      })
      await p.waitForTimeout(70)
      const issue = await p.evaluate(() => {
        const x = document.querySelector('.boxclock')
        if (document.documentElement.scrollWidth > innerWidth + 1) return 'débordement horizontal'
        if (x && x.scrollHeight > x.clientHeight + 1)
          return 'chrono trop haut ' + x.scrollHeight + ' / ' + x.clientHeight
        if (
          [...document.querySelectorAll('dialog[open]')].some((a) => a.scrollWidth > a.clientWidth + 1)
        )
          return 'dialogue trop large'
      })
      if (issue) problems.push(engine.name() + ' ' + name + ' ' + issue)
      if (engine === chromium) await p.screenshot({ path: 'qa/' + name + '.png' })
    }
    await silence(p)
    await fixture(p, base)
    await visible('.cover')
    await waitPreview('.cover')
    for (const [width, height] of [
      [375, 667],
      [430, 932],
      [1390, 960],
      [393, 852],
    ]) {
      await p.setViewportSize({ width, height })
      await shot('accueil-' + width)
    }
    await click('Programme')
    await visible('.schedule')
    await shot('programme')
    for (const [d, label] of [
      [1, 'mobilite'],
      [2, 'repos'],
      [5, 'facultative'],
    ]) {
      await p.locator('.schedule').nth(d)[action]()
      await visible('.cover')
      await shot(label)
      await click('Programme')
      await visible('.schedule')
    }
    await click('Semaine suivante')
    await p.getByText('S2 · Régularité').waitFor()
    await click('Semaine précédente')
    await loc('.programrow .ic')[action]()
    await click('Remplacer par la box')
    assert.equal((await read()).cycles[0].kinds[0], 'X')
    await loc('.programrow .ic')[action]()
    await click('Rétablir la séance maison')
    await loc('.programrow .ic')[action]()
    await click('Déplacer la séance')
    await p.locator('dialog .plainrow').first()[action]()
    assert.equal((await read()).cycles[0].kinds[1], 'A')
    await loc('.programrow .ic')[action]()
    await click('Déplacer la séance')
    await p.locator('dialog .plainrow').first()[action]()
    await click('Mouvements')
    await visible('.library')
    await waitPreview('.feature')
    const feature = p.getByRole('region', { name: 'Explorer les animations 3D' })
    const film = feature.locator('.film')
    assert.equal(await film.locator('button').count(), animated.length)
    assert.ok(
      await film.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        return (
          rect.top >= 0 &&
          rect.bottom <= document.querySelector('.head nav').getBoundingClientRect().top
        )
      }),
      'Le sélecteur de gestes doit être visible sans faire défiler la page mobile',
    )
    await shot('bibliotheque')
    assert.equal(await p.locator('.library button').count(), Object.keys(moves).length)
    const squats = film.getByRole('button', { name: 'Aperçu · Air squats' })
    await squats[action]()
    await waitPreview('.feature')
    assert.equal(await squats.getAttribute('aria-pressed'), 'true')
    assert.equal(await feature.locator('h2').innerText(), 'Air squats')
    const flat = await feature.locator('.figure img').isVisible()
    await feature.getByRole('button', { name: flat ? 'Voir la fiche' : 'Voir le geste' })[action]()
    if (await checkAnatomy()) {
      const slider = dialog.getByRole('slider', { name: 'Décomposer le geste' })
      await click('Pause')
      await slider.fill('2100')
      await shot('air-squat-pause')
      assert.equal(await slider.inputValue(), '2100')
      await click('Reprendre')
      await p.waitForFunction(() => document.querySelector('dialog .tools3d input')?.value !== '2100')
      await click('Pause')
      assert.notEqual(await slider.inputValue(), '2100')
    } else await shot('air-squat-face-dos')
    await click('Fermer')
    await loc('.library button')[action]()
    await checkAnatomy()
    await click('Technique')
    await click('Position suivante')
    assert.equal(await dialog.locator('.studio img').getAttribute('src'), '/poses/strict-1.webp')
    await shot('mouvement')
    await click('Changer la taille')
    await click('Position suivante')
    await click('Changer la taille')
    await click('Fermer')
    await click('Suivi')
    await visible('.blank')
    await shot('suivi-vide')
    await click('Aujourd’hui')
    await click('Lancer la séance')
    await click('En forme · Standard')
    await visible('.digits')
    await click('Pause')
    await p.reload()
    await visible('.digits')
    assert.match(await loc('.clocktitle').innerText(), /Pause/i)
    await click('Quitter')
    await click('Abandonner sans enregistrer')
    console.log(engine.name(), 'navigation, programmation et reprise')
    async function stage(index, kind = 'A', day = 0) {
      if (await p.locator('.boxclock').count()) {
        await click('Quitter')
        await click('Abandonner sans enregistrer')
        await visible('.cover')
      }
      await p.evaluate(
        (r) =>
          localStorage.setItem(
            'elan4.' + JSON.parse(localStorage.getItem('elan4.device')).id + '.elan.chrono',
            JSON.stringify(r),
          ),
        {
          day,
          kind,
          level: 1,
          index,
          initial: 'En forme',
          elapsed: 250,
          active: index * 30000 + (index % 2 ? 15000 : 0) + 250,
          laps: [],
          hits: [],
          skipped: false,
        },
      )
      await p.reload()
      await click('Reprendre')
    }
    for (const [index, name] of [
      [8, 'strict'],
      [9, 'row'],
      [24, 'step'],
    ]) {
      await stage(index)
      await shot('pilote-' + name + '-chrono')
      await loc('.gesture')[action]()
      await checkAnatomy()
      await shot('pilote-' + name + '-fiche')
      const digits = await loc('.digits').textContent()
      await p.waitForTimeout(1100)
      assert.equal(await loc('.digits').textContent(), digits)
      await click('Fermer')
      assert.equal(await loc('.digits').textContent(), digits)
      await click('Pause')
    }
    for (const [kind, d] of [
      ['B', 3],
      ['C', 5],
      ['A', 0],
    ]) {
      await stage(24, kind, d)
      for (const [width, height] of [
        [375, 667],
        [667, 375],
        [430, 932],
        [393, 852],
      ]) {
        await p.setViewportSize({ width, height })
        await shot('chrono-' + kind + '-' + width)
      }
      if (kind === 'B') {
        await click('Valider la minute')
        await click('Annuler la minute')
        await click('Valider la minute')
      } else {
        await click('Valider le tour')
        await click('Annuler le dernier tour')
        await click('Valider le tour')
      }
      await click('Quitter')
      await click('Passer au bilan')
      await visible('dialog .form')
      if (kind !== 'A') {
        await click('Fermer')
        await click('Quitter sans enregistrer')
      }
    }
    await field('Tours complets', 4)
    await field('Reps en plus', 7)
    await field('Charge réelle (kg)', 8)
    await field('Durée réelle (min)', 24)
    if (!(await p.getByLabel('Séance réalisée').isChecked()))
      await p.getByLabel('Séance réalisée')[action]()
    await p.getByText('Poids, sommeil et mobilité')[action]()
    await field('Mon poids (kg)', '84,5')
    await p.reload()
    await visible('dialog .form')
    assert.match(await loc('.score').innerText(), /131 reps/)
    await shot('bilan')
    await click('Enregistrer mon bilan')
    await p.reload()
    await click('Suivi')
    await visible('.record')
    assert.match(await loc('.record').innerText(), /131 reps/)
    await shot('suivi-exemple')
    await loc('.record')[action]()
    await field('Reps en plus', 6)
    await click('Enregistrer mon bilan')
    await p.getByText('130 reps', { exact: true }).first().waitFor()
    await click('Poids')
    await visible('.chart')
    assert.match(await loc('.chart').innerText(), /84.5/)
    await click('Profil et réglages')
    async function upload(data) {
      await p.locator('input[type=file]').setInputFiles({
        name: 'v2.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(data)),
      })
    }
    await upload(v2)
    await click('Confirmer la restauration')
    await visible('.daily .cover')
    const imported = await read()
    assert.equal(imported.name, 'Essai')
    assert.equal(imported.cycles[0].logs[0].reps, 4)
    await click('Profil et réglages')
    await upload({ version: 2, elan: { ...v2.elan, logs: { 0: { pain: 42 } } } })
    await visible('dialog .error')
    assert.deepEqual(await read(), imported)
    await click('Revoir la copie avant import')
    await click('Confirmer la restauration')
    assert.equal((await read()).cycles[0].logs[0].reps, 6)
    await click('Profil et réglages')
    const archived = (await read()).cycles[0]
    await click('Commencer un autre cycle')
    await click('Une')
    await click('6 ou plus')
    await click('10 à 30 min')
    await click('Oui, 8 kg')
    await click('Choisir mes dates')
    await click('Archiver et créer le cycle')
    await visible('.daily .cover')
    const renewed = await read()
    assert.equal(renewed.cycles.length, 2)
    assert.deepEqual(renewed.cycles[0], archived)
    assert.equal(renewed.cycles[1].assessment.weight, true)
    console.log(engine.name(), 'chrono, bilan, correction, restauration et archives')
    await p.locator('.plainrow').filter({ hasText: 'Marche ou vélo' })[action]()
    await click('Vélo')
    await field('Cumul du jour (min)', 23)
    await field('Distance (km)', '7,3')
    await click('Enregistrer ma sortie')
    await p.reload()
    assert.equal((await read()).cycles[1].logs[0].km, 7.3)
    await click('Profil et réglages')
    const downloaded = p.waitForEvent('download')
    await click('Exporter en JSON')
    const out = await downloaded
    const fs = await import('node:fs/promises')
    assert.deepEqual(JSON.parse(await fs.readFile(await out.path(), 'utf8')).elan, await read())
    await click('Fermer')
    if (engine === chromium) {
      await p.waitForFunction(() => navigator.serviceWorker.controller)
      await p.context().setOffline(true)
      await p.reload()
      await click('Lancer la séance')
      await click('En forme · Standard')
      await loc('.gesture')[action]()
      await checkAnatomy()
      await click('Technique')
      await visible('.studio img')
      await loc('.studio img').evaluate((img) => img.decode())
      await click('Fermer')
      await click('Quitter')
      await click('Passer au bilan')
      await field('Effort sur 10', 5)
      await click('Enregistrer mon bilan')
      assert.equal((await read()).cycles[1].logs[0].rpe, 5)
      console.log('hors ligne après activation du service worker')
    }
  } finally {
    await b.close()
  }
}
assert.deepEqual(problems, [])
