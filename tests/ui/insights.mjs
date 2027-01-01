import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { decemberState } from '../fixtures/december.mjs'
import { startApp } from './helpers.mjs'

/** @type {Awaited<ReturnType<typeof startApp>>} */
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

const TODAY = new Date('2026-12-31T12:00:00+01:00')
/** @param {any} page @param {string} name */
const button = (page, name) => page.getByRole('button', { name, exact: true })
const open = async (state = decemberState()) => {
  const opened = await app.open({ state, today: TODAY })
  await button(opened.page, 'Auswertung').click()
  await opened.page.getByLabel('Bereich').waitFor()
  return opened
}
/** @param {any} page @param {string} label */
const tile = (page, label) => page.locator('.tile', { hasText: label }).locator('strong').textContent()

describe('Auswertung', () => {
  it('beginnt mit dem ersten Bereich und 30 Tagen, der Filter gilt für beide Reiter', async () => {
    const { page, errors, close } = await open()
    assert.equal(await page.getByLabel('Bereich').inputValue(), 'k')
    assert.equal(await page.getByLabel('Zeitraum').inputValue(), '30')
    await page.getByLabel('Zeitraum').selectOption('month:2026-12')
    assert.equal(await tile(page, 'Zwangshandlungen'), '63')
    assert.equal(await tile(page, 'Tage mit Eintrag'), '20')
    await page.getByText('Tage ohne Eintrag bleiben leer und zählen nicht mit.').waitFor()
    await button(page, 'Lichtblicke').click()
    await page.getByText('An 8 Tagen konntest du gut standhalten.').waitFor()
    await page.getByLabel('Bereich').selectOption('o')
    await page.getByText('Du hast an 2 Tagen hingeschaut.').waitFor()
    await button(page, 'Zahlen').click()
    assert.equal(await page.getByLabel('Bereich').inputValue(), 'o')
    assert.equal(await page.getByLabel('Zeitraum').inputValue(), 'month:2026-12')
    await page.getByLabel('Bereich').selectOption('alle')
    assert.equal(await tile(page, 'Zwangshandlungen'), '65')
    await page.locator('.per-compulsion', { hasText: 'Ordnen' }).waitFor()
    assert.deepEqual(errors, [])
    await close()
  })

  it('tauscht „von“ und „bis“, wenn sie verkehrt sind', async () => {
    const { page, close } = await open()
    await page.getByLabel('Zeitraum').selectOption('eigen')
    await page.getByLabel('Von').fill('2026-12-08')
    await page.getByLabel('Von').blur()
    await page.getByLabel('Bis').fill('2026-12-01')
    await page.getByLabel('Bis').blur()
    await page.waitForFunction(() => /** @type {any} */ (document.querySelector('input[name="from"]'))?.value === '2026-12-01')
    assert.equal(await page.getByLabel('Bis').inputValue(), '2026-12-08')
    assert.equal(await tile(page, 'Tage mit Eintrag'), '6')
    await close()
  })

  it('zeigt beim Tipp auf einen Balken Datum und Zahl und klappt die Tabelle auf', async () => {
    const { page, errors, close } = await open()
    await page.getByLabel('Zeitraum').selectOption('month:2026-12')
    const chart = page.locator('.chart').first()
    await chart.locator('.hit[data-date="2026-12-15"]').click()
    await chart.getByText('Di, 15. Dezember: 2').waitFor()
    await chart.getByText('Als Tabelle zeigen').click()
    assert.equal(await chart.locator('tbody tr').count(), 20)
    assert.deepEqual(errors, [])
    await close()
  })

  it('sagt freundlich, wenn es noch nichts gibt', async () => {
    const state = decemberState()
    state.entries = []
    const { page, close } = await open(state)
    await page.getByText('Hier erscheint etwas, sobald du etwas notiert hast.').waitFor()
    await button(page, 'Lichtblicke').click()
    await page.getByText('Hier erscheint etwas, sobald du etwas notiert hast.').waitFor()
    await close()
  })
})
