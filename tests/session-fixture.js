import assert from 'node:assert/strict'
import { tsImport } from 'tsx/esm/api'
const { empty, serialize } = await tsImport('../src/data.ts', import.meta.url)
export const base = 'http://127.0.0.1:8793/',
  owner = { email: 'test-elan@example.net', password: 'Test-local-8793-only', name: 'Alex' }
export async function checkQA(page, url = base) {
  assert.equal(url, base)
  const response = await page.request.get(base + 'api/session')
  assert.equal(response.status(), 200)
  assert(
    (await page.context().cookies()).some((c) => c.name === 'elan_qa_session'),
    'Environnement QA requis',
  )
  return response.json()
}
export async function fixture(page, url) {
  const s = await checkQA(page, url)
  const res = await page.request.post(base + 'api/' + (s.first ? 'register' : 'login'), {
    headers: { 'X-CSRF-TOKEN': s.csrf, Accept: 'application/json' },
    data: owner,
  })
  assert.equal(res.status(), 200, (await res.text()).slice(0, 120))
  const { csrf, user } = await res.json()
  const headers = { 'X-CSRF-TOKEN': csrf, 'X-Elan-Account': user.id, Accept: 'application/json' }
  const { revision } = await (await page.request.get(base + 'api/journal', { headers })).json()
  const saved = await page.request.put(base + 'api/journal', {
    headers,
    data: { revision, document: serialize(empty()) },
  })
  assert.equal(saved.status(), 200, (await saved.text()).slice(0, 150))
  await page.addInitScript((person) => {
    if (location.origin === 'http://127.0.0.1:8793')
      localStorage.setItem('elan4.device', JSON.stringify(person))
  }, user)
  await page.goto(base)
}
export async function readJournal(p) {
  await p.waitForSelector('.cover,nav,dialog,.boxclock')
  return p.evaluate(async () => {
    const id = JSON.parse(localStorage.getItem('elan4.device')).id
    const pending = JSON.parse(localStorage.getItem('elan4.' + id + '.pending'))
    const state =
      pending ||
      (await new Promise((resolve, reject) => {
        const db = indexedDB.open('elan-journals', 1)
        db.onsuccess = () => {
          const req = db.result.transaction('accounts').objectStore('accounts').get(id)
          req.onsuccess = () => resolve(req.result)
          req.onerror = () => reject(req.error)
          db.result.close()
        }
      }))
    return JSON.parse(state.document).elan
  })
}
