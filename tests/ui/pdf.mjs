import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, describe, it } from 'node:test'
import { decemberState } from '../fixtures/december.mjs'
import { startApp } from './helpers.mjs'

/** @type {Awaited<ReturnType<typeof startApp>>} */
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

describe('PDF', () => {
  it('lässt Notizen zuerst aus, warnt und teilt eine PDF-Datei', async () => {
    const { page, errors, close } = await app.open({ state: decemberState(), today: new Date('2026-12-31T12:00:00+01:00') })
    await page.getByRole('button', { name: 'Auswertung', exact: true }).click()
    await page.getByRole('button', { name: 'Als PDF teilen' }).click()
    assert.equal(await page.getByLabel('Notizen').isChecked(), false)
    assert.equal(await page.getByLabel('Lichtblicke').isChecked(), true)
    await page.getByText('Das PDF ist nicht geschützt. Wer die Datei hat, kann sie lesen.').waitFor()
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'PDF teilen' }).click()
    const file = await download
    assert.equal(file.suggestedFilename(), 'tagebuch-2026-12-02-bis-2026-12-31.pdf')
    assert.equal((await readFile(await file.path())).subarray(0, 5).toString(), '%PDF-')
    await page.getByText('PDF weitergegeben.').waitFor()
    assert.deepEqual(errors, [])
    await close()
  })
})
