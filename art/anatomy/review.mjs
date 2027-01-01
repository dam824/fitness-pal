import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { silence } from '../../tests/silence.js'
await mkdir('/tmp/elan-muscles', { recursive: true })
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await b.newPage({ viewport: { width: 618, height: 1024 }, deviceScaleFactor: 1.75 })
  await silence(p)
  await p.goto((process.env.ELAN_PREVIEW || 'http://127.0.0.1:5187') + '/art/anatomy/check.html?strict')
  await p.locator('.ctrl').waitFor()
  const shot = async (n) => {
    await p.waitForTimeout(150)
    await p.locator('.figure').screenshot({ path: '/tmp/elan-muscles/press-' + n + '.png' })
  }
  await p.getByText('Voir le geste').click()
  await p.getByText('Pause', { exact: true }).click()
  await shot('start')
  await p.getByText('Reprendre', { exact: true }).click()
  await p.waitForTimeout(1150)
  await p.getByText('Pause', { exact: true }).click()
  await shot('half')
  await p.getByText('Reprendre', { exact: true }).click()
  await p.waitForTimeout(1750)
  await p.getByText('Pause', { exact: true }).click()
  await shot('low')
  await p.locator('.left').click()
  await shot('angle')
} finally {
  await b.close()
}
