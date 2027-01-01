import { chromium } from 'playwright'
import { silence } from '../../tests/silence.js'
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const out = '/tmp/elan-muscles'
await mkdir(out, { recursive: true })
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ deviceScaleFactor: 2 })
  await silence(p)
  await p.goto((process.env.ELAN_PREVIEW || 'http://127.0.0.1:5187') + '/art/anatomy/posters.html')
  await p.waitForFunction(() => window.moves)
  const ids = await p.evaluate(() => window.moves),
    gallery = []
  for (const [i, id] of ids.entries()) {
    const plates = await p.evaluate((id) => window.renderAtlas(id), id)
    const dest = 'public/anatomy/' + id + '.webp'
    await sharp({ create: { width: 728, height: 740, channels: 4, background: '#00000000' } })
      .composite(
        plates.map((url, x) => ({
          input: Buffer.from(url.split(',')[1], 'base64'),
          left: x * 364,
          top: 0,
        })),
      )
      .webp({ quality: 82 })
      .toFile(dest)
    gallery.push({
      input: await sharp(dest).resize(180, 183).png().toBuffer(),
      top: Math.floor(i / 5) * 188,
      left: (i % 5) * 185,
    })
  }
  await mkdir('public/poses', { recursive: true })
  const frames = [],
    selected = process.argv.slice(2)
  for (const [j, id] of (await p.evaluate(() => window.extras)).entries()) {
    if (selected.length && !selected.includes(id)) continue
    for (const [i, url] of (await p.evaluate((k) => window.phases(k), id)).entries()) {
      const dest = 'public/poses/' + id + '-' + i + '.webp'
      await sharp(Buffer.from(url.split(',')[1], 'base64'))
        .webp({ quality: 91 })
        .toFile(dest)
      frames.push({
        input: await sharp(dest).resize(232, 167).png().toBuffer(),
        top: j * 169,
        left: i * 234,
      })
    }
  }
  await sharp({ create: { width: 936, height: 169 * ids.length, channels: 3, background: '#0b1c28' } })
    .composite(frames)
    .png()
    .toFile(out + '/positions.png')
  await sharp({
    create: { width: 925, height: Math.ceil(ids.length / 5) * 188, channels: 3, background: '#0b1c28' },
  })
    .composite(gallery)
    .png()
    .toFile(out + '/regions.png')
  console.log(ids.length + ' diptyques produits et réunis dans ' + out + '/regions.png')
} finally {
  await b.close()
}
