// Exerce les véritables entrées de la bibliothèque de production. Une fiche qui
// bascule silencieusement sur une image fixe doit faire échouer ce parcours.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { tsImport } from 'tsx/esm/api'
import { fixture, base } from './session-fixture.js'
import { silence } from './silence.js'
import sharp from 'sharp'

const { moves } = await tsImport('../src/moves.ts', import.meta.url)
const { frames } = await tsImport('../src/motion.ts', import.meta.url)
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({
    viewport: { width: 393, height: 852 },
    locale: 'fr-FR',
    reducedMotion: 'no-preference',
    hasTouch: true,
    isMobile: true,
  })
  await silence(p)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(11000)
  await fixture(p, base)
  await p.getByRole('button', { name: 'Mouvements', exact: true }).tap()
  const entries = p.locator('.library button')
  await entries.first().waitFor()
  assert.equal(await entries.count(), Object.keys(moves).length)
  const dialog = p.locator('dialog[open]')
  const tap = (name) => dialog.getByRole('button', { name, exact: true }).tap()
  const canvas = dialog.locator('.figure canvas')
  const slider = dialog.locator('.tools3d input')
  const shot = async () => {
    await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    return canvas.screenshot({ animations: 'disabled' })
  }
  const items = []
  for (const [i, [id, move]] of Object.entries(moves).entries()) {
    const row = entries.nth(i)
    assert.equal(await row.locator('h3').innerText(), move.name)
    await row.tap()
    await slider.waitFor()
    await p.waitForFunction(() => Number(document.querySelector('dialog .tools3d input')?.value) > 0)
    await tap('Pause')
    await slider.fill('0')
    const initial = await shot()
    const f = frames[id]
    await slider.fill(String(f ? Math.round(f.duration * f.poster) : id === 'strict' ? 3000 : 2100))
    const key = await shot()
    assert.ok(!initial.equals(key), id + ' : vue immobile')
    const diff = async (a, b) => {
      const raw = (buf) => sharp(buf).removeAlpha().raw().toBuffer()
      const [a1, b1] = await Promise.all([raw(a), raw(b)])
      let delta = 0
      for (let k = 0; k < a1.length; k++) if (Math.abs(a1[k] - b1[k]) > 16) delta++
      return delta
    }
    assert.ok((await diff(initial, key)) > 800, id + ' : animation imperceptible')
    await tap('Tourner à gauche')
    assert.ok((await diff(key, await shot())) > 3000, id + ' : rotation bloquée')
    await dialog.getByRole('button', { name: /Lecture au ralenti/ }).tap()
    assert.equal(await dialog.locator('.speed').getAttribute('aria-pressed'), 'true')
    await tap('Reprendre')
    await tap('Pause')
    assert.ok(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      id + ' : débordement',
    )
    await tap('Technique')
    for (let j = 0; j < move.phases.length; j++) {
      if (j) await tap('Position suivante')
      assert.equal(
        await dialog.locator('.studio img').getAttribute('src'),
        '/poses/' + id + '-' + j + '.webp',
      )
      await dialog.locator('.studio img').evaluate((img) => img.decode())
    }
    await tap('Fermer')
    await dialog.waitFor({ state: 'hidden' })
    items.push({
      input: await sharp(key).resize(215, 225).png().toBuffer(),
      top: Math.floor(i / 4) * 231,
      left: (i % 4) * 221,
    })
    console.log(id + ' · lecture, rotation, ralenti et ' + move.phases.length + ' positions')
  }
  assert.deepEqual(errors, [])
  await sharp({
    create: {
      width: 878,
      height: Math.ceil(items.length / 4) * 231 - 6,
      channels: 3,
      background: '#07131c',
    },
  })
    .composite(items)
    .png()
    .toFile('qa/lecteur-3d.png')
  console.log(items.length + ' animations contrôlées dans le navigateur')
} finally {
  await browser.close()
}
