import { chromium, webkit } from 'playwright'
import { silence } from '../../tests/silence.js'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'
const { animated } = await tsImport('../../src/anatomy.ts', import.meta.url)
const { frames } = await tsImport('../../src/motion.ts', import.meta.url)
const { phaseImage } = await tsImport('../../src/moves.ts', import.meta.url)
const out = '/tmp/elan-muscles'
await mkdir(out, { recursive: true })
const engine = process.env.WK ? webkit : chromium
const b = await engine.launch({ args: process.env.WK ? [] : ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({
    viewport: { width: 393, height: 852 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  })
  await silence(p)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 200))
  })
  if (process.env.STATIC)
    await p.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (name, ...args) {
        if (name === 'webgl2') return null
        return get.call(this, name, ...args)
      }
    })
  p.setDefaultTimeout(7500)
  const ids = process.argv.slice(2)
  for (const id of ids.length ? ids : ['strict', 'row', 'air', 'hinge', 'reach']) {
    await p.goto(
      (process.env.ELAN_PREVIEW || 'http://127.0.0.1:5187') + '/art/anatomy/check.html?' + id,
    )
    const tap = (l) => (process.env.WK ? l.tap() : l.click())
    const click = (name) => tap(p.getByRole('button', { name, exact: true }).first())
    const shot = async (n) => {
      await p.waitForTimeout(330)
      await p.screenshot({ path: out + '/' + id + '-' + n + '.png' })
    }
    const muscles = p.getByRole('button', { name: 'Muscles 3D', exact: true })
    await muscles.waitFor()
    assert.equal(await muscles.getAttribute('aria-pressed'), 'true')
    await p.locator('.ctrl,.figure img').first().waitFor()
    if (await p.locator('.ctrl').count()) {
      assert.ok(!process.env.STATIC)
      await shot('main')
      const zone = p.locator('.choices button').first()
      await tap(zone)
      assert.equal(await zone.getAttribute('aria-pressed'), 'true')
      await click('Vue initiale')
      assert.equal(await zone.getAttribute('aria-pressed'), 'false')
      if (id === 'strict') {
        await click('Cibles musculaires')
        await shot('squelette')
        await click('Agrandir la vue')
        await shot('zoom')
        await click('Vue initiale')
      }
      if (animated.includes(id)) {
        await click('Voir le geste')
        const slider = p.getByRole('slider', { name: 'Décomposer le geste' })
        await slider.waitFor()
        await p.waitForFunction(() => Number(document.querySelector('.tools3d input')?.value) > 0)
        await click('Pause')
        const framing = frames[id]
        const pose = framing
          ? String(Math.round(framing.duration * framing.poster))
          : id === 'strict'
            ? '3100'
            : '2100'
        await slider.fill(pose)
        await shot('pose')
        assert.equal(await slider.inputValue(), pose)
        await slider.fill('0')
        assert.equal(await slider.inputValue(), '0')
        await click('Reprendre')
        await p.waitForFunction(() => Number(document.querySelector('.tools3d input')?.value) > 0)
        await click('Pause')
        await click('Vue initiale')
        assert.equal(await slider.count(), 0)
      }
      await click('Dos')
      await shot('dos')
      assert.equal(
        await p.getByRole('button', { name: 'Dos', exact: true }).getAttribute('aria-pressed'),
        'true',
      )
    } else {
      assert.ok(process.env.STATIC || process.env.WK)
      await p.locator('.figure img').evaluate((img) => img.decode())
      assert.equal(await p.locator('.tools3d').count(), 0)
      assert.ok(await p.locator('.static-zones').first().innerText())
      await shot('fallback')
    }
    await click('Technique')
    await p.locator('.studio img').evaluate((img) => img.decode())
    assert.equal(await p.locator('.studio img').getAttribute('src'), phaseImage(id, 0))
    console.log(id + ' OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
