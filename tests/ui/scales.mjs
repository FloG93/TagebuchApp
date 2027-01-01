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
/** @param {any} page @param {string} scale @param {number} n */
const rating = (page, scale, n) => page.getByRole('group', { name: scale }).getByRole('button', { name: String(n), exact: true })
/** @param {any} page @param {string} hash */
const visit = async (page, hash) => {
  await page.goto(app.url + hash)
  await page.locator('#app .screen').waitFor()
}
const open = () => app.open({ state: decemberState(), today: TODAY })
const ENTRY = '#/tag/2026-12-15/k'

describe('Skalen und Hilfen', () => {
  it('legt aus dem Eintrag eine eigene Skala an und behält die Werte', async () => {
    const { page, errors, close } = await open()
    await visit(page, ENTRY)
    await button(page, '+ Eigene Skala').click()
    await page.getByLabel('Was möchtest du einschätzen?').fill('Innere Ruhe')
    await button(page, 'Hinzufügen').click()
    await page.getByText('Bitte wähle, was eine 10 bedeutet.').waitFor()
    await page.getByRole('radio', { name: 'Das ist gut' }).click()
    await button(page, 'Hinzufügen').click()
    await page.getByRole('group', { name: 'Innere Ruhe' }).waitFor()
    assert.equal(await rating(page, 'Leidensdruck', 5).getAttribute('aria-pressed'), 'true')
    await rating(page, 'Innere Ruhe', 8).click()
    const saved = await storedState(page)
    assert.equal(saved.scales.at(-1).tenIs, 'good')
    assert.equal(saved.entries.find((/** @type {any} */ e) => e.date === '2026-12-15').ratings[saved.scales.at(-1).id], 8)
    assert.deepEqual(errors, [])
    await close()
  })

  it('übernimmt einen Vorschlag und bietet ihn danach nicht mehr an', async () => {
    const { page, close } = await open()
    await visit(page, ENTRY)
    await button(page, '+ Eigene Skala').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Anspannung', exact: true }).click()
    await page.getByRole('group', { name: 'Anspannung' }).waitFor()
    await button(page, '+ Eigene Skala').click()
    assert.equal(await page.getByRole('dialog').getByRole('button', { name: 'Anspannung', exact: true }).count(), 0)
    await close()
  })

  it('schaltet aus ohne Werte zu verlieren, löscht mit Rückfrage und holt zurück', async () => {
    const { page, errors, close } = await open()
    await visit(page, ENTRY)
    await button(page, '+ Eigene Skala').click()
    await page.getByRole('dialog').getByRole('button', { name: 'Anspannung', exact: true }).click()
    await rating(page, 'Anspannung', 3).click()
    await visit(page, '#/einstellungen/skalen')
    assert.equal(await button(page, 'Leidensdruck löschen').count(), 0)
    assert.equal(await button(page, 'Standhalten löschen').count(), 0)
    await page.getByRole('switch', { name: 'Anspannung' }).click()
    const values = async () => (await storedState(page)).entries.filter((/** @type {any} */ e) => Object.keys(e.ratings).length === 3).length
    assert.equal(await values(), 1)
    await visit(page, ENTRY)
    assert.equal(await page.getByRole('group', { name: 'Anspannung' }).count(), 0)
    await visit(page, '#/einstellungen/skalen')
    await button(page, 'Anspannung löschen').click()
    await page.getByRole('dialog').getByText('1 Eintrag').waitFor()
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click()
    assert.equal(await values(), 0)
    await button(page, 'Rückgängig').click()
    assert.equal(await values(), 1)
    assert.deepEqual(errors, [])
    await close()
  })

  it('wählt eine neue Hilfe aus dem Eintrag gleich aus', async () => {
    const { page, close } = await open()
    await visit(page, ENTRY)
    await button(page, '+ Neu').click()
    await page.getByLabel('Name der Hilfe').fill('Musik')
    await button(page, 'Hinzufügen').click()
    await page.locator('.chip[aria-pressed="true"]', { hasText: 'Musik' }).waitFor()
    await close()
  })

  it('zählt einen geöffneten Eintrag als einen Schritt und nimmt immer den neuesten zurück', async () => {
    const { page, errors, close } = await open()
    const before = decemberState().entries.find((e) => e.date === '2026-12-15')
    await page.locator('.bubble-open', { hasText: 'Kontrollieren' }).click()
    await button(page, 'Bearbeiten').click()
    await page.getByLabel('Name').fill('Prüfen')
    await button(page, 'Speichern').click()
    await page.getByRole('heading', { name: 'Prüfen' }).waitFor()
    await button(page, 'Kalender').click()
    await page.locator('.day[data-date="2026-12-15"]').click()
    await button(page, 'Öffnen').click()
    await page.locator('.bubble-open', { hasText: 'Prüfen' }).click()
    for (const n of [1, 2, 3]) await rating(page, 'Leidensdruck', n).click()
    await button(page, 'Mehr').click()
    await button(page, 'Atmen').click()
    await button(page, '+ Neu').click()
    await page.getByLabel('Name der Hilfe').fill('Musik')
    await button(page, 'Hinzufügen').click()
    await page.locator('.chip', { hasText: 'Musik' }).waitFor()
    await button(page, 'Fertig').click()
    await button(page, 'Zurück').click()
    await button(page, 'Zwänge').click()
    await button(page, 'Einstellungen').click()
    await button(page, 'Letzte Schritte').click()
    assert.equal(await page.locator('.step-list li').count(), 2)
    await button(page, 'Neuesten Schritt zurücknehmen').click()
    let saved = await storedState(page)
    assert.deepEqual(saved.entries.find((/** @type {any} */ e) => e.date === '2026-12-15' && e.compulsionId === 'k'), before)
    assert.equal(saved.helpers.length, 3)
    assert.equal(saved.compulsions[0].name, 'Prüfen')
    await button(page, 'Neuesten Schritt zurücknehmen').click()
    saved = await storedState(page)
    assert.equal(saved.compulsions[0].name, 'Kontrollieren')
    await page.getByText('gibt es noch nichts zurückzunehmen').waitFor()
    assert.deepEqual(errors, [])
    await close()
  })

  it('stellt Archiviertes wieder her', async () => {
    const state = decemberState()
    const ordnen = state.compulsions[1]
    if (ordnen) ordnen.archived = true
    const { page, close } = await app.open({ state, today: TODAY })
    await visit(page, '#/einstellungen/archiv')
    await button(page, 'Ordnen wiederherstellen').click()
    assert.equal((await storedState(page)).compulsions[1].archived, false)
    await close()
  })
})
