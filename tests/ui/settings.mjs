import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { decemberState } from '../fixtures/december.mjs'
import { startApp, storedState } from './helpers.mjs'

/** @type {Awaited<ReturnType<typeof startApp>>} */
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

const TODAY = new Date('2026-12-30T12:00:00+01:00')
/** @param {any} page @param {string} name */
const button = (page, name) => page.getByRole('button', { name, exact: true })
/** @param {any} page @param {string} hash */
const visit = async (page, hash) => {
  await page.goto(app.url + hash)
  await page.locator('#app .screen').waitFor()
}
const locked = () => {
  const state = decemberState()
  state.settings.lock = true
  return state
}
/** @param {any} page @param {string} call */
const test = (page, call) => page.evaluate((/** @type {string} */ c) => {
  const t = /** @type {any} */ (window).tagebuchTest
  if (c === 'pause') t.pause()
  else if (c === 'resume') t.resume()
  else t.unlock = c
}, call)

describe('App-Sperre', () => {
  it('hält den Inhalt aus dem Dokument, bis entsperrt ist', async () => {
    const { page, errors, close } = await app.open({ state: locked(), today: TODAY, preset: { unlock: 'failed' } })
    await button(page, 'Entsperren').waitFor()
    assert.equal(await page.getByText('Kontrollieren').count(), 0)
    await button(page, 'Entsperren').click()
    await button(page, 'Entsperren').waitFor()
    await test(page, 'ok')
    await button(page, 'Entsperren').click()
    await page.locator('.bubble-name', { hasText: 'Kontrollieren' }).waitFor()
    assert.deepEqual(errors, [])
    await close()
  })

  it('sperrt nach 60 Sekunden und zeigt danach wieder den offenen Eintrag', async () => {
    const { page, close } = await app.open({ state: locked(), today: TODAY })
    await page.locator('.bubble-open', { hasText: 'Kontrollieren' }).click()
    await button(page, 'Für heute eintragen').click()
    await page.getByText('Wie oft?').waitFor()
    await test(page, 'pause')
    await page.clock.fastForward('00:30')
    await test(page, 'resume')
    assert.equal(await button(page, 'Entsperren').count(), 0)
    await test(page, 'failed')
    await test(page, 'pause')
    await page.clock.fastForward('01:01')
    await test(page, 'resume')
    await button(page, 'Entsperren').waitFor()
    assert.equal(await page.getByText('Wie oft?').count(), 0)
    await test(page, 'ok')
    await button(page, 'Entsperren').click()
    await page.getByText('Wie oft?').waitFor()
    await close()
  })

  it('sperrt niemanden aus, wenn das Handy keine Bildschirmsperre mehr hat', async () => {
    const { page, close } = await app.open({ state: locked(), today: TODAY, preset: { unlock: 'no-device-lock' } })
    await page.getByText('Dein Handy hat keine Bildschirmsperre mehr. Die App-Sperre ist deshalb aus.').waitFor()
    await page.locator('.bubble-name', { hasText: 'Kontrollieren' }).waitFor()
    assert.equal((await storedState(page)).settings.lock, false)
    await close()
  })

  it('lässt sich nur mit erfolgreichem Entsperren einschalten', async () => {
    const { page, close } = await app.open({ state: decemberState(), today: TODAY, preset: { unlock: 'failed' } })
    await visit(page, '#/einstellungen/sperre')
    await page.getByRole('switch', { name: 'App-Sperre' }).click()
    assert.equal((await storedState(page)).settings.lock, false)
    await test(page, 'ok')
    await page.getByRole('switch', { name: 'App-Sperre' }).click()
    await page.getByRole('switch', { name: 'App-Sperre', checked: true }).waitFor()
    assert.equal((await storedState(page)).settings.lock, true)
    const log = await page.evaluate(() => /** @type {any} */ (window).tagebuchTest.log)
    assert.ok(log.some((/** @type {any[]} */ l) => l[0] === 'previewHidden' && l[1] === true))
    await close()
  })
})

describe('Erinnerung, Hilfe, Über die App', () => {
  it('ist aus, schlägt 19 Uhr vor und bleibt aus, wenn Android ablehnt', async () => {
    const { page, close } = await app.open({ state: decemberState(), today: TODAY, preset: { reminder: 'denied' } })
    await visit(page, '#/einstellungen/erinnerung')
    assert.equal(await page.getByRole('switch', { name: 'Erinnerung' }).getAttribute('aria-checked'), 'false')
    assert.equal(await page.getByLabel('Uhrzeit').inputValue(), '19:00')
    await page.getByRole('switch', { name: 'Erinnerung' }).click()
    await page.getByText('Android erlaubt der App gerade keine Benachrichtigungen.').waitFor()
    assert.equal((await storedState(page)).settings.reminderTime, null)
    await page.evaluate(() => { /** @type {any} */ (window).tagebuchTest.reminder = 'ok' })
    await page.getByRole('switch', { name: 'Erinnerung' }).click()
    await page.getByRole('switch', { name: 'Erinnerung', checked: true }).waitFor()
    assert.equal((await storedState(page)).settings.reminderTime, '19:00')
    await page.getByLabel('Uhrzeit').fill('08:15')
    await page.getByLabel('Uhrzeit').blur()
    assert.equal((await storedState(page)).settings.reminderTime, '08:15')
    await close()
  })

  it('nennt die Nummern zum Antippen und die Lizenzen', async () => {
    const { page, errors, close } = await app.open({ state: decemberState(), today: TODAY })
    await visit(page, '#/einstellungen/hilfe')
    const links = await page.locator('a[href^="tel:"]').evaluateAll((/** @type {any[]} */ list) => list.map((a) => a.getAttribute('href')))
    assert.deepEqual(links, ['tel:112', 'tel:116117', 'tel:08001110111', 'tel:08001110222'])
    await page.getByText('ersetzt keine Behandlung').waitFor()
    await visit(page, '#/einstellungen/ueber')
    await page.getByText('Deine Einträge bleiben auf diesem Handy.').waitFor()
    await page.getByText('Version 0.1.0').waitFor()
    await page.getByText('Lizenz: Hanken Grotesk').click()
    await page.getByText('SIL OPEN FONT LICENSE').first().waitFor()
    assert.deepEqual(errors, [])
    await close()
  })
})
