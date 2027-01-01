import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { describe, it } from 'node:test'
import { jsPDF } from 'jspdf'
import { buildPdfModel, defaultPdfOptions } from '../src/core/pdf-model.js'
import { MARGIN, renderPdf } from '../src/pdf/render.js'
import { decemberState } from './fixtures/december.mjs'

/** @param {string} name */
const font = async (name) => Buffer.from(await readFile(new URL(`../src/fonts/${name}`, import.meta.url))).toString('base64')
const fonts = { regular: await font('NotoSans-Regular.ttf'), bold: await font('NotoSans-Bold.ttf') }

/** Zeichnet auf, wo Text landet. */
function recorder() {
  /** @type {{ text: string, left: number, right: number, y: number }[]} */
  const drawn = []
  const Recording = /** @type {any} */ (function (/** @type {any} */ options) {
    const doc = /** @type {any} */ (new jsPDF(options))
    const original = doc.text.bind(doc)
    doc.text = (/** @type {string} */ text, /** @type {number} */ x, /** @type {number} */ y, /** @type {any} */ extra) => {
      for (const line of [text].flat()) {
        const width = doc.getTextWidth(line)
        const left = extra?.align === 'right' ? x - width : extra?.align === 'center' ? x - width / 2 : x
        drawn.push({ text: line, left, right: left + width, y })
      }
      return original(text, x, y, extra)
    }
    return doc
  })
  return { drawn, Recording }
}

/** Langer Name, 200 Einträge mit langen Notizen. */
function heavyState() {
  const state = decemberState()
  const first = state.compulsions[0]
  if (first) first.name = 'Überprüfen'.repeat(4)
  const note = `${'Ein langer Satz über Türen. '.repeat(30)}${'x'.repeat(160)}`.slice(0, 1000)
  state.entries = Array.from({ length: 200 }, (_, i) => {
    const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10)
    return { date, compulsionId: 'k', count: i % 7, ratings: { distress: 1 + (i % 10), resist: 10 - (i % 10) }, helperIds: ['h1'], note }
  })
  return state
}

describe('PDF zeichnen', () => {
  it('bleibt auch bei viel Text innerhalb der Seitenränder', () => {
    const state = heavyState()
    const options = defaultPdfOptions(state, { compulsionId: 'k', range: { from: '2026-01-01', to: '2026-12-31' } })
    options.sections.notes = true
    options.title = 'Ein sehr langer selbst gewählter Titel für mein ganzes Jahr mit allem'
    const { drawn, Recording } = recorder()
    const doc = renderPdf(buildPdfModel(state, options), Recording, fonts)
    assert.ok(doc.getNumberOfPages() > 5)
    assert.ok(drawn.length > 500)
    for (const line of drawn) {
      assert.ok(line.left >= MARGIN - 0.5 && line.right <= 210 - MARGIN + 0.5, `seitlich: ${line.text}`)
      assert.ok(line.y > 5 && line.y <= 297 - 6, `oben/unten: ${line.text}`)
    }
    assert.ok(drawn.some((l) => l.text === `Seite 1 von ${doc.getNumberOfPages()}`))
  })

  it('verrät in den Dateieigenschaften nur den Titel', () => {
    const state = decemberState()
    const model = buildPdfModel(state, defaultPdfOptions(state, { compulsionId: 'k', range: { from: '2026-12-01', to: '2026-12-31' } }))
    const raw = Buffer.from(renderPdf(model, jsPDF, fonts).output('arraybuffer')).toString('latin1')
    assert.match(raw, /\/Title \(/)
    assert.doesNotMatch(raw, /\/(Author|Creator|Subject|Keywords) /)
  })
})
