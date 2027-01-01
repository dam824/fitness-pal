import { tsImport } from 'tsx/esm/api'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { silence } from './silence.js'
import { checkQA, base, owner } from './session-fixture.js'
const browser = await chromium.launch()
const errors = []
async function open() {
  const p = await browser.newPage({
    viewport: { width: 393, height: 852 },
    locale: 'fr-FR',
    isMobile: true,
  })
  p.setDefaultTimeout(7500)
  p.on('pageerror', (e) => errors.push(e.message))
  await silence(p)
  const s = await checkQA(p)
  await p.goto(base)
  await p.locator('.gate form').waitFor()
  return [p, s]
}
const button = (p, name) => p.getByRole('button', { name, exact: true }).last()
const settings = (p) => button(p, 'Profil et réglages').click()
async function login(p, account, signup, personal = false, code = '') {
  if (code) await button(p, 'J’ai une invitation').click()
  if (signup) await p.getByLabel('Prénom').fill(account.name)
  await p.locator('input[type=email]').fill(account.email)
  await p.locator('input[type=password]').fill(account.password)
  if (personal) await p.locator('[type=checkbox]').check()
  if (code) await p.getByLabel('Code d’invitation').fill(code)
  await p.locator('.primary').click()
  await p.locator('.daily .cover, input[inputmode=numeric], .error').first().waitFor()
  assert.equal(await p.locator('.error').count(), 0, (await p.locator('body').innerText()).slice(-180))
  if (account.import) {
    const { empty } = await tsImport('../src/data.ts', import.meta.url)
    const { objective, sex, activity, ...legacy } = empty()
    const upload = (payload) =>
      p.locator('input[type=file]').setInputFiles({
        name: 'elan.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(payload)),
      })
    await upload({ version: 3, elan: {} })
    await p.getByRole('alert').waitFor()
    await upload({ version: 3, elan: { ...legacy, name: 'Solène' } })
    await button(p, 'Importer mon journal').click()
  } else if (await p.locator('input[inputmode=numeric]').count()) {
    await p.getByLabel('Âge').fill('32')
    await p.getByLabel('Taille (cm)').fill('168')
    await p.getByLabel('Poids actuel (kg)').fill('68')
    await p.getByLabel('Objectif principal').selectOption('strength')
    await p.getByLabel('Sexe pour le calcul énergétique').selectOption('female')
    await p.screenshot({ path: 'qa/inscription.png', fullPage: true })
    const advance = () => p.locator('.gate form .primary').click()
    await advance()
    const groups = p.locator('.assessment fieldset')
    await groups.nth(3).waitFor()
    assert.equal(await groups.count(), 4)
    assert.equal(await p.getByLabel('Mon objectif').inputValue(), 'strength')
    for (const field of await groups.all()) {
      await field.locator('button[type=button], [type=radio]').first().click()
    }
    await p.screenshot({ path: 'qa/evaluation.png', fullPage: true })
    assert.match(await p.locator('.setup .preview').innerText(), /Allégé/i)
    await advance()
    await p.locator('.gate form input[type=date]').waitFor()
    await p.getByLabel('Durée du cycle').selectOption({ label: '4 semaines' })
    await p.getByRole('switch').click()
    await p.getByLabel('Durée des menus').selectOption({ label: '2 semaines' })
    await p.screenshot({ path: 'qa/calendrier.png', fullPage: true })
    await advance()
  }
  await p.locator('.daily .cover').waitFor()
  const cookie = (await p.context().cookies()).find((c) => c.name === 'elan_qa_session')
  assert(cookie.httpOnly)
  assert.equal(cookie.expires > 0, personal)
}
try {
  const [a, s] = await open()
  await a.screenshot({ path: 'qa/portail.png' })
  await login(a, owner, s.first, true)
  await settings(a)
  await button(a, 'Inviter une personne').click()
  const code = await a.locator('dialog code').innerText()
  await button(a, 'Fermer').click()
  const [b] = await open()
  const member = { ...owner, name: 'Lou', email: 'lou' + Date.now() + '@example.net' }
  await login(b, member, true, false, code)
  await button(b, 'Nutrition').click()
  await b.locator('.personal').click()
  await b.waitForTimeout(300)
  await b.screenshot({ path: 'qa/assiette.png' })
  await button(b, 'Ajuster plusieurs jours').click()
  const confirm = b.locator('dialog .confirm')
  await confirm.waitFor()
  await b.screenshot({ path: 'qa/semaine-repas.png' })
  const sync = b.waitForResponse((r) => r.url().endsWith('/journal') && r.request().method() === 'PUT')
  await confirm.click()
  await b.locator('.columns').first().waitFor()
  assert.equal((await sync).status(), 200)
  await settings(b)
  assert.equal(await b.getByLabel('Prénom').inputValue(), member.name)
  assert.equal(await button(b, 'Inviter une personne').count(), 0)
  assert.equal(await b.evaluate(() => localStorage.getItem('elan4.device')), null)
  await button(b, 'Se déconnecter').click()
  await b.locator('.gate form').waitFor()
  await b.setViewportSize({ width: 1330, height: 875 })
  await b.screenshot({ path: 'qa/connexion.png' })
  await login(b, member, false)
  console.log('Inscription, invitation, second compte, déconnexion et reconnexion OK')
  const [c] = await open()
  await login(c, owner, false)
  await a.waitForFunction(() => navigator.serviceWorker.controller)
  await a.context().setOffline(true)
  await a.reload()
  await a.locator('.cover').waitFor()
  async function edit(p, name) {
    await settings(p)
    await p.getByLabel('Prénom').fill(name)
    await button(p, 'Enregistrer le profil').click()
    await p.locator('dialog').waitFor({ state: 'hidden' })
  }
  await edit(a, 'Local')
  const saved = c.waitForResponse((r) => r.url().endsWith('/journal') && r.request().method() === 'PUT')
  await edit(c, 'Serveur')
  assert.equal((await saved).status(), 200)
  await a.context().setOffline(false)
  await button(a, 'Garder la version du serveur').click()
  await settings(a)
  assert.equal(await a.getByLabel('Prénom').inputValue(), 'Serveur')
  await button(a, 'Inviter une personne').click()
  const invitation = await a.locator('dialog code').innerText()
  const [d] = await open()
  await login(
    d,
    { ...owner, email: 'v3' + Date.now() + '@example.net', import: true },
    true,
    false,
    invitation,
  )
  await settings(d)
  assert.equal(await d.getByLabel('Prénom').inputValue(), 'Solène')
  console.log('Import V3 à l’inscription OK')
  await button(a, 'Se déconnecter').click()
  await a.locator('.gate form').waitFor()
  assert.equal(await a.evaluate(() => localStorage.getItem('elan4.device')), null)
  await settings(b)
  assert.equal(await b.getByLabel('Prénom').inputValue(), 'Lou')
  assert.deepEqual(errors, [])
  console.log('Isolement, modification hors ligne, conflit, résolution et purge OK')
} finally {
  await browser.close()
}
