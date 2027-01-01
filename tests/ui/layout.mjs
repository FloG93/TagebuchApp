/**
 * Jeder Bildschirm bei 320 bis 412 px, mit normaler und großer Schrift:
 * kein seitliches Scrollen, kein abgeschnittener Knopftext, Tippziele ab 44 px.
 * Mit `BILDER=<Ordner>` werden Bildschirmfotos abgelegt.
 */
import assert from 'node:assert/strict'
import { after, before, describe, it } from 'node:test'
import { decemberState } from '../fixtures/december.mjs'
import { startApp } from './helpers.mjs'

/** @type {Awaited<ReturnType<typeof startApp>>} */
let app
before(async () => { app = await startApp() })
after(async () => { await app.stop() })

const TODAY = new Date('2026-12-30T12:00:00+01:00')
const shots = process.env['BILDER']

function state() {
  const s = decemberState()
  s.compulsions.push(
    { id: 'w', name: 'Händewaschen nach jeder Türklinke immer', tagline: 'Auch unterwegs und bei Freunden zu Hause', description: '', color: 'peach', order: 2, archived: false },
    { id: 'alt', name: 'Früheres', tagline: '', description: '', color: 'sky', order: 3, archived: true })
  s.scales.push({ id: 'x', name: 'Einschränkung im Alltag', tenIs: 'burden', active: true, builtin: false, order: 2 })
  const entry = s.entries.find((e) => e.date === '2026-12-30')
  if (entry) Object.assign(entry, { note: 'Lange Notiz über den Tag.', ratings: { ...entry.ratings, x: 4 } })
  return s
}

/** @type {[string, string, string?][]} Name, Adresse, danach anzutippender Knopf */
const SCREENS = [
  ['start', '#/zwaenge'],
  ['menue', '#/zwaenge', 'Mehr zu Kontrollieren'],
  ['bereich', '#/zwaenge/k'],
  ['formular', '#/zwaenge/w/bearbeiten'],
  ['kalender', '#/kalender'],
  ['tag', '#/tag/2026-12-30'],
  ['eintrag', '#/tag/2026-12-30/k'],
  ['skala', '#/tag/2026-12-30/k', '+ Eigene Skala'],
  ['zahlen', '#/auswertung/zahlen'],
  ['lichtblicke', '#/auswertung/lichtblicke'],
  ...['', '/skalen', '/hilfen', '/sperre', '/erinnerung', '/sicherung', '/pdf', '/archiv', '/schritte', '/hilfe', '/ueber', '/loeschen']
    .map((s) => /** @type {[string, string]} */ ([`einstellungen${s.replace('/', '-')}`, `#/einstellungen${s}`])),
]

/** Im Browser: was nicht passt. */
function problems() {
  const found = []
  const width = document.documentElement.clientWidth
  if (document.documentElement.scrollWidth > width) found.push(`seitliches Scrollen (${document.documentElement.scrollWidth} > ${width})`)
  const targets = document.querySelectorAll('button, a[href], select, summary, textarea, input:not([type=checkbox]), label.check')
  for (const el of /** @type {NodeListOf<HTMLElement>} */ (targets)) {
    const box = el.getBoundingClientRect()
    if (box.width === 0 || el.closest('[hidden]')) continue
    const what = `${el.tagName.toLowerCase()}.${el.className} „${(el.textContent || el.getAttribute('aria-label') || '').slice(0, 30)}“`
    if (box.height < 43.5) found.push(`zu niedrig (${Math.round(box.height)}): ${what}`)
    if (box.right > width + 0.5 || box.left < -0.5) found.push(`ragt hinaus: ${what}`)
    const card = el.closest('.card')?.getBoundingClientRect()
    if (card && (box.right > card.right + 0.5 || box.left < card.left - 0.5)) found.push(`ragt aus der Karte: ${what}`)
    if (el.tagName === 'BUTTON' && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)) found.push(`abgeschnitten: ${what}`)
  }
  return found
}

describe('Darstellung', () => {
  for (const width of [320, 360, 384, 412]) {
    for (const fontSize of [100, 150]) {
      it(`passt bei ${width} px und ${fontSize} % Schrift`, async () => {
        const { page, errors, close } = await app.open({ state: state(), today: TODAY, width, fontSize })
        /** @type {string[]} */
        const found = []
        for (const [name, hash, tap] of SCREENS) {
          await page.goto(app.url + hash)
          await page.locator('#app .screen').waitFor()
          if (tap) {
            await page.getByRole('button', { name: tap, exact: true }).click()
            await page.getByRole('dialog').waitFor()
          }
          found.push(...(await page.evaluate(problems)).map((/** @type {string} */ p) => `${name}: ${p}`))
          if (shots) await page.screenshot({ path: `${shots}/${name}-${width}-${fontSize}.png`, fullPage: true })
          if (tap) await page.reload()
        }
        assert.deepEqual(found, [])
        assert.deepEqual(errors, [])
        await close()
      })
    }
  }

  it('bricht die Skala bei 320 px in zwei Reihen um', async () => {
    const { page, close } = await app.open({ state: state(), today: TODAY, width: 320 })
    await page.goto(`${app.url}#/tag/2026-12-30/k`)
    const rows = await page.getByRole('group', { name: 'Leidensdruck' }).getByRole('button').evaluateAll((/** @type {any[]} */ list) => new Set(list.map((b) => b.offsetTop)).size)
    assert.equal(rows, 2)
    await close()
  })
})
