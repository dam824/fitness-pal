import { silence } from './silence.js'
import { chromium, webkit } from 'playwright'
const [url, actions = '', size = '393x852', name = 'inspect', engine] = process.argv.slice(2)
const [width, height] = size.split('x').map(Number)
const b = await (engine === 'webkit' ? webkit : chromium).launch()
try {
  const p = await b.newPage({ viewport: { width, height }, locale: 'fr-FR', isMobile: width < 960 })
  p.setDefaultTimeout(2500)
  p.on('pageerror', (e) => console.log(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 120))
  })
  await silence(p)
  await p.goto(url)
  for (let s of actions.split('|').filter(Boolean))
    await (s.startsWith(':') ? p.locator(s.slice(1)) : p.getByText(s, { exact: true })).first().click()
  await p.waitForTimeout(420)
  await p.screenshot({ path: '/tmp/' + name + '.png' })
  console.log((await p.locator('body').innerText()).slice(0, 500))
} finally {
  await b.close()
}
