import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { decemberState } from '../fixtures/december.mjs'
import { startApp, storedState } from './helpers.mjs'

/** @type {Awaited<ReturnType<typeof startApp>>} */
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

const TODAY = new Date('2026-12-30T12:00:00+01:00')
/** Ein Bereich ohne Einträge. */
const fresh = () => {
  const state = decemberState()
  state.compulsions = state.compulsions.slice(0, 1)
  state.entries = []
  return state
}
/** @param {any} page @param {string} scale @param {number} n */
const rating = (page, scale, n) => page.getByRole('group', { name: scale }).getByRole('button', { name: String(n), exact: true })
/** @param {any} page @param {string} name */
const button = (page, name) => page.getByRole('button', { name, exact: true })
/** @param {any} page */
const openToday = async (page) => {
  await button(page, 'Heute eintragen').click()
  await page.locator('.bubble-open', { hasText: 'Kontrollieren' }).click()
  await page.getByText('Wie oft?').waitFor()
}
/** @param {any} page */
const toCalendar = async (page) => {
  await button(page, 'Fertig').click()
  await button(page, 'Zurück').click()
  await button(page, 'Kalender').click()
  await page.locator('.calendar').waitFor()
}
/** @param {any} page @param {string} iso */
const dayCell = (page, iso) => page.locator(`.day[data-date="${iso}"]`)

describe('Tageseintrag und Kalender', () => {
  it('zeigt den Eintrag von heute mit Punkt und Text', async () => {
    const { page, errors, close } = await app.open({ state: fresh(), today: TODAY })
    await openToday(page)
    assert.equal(await page.locator('.count-value').textContent(), '–')
    await button(page, 'Mehr').click()
    await button(page, 'Mehr').click()
    await rating(page, 'Leidensdruck', 5).click()
    await toCalendar(page)
    assert.equal(await dayCell(page, '2026-12-30').locator('.dot').count(), 1)
    await page.locator('.day-detail').getByText('Kontrollieren: 2-mal').waitFor()
    assert.match(await dayCell(page, '2026-12-30').getAttribute('aria-label') ?? '', /30\. Dezember.*Kontrollieren: 2-mal/)
    assert.deepEqual(errors, [])
    await close()
  })

  it('leert einen Wert beim zweiten Tipp und speichert keinen leeren Eintrag', async () => {
    const { page, close } = await app.open({ state: fresh(), today: TODAY })
    await openToday(page)
    await rating(page, 'Leidensdruck', 5).click()
    assert.equal(await rating(page, 'Leidensdruck', 5).getAttribute('aria-pressed'), 'true')
    await rating(page, 'Leidensdruck', 5).click()
    assert.equal(await rating(page, 'Leidensdruck', 5).getAttribute('aria-pressed'), 'false')
    await button(page, 'Mehr').click()
    await button(page, 'Weniger').click()
    assert.equal(await page.locator('.count-value').textContent(), '–')
    await toCalendar(page)
    assert.equal(await page.locator('.calendar .dot').count(), 0)
    assert.equal((await storedState(page)).entries.length, 0)
    await close()
  })

  it('setzt mit „Kein Zwang“ 0 und lässt den Rest stehen', async () => {
    const { page, close } = await app.open({ state: fresh(), today: TODAY })
    await openToday(page)
    await rating(page, 'Leidensdruck', 4).click()
    await button(page, 'Kein Zwang an diesem Tag').click()
    assert.equal(await page.locator('.count-value').textContent(), '0')
    assert.equal(await rating(page, 'Leidensdruck', 4).getAttribute('aria-pressed'), 'true')
    await toCalendar(page)
    assert.equal(await dayCell(page, '2026-12-30').locator('.dot.ring').count(), 1)
    await page.locator('.day-detail').getByText('Kontrollieren: kein Zwang').waitFor()
    await close()
  })

  it('nimmt eine getippte Zahl nur von 0 bis 999', async () => {
    const { page, close } = await app.open({ state: fresh(), today: TODAY })
    await openToday(page)
    await page.locator('.count-value').click()
    await page.getByLabel('Anzahl').fill('1000')
    await button(page, 'Übernehmen').click()
    await page.getByText('Bitte 0 bis 999').waitFor()
    await page.getByLabel('Anzahl').fill('12')
    await button(page, 'Übernehmen').click()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    assert.equal(await page.locator('.count-value').textContent(), '12')
    assert.equal((await storedState(page)).entries[0].count, 12)
    await close()
  })

  it('behält die Notiz, wenn die App beim Tippen beendet wird', async () => {
    const { page, close } = await app.open({ state: fresh(), today: TODAY })
    await openToday(page)
    await button(page, '+ Notiz').click()
    await page.getByLabel('Notiz').pressSequentially('Tür 🌱')
    await page.evaluate(() => /** @type {any} */ (window).tagebuchTest.pause())
    await storedState(page)
    await page.reload()
    await page.getByLabel('Notiz').waitFor()
    assert.equal(await page.getByLabel('Notiz').inputValue(), 'Tür 🌱')
    await close()
  })

  it('bleibt über Mitternacht beim alten Tag, „Heute“ führt zum neuen', async () => {
    const { page, close } = await app.open({ state: fresh(), today: new Date('2026-12-30T23:59:00+01:00') })
    await openToday(page)
    await page.clock.fastForward('02:00')
    await page.evaluate(() => /** @type {any} */ (window).tagebuchTest.resume())
    await rating(page, 'Leidensdruck', 6).click()
    assert.deepEqual((await storedState(page)).entries.map((/** @type {any} */ e) => e.date), ['2026-12-30'])
    await button(page, 'Fertig').click()
    await button(page, 'Zurück').click()
    await button(page, 'Heute eintragen').click()
    await page.getByRole('heading', { name: 'Do, 31. Dezember' }).waitFor()
    await close()
  })

  it('zeigt beim Zurückkehren am nächsten Tag den neuen Tag', async () => {
    const { page, close } = await app.open({ state: fresh(), today: new Date('2026-12-30T23:59:00+01:00') })
    await button(page, 'Kalender').click()
    await page.locator('.calendar').waitFor()
    await page.clock.fastForward('02:00')
    await page.evaluate(() => /** @type {any} */ (window).tagebuchTest.resume())
    assert.equal(await dayCell(page, '2026-12-31').isDisabled(), false)
    await close()
  })

  it('sperrt künftige Tage und lässt alte ändern', async () => {
    const { page, close } = await app.open({ state: fresh(), today: TODAY })
    await button(page, 'Kalender').click()
    assert.equal(await dayCell(page, '2026-12-31').isDisabled(), true)
    assert.equal(await button(page, 'Nächster Monat').isDisabled(), true)
    for (let i = 0; i < 24; i += 1) await button(page, 'Voriger Monat').click()
    await page.getByRole('heading', { name: 'Dezember 2024' }).waitFor()
    await dayCell(page, '2024-12-02').click()
    await button(page, 'Öffnen').click()
    await page.locator('.bubble-open', { hasText: 'Kontrollieren' }).click()
    await button(page, 'Mehr').click()
    assert.deepEqual((await storedState(page)).entries.map((/** @type {any} */ e) => e.date), ['2024-12-02'])
    await close()
  })

  it('löscht nur vorhandene Einträge und holt sie ganz zurück', async () => {
    const { page, errors, close } = await app.open({ state: fresh(), today: TODAY })
    await openToday(page)
    assert.equal(await button(page, 'Eintrag löschen').count(), 0)
    await button(page, 'Mehr').click()
    await button(page, 'Atmen').click()
    await button(page, '+ Notiz').click()
    await page.getByLabel('Notiz').pressSequentially('abc')
    const before = (await storedState(page)).entries
    await page.getByLabel('Notiz').pressSequentially('d')
    await button(page, 'Eintrag löschen').click()
    await page.getByRole('button', { name: 'Rückgängig' }).waitFor()
    assert.equal((await storedState(page)).entries.length, 0)
    await button(page, 'Rückgängig').click()
    const restored = (await storedState(page)).entries
    assert.deepEqual(restored, [{ ...before[0], note: 'abcd' }])
    assert.deepEqual(errors, [])
    await close()
  })
})
