import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatRange } from '../src/core/dates.js'
import { buildPdfModel, defaultPdfOptions, pdfFileName, pdfText } from '../src/core/pdf-model.js'
import { summarize } from '../src/core/stats.js'
import { decemberState } from './fixtures/december.mjs'

const dec = { from: '2026-12-01', to: '2026-12-31' }

describe('PDF-Inhalt', () => {
  it('schlägt Titel und Abschnitte vor, Notizen aus', () => {
    const options = defaultPdfOptions(decemberState(), { compulsionId: 'k', range: dec })
    assert.deepEqual(options, { compulsionIds: ['k'], range: dec, title: 'Mein Dezember', sections: { highlights: true, numbers: true, charts: true, days: true, notes: false } })
    const all = defaultPdfOptions(decemberState(), { compulsionId: null, range: { from: '2026-12-15', to: '2027-01-13' } })
    assert.deepEqual([all.compulsionIds, all.title], [['k', 'o'], 'Meine Übersicht'])
  })

  it('nennt dieselben Zahlen wie der Bildschirm', () => {
    const state = decemberState()
    const model = buildPdfModel(state, defaultPdfOptions(state, { compulsionId: 'k', range: dec }))
    const numbers = model.parts[0]?.blocks.find((b) => b.type === 'numbers')
    const r = summarize(state, { compulsionId: 'k', range: dec })
    assert.deepEqual(numbers?.type === 'numbers' ? numbers.tiles.slice(0, 2).map((t) => t.value) : [], [String(r.total), String(r.daysWithEntry)])
    assert.deepEqual([r.total, r.daysWithEntry], [63, 20])
    assert.equal(model.parts[0]?.subtitle, 'Kontrollieren · 1. bis 31. Dezember 2026')
  })

  it('enthält ohne Häkchen keine Notiz, auch nicht versteckt', () => {
    const state = decemberState()
    const entry = state.entries[0]
    if (entry) entry.note = 'streng geheim'
    const options = defaultPdfOptions(state, { compulsionId: 'k', range: dec })
    assert.equal(JSON.stringify(buildPdfModel(state, options)).includes('geheim'), false)
    options.sections.notes = true
    assert.equal(JSON.stringify(buildPdfModel(state, options)).includes('streng geheim'), true)
  })

  it('lässt Emojis weg, Umlaute bleiben', () => {
    assert.equal(pdfText('Tür 🌱 geschafft 👩‍⚕️!'), 'Tür geschafft !')
    assert.equal(pdfText('1️⃣ 🇩🇪 © 5 € – „gut“ 👍🏽'), '1 © 5 € – „gut“')
    assert.equal(pdfText('a\n\nb'), 'a\n\nb')
  })

  it('benennt die Datei nach dem Zeitraum', () => {
    assert.equal(pdfFileName(dec), 'tagebuch-2026-12-01-bis-2026-12-31.pdf')
    assert.equal(formatRange({ from: '2026-12-28', to: '2027-01-03' }), '28. Dezember 2026 bis 3. Januar 2027')
    assert.equal(formatRange({ from: '2026-12-02', to: '2026-12-02' }), '2. Dezember 2026')
  })
})
