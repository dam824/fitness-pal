import { chromium } from 'playwright'
import { silence } from '../../tests/silence.js'
import sharp from 'sharp'
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ deviceScaleFactor: 2 })
  await silence(p)
  await p.goto((process.env.ELAN_PREVIEW || 'http://127.0.0.1:5197') + '/art/anatomy/portraits.html')
  const items = []
  for (const [col, id] of ['bridge', 'hollow', 'pike'].entries()) {
    const shots = await p.evaluate(async (id) => {
      const { makeView } = await import('/src/anatomyRenderer.ts')
      const el = document.createElement('canvas')
      el.style = 'width:475px;height:228px'
      document.body.appendChild(el)
      const view = await makeView(el, id)
      const frames = [
        [75, 0],
        [75, 0.55],
        [75, 1],
        [55, 1],
        [110, 1],
      ]
      const data = frames.map(([angle, t]) => {
        view.paint(angle, null, t, true)
        return el.toDataURL()
      })
      view.dispose()
      el.remove()
      return data
    }, id)
    for (const [i, s] of shots.entries()) {
      const input = await sharp(Buffer.from(s.split(',')[1], 'base64'))
        .resize(475, 228)
        .png()
        .toBuffer()
      items.push({ input, top: i * 228, left: col * 475 })
    }
  }
  await sharp({ create: { width: 1425, height: 1140, channels: 3, background: '#0b1c28' } })
    .composite(items)
    .png()
    .toFile('art/anatomy/portraits-floor.png')
} finally {
  await b.close()
}
