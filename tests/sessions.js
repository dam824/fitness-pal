import { fixture, readJournal } from './session-fixture.js'
import { silence } from './silence.js'
import { chromium, webkit } from 'playwright'
import assert from 'node:assert/strict'
// Seule l'horloge du lecteur est avancée. Vue, stockage et boutons sont ceux de la livraison.
const url = process.argv[2] || 'http://127.0.0.1:8793/'
for (const engine of [chromium, webkit]) {
  const b = await engine.launch()
  try {
    for (const [d, kind] of [
      [0, 'AMRAP'],
      [3, 'EMOM'],
      [5, 'For Time'],
      [1, 'Mobilité'],
      [4, 'Mobilité'],
    ]) {
      const p = await b.newPage({
        viewport: { width: 375, height: 667 },
        isMobile: true,
        hasTouch: true,
        locale: 'fr-FR',
      })
      const errors = []
      p.on('pageerror', (e) => errors.push(e.message))
      p.setDefaultTimeout(5000)
      await p.addInitScript(() => {
        let now = 0,
          tick
        const native = window.setInterval
        window.setInterval = (cb, ms, ...a) => {
          if (ms === 100) {
            tick = cb
            return -1
          }
          return native(cb, ms, ...a)
        }
        Object.defineProperty(performance, 'now', { value: () => now })
        window.advance = async (s) => {
          for (let i = 0; i < s; i++) {
            now += 1000
            tick()
            await Promise.resolve()
          }
        }
      })
      await silence(p)
      await fixture(p, url)
      const action = engine === webkit ? 'tap' : 'click'
      const click = (name) => p.getByRole('button', { name, exact: true }).last()[action]()
      const advance = (n) => p.evaluate((n) => window.advance(n), n)
      await click('Programme')
      await p.locator('.schedule').first().waitFor()
      while (await p.getByRole('button', { name: 'Semaine précédente' }).isEnabled())
        await click('Semaine précédente')
      await p.locator('.schedule').nth(d)[action]()
      await click('Lancer la séance')
      if (await p.getByLabel('Signaux sonores').isChecked())
        await p.getByLabel('Signaux sonores')[action]()
      await click(kind === 'Mobilité' ? 'En forme · Démarrer' : 'En forme · Standard')
      const check = async () => {
        const result = await p.evaluate(() => {
          const el = document.querySelector('.boxclock')
          return el.scrollHeight - el.clientHeight
        })
        if (result > 1) errors.push([kind, await p.locator('.gesture').allTextContents(), result])
      }
      if (kind === 'Mobilité') {
        for (let i = 0; i < 12; i++) {
          await check()
          await advance(45)
          await check()
          await advance(15)
        }
      } else {
        for (let i = 0; i < 12; i++) {
          await check()
          await advance(45)
          await check()
          await advance(15)
        }
        if (kind === 'AMRAP') {
          for (let i = 0; i < 4; i++) {
            await advance(122)
            await click('Valider le tour')
          }
          await advance(112)
        } else if (kind === 'For Time') {
          for (let i = 0; i < 4; i++) {
            await advance(91)
            await click('Valider le tour')
          }
          assert.equal(await p.locator('.digits').innerText(), '06:04')
          await click('Retour au calme')
        } else {
          for (let i = 0; i < 10; i++) {
            await advance(41)
            await click('Valider la minute')
            await advance(19)
          }
        }
        await advance(120)
      }
      await p.locator('dialog .form').waitFor()
      assert.equal(await p.getByLabel('Séance réalisée').isChecked(), true)
      if (kind === 'AMRAP') await p.getByLabel('Reps en plus').fill('7')
      await click('Enregistrer mon bilan')
      const log = (await readJournal(p)).cycles[0].logs[d]
      if (kind === 'AMRAP') assert.equal(log.rounds * 31 + log.reps, 131)
      if (kind === 'EMOM') assert.equal(log.minutes, 10)
      if (kind === 'For Time') assert.equal(log.time, 364)
      if (kind === 'Mobilité') assert.equal(log.mins, 12)
      assert.deepEqual(errors, [])
      console.log(engine.name(), kind, log.mins, 'min')
      await p.close()
    }
  } finally {
    await b.close()
  }
}
