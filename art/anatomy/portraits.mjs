// npm run dev -- --host 127.0.0.1 --port 5197 --strictPort
// node art/anatomy/portraits.mjs
import { chromium } from 'playwright'
import { silence } from '../../tests/silence.js'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir = 'public/portraits'
await mkdir(dir, { recursive: true })
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ deviceScaleFactor: 2 })
  await silence(p)
  // Seule la caméra de cette page de travail change. Le modèle et les articulations restent ceux d’Élan.
  await p.route('**/src/anatomyRenderer.ts*', async (route) => {
    const response = await route.fetch()
    const src = await response.text()
    const body = src.replace(
      'camera.updateProjectionMatrix()',
      `
  {
   const [az,H,y,z,alt]=window.portrait,W=H*canvas.clientWidth/canvas.clientHeight,theta=az*Math.PI/180
   camera.left=-W/2;camera.right=W/2;camera.bottom=-H/2;camera.top=H/2
   camera.position.set(400*Math.sin(theta),y+alt,z+400*Math.cos(theta))
   camera.lookAt(0,y,z)
   window.portraitDone=true
  }
  camera.updateProjectionMatrix()`,
    )
    await route.fulfill({ response, body })
  })
  p.on('pageerror', (err) => console.log(err))
  await p.goto((process.env.ELAN_PREVIEW || 'http://127.0.0.1:5197') + '/art/anatomy/portraits.html')
  await p.waitForFunction(() => window.ids)
  const ids = await p.evaluate(() => window.ids)
  assert.equal(ids.length, 64)
  const selected = process.argv.slice(2)
  for (const key of ids) {
    if (selected.length && !selected.includes(key)) continue
    const shot = await p.evaluate((key) => window.renderPortrait(key), key)
    const pose = key.endsWith('-pose'),
      w = pose ? 520 : 400,
      h = pose ? 340 : 400
    const dest = dir + '/' + key + '.webp'
    await sharp(Buffer.from(shot.split(',')[1], 'base64'))
      .resize(w, h)
      .webp({ quality: 90, alphaQuality: 96 })
      .toFile(dest)
    const m = await sharp(dest).metadata()
    assert.ok(m.hasAlpha && m.width === w && m.height === h, key)
  }
  console.log((selected.length || ids.length) + ' WebP produits avec canal alpha')
  const pages = [
    [151, 5, ids.slice(0, 32), 'grid'],
    [64, 5, ids.slice(0, 32), 'mini'],
    [390, 2, ids.slice(32), 'poses'],
  ]
  for (const [w, cols, keys, label] of pages) {
    const h = label === 'poses' ? 255 : w
    const items = await Promise.all(
      keys.map(async (key, i) => ({
        input: await sharp(dir + '/' + key + '.webp')
          .resize(w, h)
          .png()
          .toBuffer(),
        top: Math.floor(i / cols) * (h + 8),
        left: (i % cols) * (w + 8),
      })),
    )
    await sharp({
      create: {
        width: cols * (w + 8),
        height: Math.ceil(keys.length / cols) * (h + 8),
        channels: 3,
        background: '#0b1c28',
      },
    })
      .composite(items)
      .png()
      .toFile('art/anatomy/portraits-' + label + '.png')
  }
} finally {
  await b.close()
}
