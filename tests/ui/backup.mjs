import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, describe, it } from 'node:test'
import { createState } from '../../src/core/model.js'
import { decemberState } from '../fixtures/december.mjs'
import { startApp, storedState } from './helpers.mjs'

/** @type {Awaited<ReturnType<typeof startApp>>} */
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

const TODAY = new Date('2027-01-10T12:00:00+01:00')
const PASSWORD = 'geheim-123'
/** @param {any} page @param {string} name */
const button = (page, name) => page.getByRole('button', { name, exact: true })
/** @param {any} page @param {string} hash */
const visit = async (page, hash) => {
  await page.goto(app.url + hash)
  await page.locator('#app .screen').waitFor()
}
/** @type {string} */
let backup = ''

describe('Sicherung', () => {
  it('verlangt zweimal dasselbe Passwort und teilt die Datei', async () => {
    const { page, errors, close } = await app.open({ state: decemberState(), today: TODAY })
    await visit(page, '#/einstellungen/sicherung')
    await page.getByLabel('Passwort', { exact: true }).fill('kurz')
    await page.getByLabel('Passwort wiederholen').fill('kurz')
    await button(page, 'Sicherung teilen').click()
    await page.getByText('mindestens 8 Zeichen').first().waitFor()
    await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
    await page.getByLabel('Passwort wiederholen').fill('geheim-124')
    await button(page, 'Sicherung teilen').click()
    await page.getByText('Die Passwörter sind nicht gleich.').waitFor()
    await page.getByLabel('Passwort wiederholen').fill(PASSWORD)
    const download = page.waitForEvent('download')
    await button(page, 'Sicherung teilen').click()
    const file = await download
    assert.equal(file.suggestedFilename(), 'tagebuch-sicherung-2027-01-10.json')
    backup = await readFile(await file.path(), 'utf8')
    await page.getByText('Sicherung weitergegeben.').waitFor()
    assert.equal((await storedState(page)).settings.lastBackupAt, '2027-01-10')
    assert.deepEqual(errors, [])
    await close()
  })

  it('merkt sich nichts, wenn das Teilen abgebrochen wird', async () => {
    const { page, close } = await app.open({ state: decemberState(), today: TODAY, preset: { share: 'cancelled' } })
    await visit(page, '#/einstellungen/sicherung')
    await page.getByLabel('Passwort', { exact: true }).fill(PASSWORD)
    await page.getByLabel('Passwort wiederholen').fill(PASSWORD)
    await button(page, 'Sicherung teilen').click()
    await page.waitForFunction(() => /** @type {any} */ (window).tagebuchTest.log.some((/** @type {string[]} */ l) => l[0] === 'share'))
    assert.equal((await storedState(page)).settings.lastBackupAt, null)
    await close()
  })

  it('spielt nach Rückfrage ein und lässt sich zurücknehmen', async () => {
    const { page, errors, close } = await app.open({ today: TODAY })
    await visit(page, '#/einstellungen/sicherung')
    await page.getByLabel('Sicherungsdatei').setInputFiles({ name: 's.json', mimeType: 'application/octet-stream', buffer: Buffer.from(backup) })
    await page.getByLabel('Passwort der Sicherung').fill('falsch-123')
    await button(page, 'Sicherung öffnen').click()
    await page.getByText('Das Passwort stimmt nicht').waitFor()
    await page.getByLabel('Passwort der Sicherung').fill(PASSWORD)
    await button(page, 'Sicherung öffnen').click()
    await page.getByRole('dialog').getByText('2 Bereiche, 22 Einträge').waitFor()
    await button(page, 'Ersetzen').click()
    await page.locator('.bubble-name', { hasText: 'Kontrollieren' }).waitFor()
    assert.equal((await storedState(page)).entries.length, 22)
    await button(page, 'Rückgängig').click()
    await page.getByText('Lege deinen ersten Bereich an').waitFor()
    assert.deepEqual(errors, [])
    await close()
  })

  it('behält die gewählte Datei, wenn das Handy die App kurz in den Hintergrund legt', async () => {
    const { page, close } = await app.open({ today: TODAY })
    await visit(page, '#/einstellungen/sicherung')
    await page.getByLabel('Sicherungsdatei').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(backup) })
    // Die Dateiauswahl von Android löst „pause“ und „resume“ aus.
    await page.evaluate(() => {
      const test = /** @type {any} */ (window).tagebuchTest
      test.pause()
      test.resume()
    })
    assert.equal(await page.getByLabel('Sicherungsdatei').evaluate((/** @type {any} */ input) => input.files.length), 1)
    await close()
  })

  it('spielt auch ein, wenn die Daten unlesbar sind', async () => {
    const { page, close } = await app.open({ today: TODAY })
    await page.evaluate(() => localStorage.setItem('tagebuch.tagebuch-a.json', 'kaputt'))
    await page.reload()
    await button(page, 'Sicherung einspielen').click()
    await page.getByLabel('Sicherungsdatei').setInputFiles({ name: 's.json', mimeType: 'application/json', buffer: Buffer.from(backup) })
    await page.getByLabel('Passwort der Sicherung').fill(PASSWORD)
    await button(page, 'Sicherung öffnen').click()
    await button(page, 'Ersetzen').click()
    await page.locator('.bubble-name', { hasText: 'Kontrollieren' }).waitFor()
    await close()
  })

  it('erinnert freundlich auf der Startseite und lässt sich wegklicken', async () => {
    const { page, close } = await app.open({ state: decemberState(), today: TODAY })
    await page.getByText('Magst du deine Einträge sichern?').waitFor()
    await button(page, 'Später').click()
    await page.getByText('Magst du deine Einträge sichern?').waitFor({ state: 'detached' })
    assert.equal((await storedState(page)).settings.backupHintAt, '2027-01-10')
    await close()
  })

  it('löscht alles erst nach Eingabe von LÖSCHEN', async () => {
    const { page, errors, close } = await app.open({ state: decemberState(), today: TODAY })
    await visit(page, '#/einstellungen/loeschen')
    assert.equal(await button(page, 'Alles endgültig löschen').isDisabled(), true)
    await page.getByLabel('Zum Bestätigen LÖSCHEN eintippen').fill('löschen')
    assert.equal(await button(page, 'Alles endgültig löschen').isDisabled(), true)
    await page.getByLabel('Zum Bestätigen LÖSCHEN eintippen').fill('LÖSCHEN')
    await button(page, 'Alles endgültig löschen').click()
    await page.getByText('Lege deinen ersten Bereich an').waitFor()
    assert.deepEqual(await storedState(page), createState())
    const log = await page.evaluate(() => /** @type {any} */ (window).tagebuchTest.log)
    assert.ok(log.some((/** @type {any[]} */ l) => l[0] === 'reminder' && l[1] === null))
    assert.ok(log.filter((/** @type {any[]} */ l) => l[0] === 'cleanExports').length >= 2)
    assert.deepEqual(errors, [])
    await close()
  })
})
