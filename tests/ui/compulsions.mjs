import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { decemberState } from '../fixtures/december.mjs'
import { startApp, storedState } from './helpers.mjs'

/** @type {Awaited<ReturnType<typeof startApp>>} */
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

/** @param {any} page @param {string} name */
async function create(page, name) {
  await page.getByRole('button', { name: '+ Neuer Bereich' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Speichern' }).click()
  await page.locator('.bubble-name', { hasText: name }).waitFor()
}

/** @param {any} page */
const bubbleNames = (page) => page.locator('.bubble-name').allTextContents()

describe('Bereiche', () => {
  it('zeigt in der leeren App eine Einladung', async () => {
    const { page, errors, close } = await app.open()
    await page.getByText('Lege deinen ersten Bereich an').waitFor()
    assert.equal(await page.getByRole('button', { name: '+ Neuer Bereich' }).count(), 1)
    assert.equal(await page.getByRole('button', { name: 'Heute eintragen' }).count(), 0)
    assert.deepEqual(errors, [])
    await close()
  })

  it('legt an, verschiebt und behält die Reihenfolge', async () => {
    const { page, errors, close } = await app.open()
    for (const name of ['Eins', 'Zwei', 'Drei']) await create(page, name)
    await page.getByRole('button', { name: 'Mehr zu Drei' }).click()
    await page.getByRole('button', { name: 'Nach oben' }).click()
    await page.waitForFunction(() => document.querySelectorAll('.bubble-name')[1]?.textContent === 'Drei')
    await storedState(page)
    await page.reload()
    await page.locator('.bubble-name').first().waitFor()
    assert.deepEqual(await bubbleNames(page), ['Eins', 'Drei', 'Zwei'])
    assert.deepEqual((await storedState(page)).compulsions.map((/** @type {any} */ c) => c.color), ['mint', 'peach', 'lilac'])
    assert.deepEqual(errors, [])
    await close()
  })

  it('verlangt einen Namen', async () => {
    const { page, close } = await app.open()
    await page.getByRole('button', { name: '+ Neuer Bereich' }).click()
    await page.getByRole('button', { name: 'Speichern' }).click()
    await page.getByText('Bitte einen Namen eingeben.').waitFor()
    assert.equal((await storedState(page))?.compulsions.length ?? 0, 0)
    await close()
  })

  it('fragt vor dem Löschen, bietet Archivieren an und holt alles zurück', async () => {
    const { page, errors, close } = await app.open({ state: decemberState() })
    await page.getByRole('button', { name: 'Mehr zu Ordnen' }).click()
    await page.getByRole('button', { name: 'Löschen' }).click()
    await page.getByRole('dialog').getByText('2 Einträge').waitFor()
    const buttons = await page.getByRole('dialog').getByRole('button').allTextContents()
    assert.deepEqual(buttons, ['Archivieren', 'Löschen', 'Abbrechen'])
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click()
    await page.waitForFunction(() => document.querySelectorAll('.bubble-name').length === 1)
    await page.getByRole('button', { name: 'Rückgängig' }).click()
    await page.waitForFunction(() => document.querySelectorAll('.bubble-name').length === 2)
    assert.equal((await storedState(page)).entries.length, 22)
    assert.deepEqual(errors, [])
    await close()
  })

  it('nimmt nach einer weiteren Änderung nicht mehr das Falsche zurück', async () => {
    const { page, close } = await app.open({ state: decemberState() })
    await page.getByRole('button', { name: 'Mehr zu Ordnen' }).click()
    await page.getByRole('button', { name: 'Löschen' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click()
    await page.getByRole('button', { name: 'Rückgängig' }).waitFor()
    await page.getByRole('button', { name: /^Kontrollieren/ }).click()
    await page.getByRole('button', { name: 'Bearbeiten' }).click()
    await page.getByLabel('Name').fill('Prüfen')
    await page.getByRole('button', { name: 'Speichern' }).click()
    await page.getByRole('heading', { name: 'Prüfen' }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Rückgängig' }).isVisible(), false)
    assert.equal((await storedState(page)).compulsions.length, 1)
    await close()
  })

  it('zeigt Namen immer als Text', async () => {
    const { page, errors, close } = await app.open()
    await create(page, '<img src=x onerror=alert(1)>')
    assert.equal(await page.locator('#app img').count(), 0)
    assert.deepEqual(await bubbleNames(page), ['<img src=x onerror=alert(1)>'])
    assert.deepEqual(errors, [])
    await close()
  })

  it('legt beim Doppeltipp nur einen Bereich an', async () => {
    const { page, close } = await app.open()
    await page.getByRole('button', { name: '+ Neuer Bereich' }).click()
    await page.getByLabel('Name').fill('Einmal')
    await page.getByRole('button', { name: 'Speichern' }).dblclick()
    await page.locator('.bubble-name', { hasText: 'Einmal' }).waitFor()
    assert.equal((await storedState(page)).compulsions.length, 1)
    await close()
  })

  it('geht mit der Zurück-Taste Schritt für Schritt hinaus', async () => {
    const { page, close } = await app.open({ state: decemberState() })
    const back = () => page.evaluate(() => /** @type {any} */ (window).tagebuchTest.back())
    const left = () => page.evaluate(() => /** @type {any} */ (window).tagebuchTest.log.filter((/** @type {string[]} */ l) => l[0] === 'leaveApp').length)
    await page.getByRole('button', { name: /^Kontrollieren/ }).click()
    await page.getByRole('button', { name: '+ Neu' }).click()
    await page.getByRole('dialog').waitFor()
    await back()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await page.getByRole('heading', { name: 'Kontrollieren' }).waitFor()
    await back()
    await page.getByRole('button', { name: /^Kontrollieren/ }).waitFor()
    assert.equal(await left(), 0)
    await back()
    assert.equal(await left(), 1)
    await close()
  })

  it('fragt, bevor Eingaben verloren gehen', async () => {
    const { page, close } = await app.open()
    await page.getByRole('button', { name: '+ Neuer Bereich' }).click()
    await page.getByLabel('Name').fill('Halb fertig')
    await page.getByRole('button', { name: 'Zurück' }).click()
    await page.getByText('Änderungen verwerfen?').waitFor()
    await page.getByRole('button', { name: 'Weiter bearbeiten' }).click()
    assert.equal(await page.getByLabel('Name').inputValue(), 'Halb fertig')
    await page.getByRole('button', { name: 'Zurück' }).click()
    await page.getByRole('button', { name: 'Verwerfen' }).click()
    await page.getByText('Lege deinen ersten Bereich an').waitFor()
    await close()
  })

  it('überschreibt unlesbare Daten nicht', async () => {
    const { page, close } = await app.open()
    await page.evaluate(() => localStorage.setItem('tagebuch.tagebuch-a.json', 'kaputt'))
    await page.reload()
    await page.getByText('Es wurde nichts überschrieben.').waitFor()
    await page.getByRole('button', { name: 'Neu beginnen' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Neu beginnen' }).click()
    await page.getByRole('button', { name: '+ Neuer Bereich' }).waitFor()
    assert.equal(await page.evaluate(() => localStorage.getItem('tagebuch.tagebuch-defekt-a.json')), 'kaputt')
    await close()
  })

  it('meldet, wenn das Speichern scheitert', async () => {
    const { page, close } = await app.open({ state: decemberState() })
    await page.evaluate(() => {
      const original = Storage.prototype.setItem
      Object.assign(window, { heile: () => { Storage.prototype.setItem = original } })
      Storage.prototype.setItem = () => { throw new Error('voll') }
    })
    await page.getByRole('button', { name: 'Mehr zu Ordnen' }).click()
    await page.getByRole('button', { name: 'Archivieren' }).click()
    await page.getByText('Nicht gespeichert. Ist der Speicher voll?').waitFor()
    await page.evaluate(() => /** @type {any} */ (window).heile())
    await page.getByRole('button', { name: 'Erneut versuchen' }).click()
    await page.getByText('Nicht gespeichert.').waitFor({ state: 'hidden' })
    assert.equal((await storedState(page)).compulsions.find((/** @type {any} */ c) => c.id === 'o').archived, true)
    await close()
  })
})
