import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { rangeOf } from '../src/core/dates.js'
import { highlights } from '../src/core/highlights.js'
import { createState } from '../src/core/model.js'
import { december, decemberState } from './fixtures/december.mjs'

const dec = { from: '2026-12-01', to: '2026-12-31' }
const k = { compulsionId: 'k', range: dec }
const all = { compulsionId: null, range: dec }

/**
 * Ein Bereich, je Tag `[Tag, Anzahl, Werte?]`.
 * @param {[number, number | null, Record<string, number>?][]} days
 */
function state(days) {
  const s = createState()
  s.compulsions = [{ id: 'k', name: 'K', tagline: '', description: '', color: 'mint', order: 0, archived: false }]
  s.entries = days.map(([day, count, ratings = {}]) => ({ date: december(day), compulsionId: 'k', count, ratings, helperIds: [], note: '' }))
  return s
}
/** @param {number} a @param {number} b @param {number} [n] */
const twoHalves = (a, b, n = 5) => /** @type {[number, number][]} */ ([
  ...Array.from({ length: n }, (_, i) => [i + 1, a]),
  ...Array.from({ length: n }, (_, i) => [i + 20, b]),
])
/** @param {ReturnType<typeof createState>} s @param {Parameters<typeof highlights>[1]} [filter] */
const kinds = (s, filter = k) => highlights(s, filter).map((c) => c.kind)

describe('Lichtblicke', () => {
  it('zeigt für den Dezember höchstens vier Karten in fester Reihenfolge', () => {
    const cards = highlights(decemberState(), k)
    assert.deepEqual(cards.map((c) => c.kind), ['resisted', 'rarer', 'scale', 'helper'])
    assert.equal(cards[0]?.title, 'An 8 Tagen konntest du gut standhalten.')
    assert.equal(cards[1]?.text, 'In der ersten Hälfte waren es im Schnitt 4,2 am Tag, in der zweiten 1,6.')
    assert.equal(cards[2]?.title, '„Standhalten“ ist gestiegen.')
    assert.equal(cards[2]?.text, 'Anfangs im Schnitt 4,5, zuletzt 7,4.')
    assert.equal(cards[3]?.title, '„Kurz abwarten“ hast du am häufigsten notiert.')
  })

  it('vergleicht erst ab fünf Werten je Hälfte', () => {
    assert.deepEqual(kinds(state(twoHalves(10, 1, 4))), ['looked'])
  })

  it('nennt „seltener“ erst ab 15 Prozent', () => {
    assert.deepEqual(kinds(state(twoHalves(100, 86))), ['looked'])
    assert.deepEqual(kinds(state(twoHalves(100, 85))), ['rarer'])
  })

  it('braucht bei Skalen genau 1,0 Verbesserung in die gute Richtung', () => {
    /** @param {number} a @param {number} b @param {string} id */
    const scale = (a, b, id) => state(twoHalves(a, b).map(([day, value]) => [day, null, { [id]: value }]))
    assert.deepEqual(kinds(scale(4, 5, 'resist')), ['scale'])
    assert.deepEqual(kinds(scale(5, 4, 'distress')), ['scale'])
    assert.equal(highlights(scale(5, 4, 'distress'), k)[0]?.title, '„Leidensdruck“ ist gesunken.')
    assert.deepEqual(kinds(scale(4, 6, 'distress')), ['looked'])
  })

  it('zählt Tage ganz ohne', () => {
    const cards = highlights(state([[1, 0]]), k)
    assert.deepEqual(cards.map((c) => c.title), ['Ein Tag ganz ohne.'])
  })

  it('bleibt bei einem schlechter werdenden Verlauf beim Hinschauen', () => {
    const s = state(twoHalves(1, 9).map(([day, count]) => [day, count, { resist: day < 16 ? 6 : 2, distress: day < 16 ? 2 : 9 }]))
    const cards = highlights(s, k)
    assert.deepEqual(cards, [{ kind: 'looked', title: 'Du hast an 10 Tagen hingeschaut.', text: 'Auch schwere Tage gehören dazu.' }])
  })

  it('schweigt ohne Einträge', () => {
    assert.deepEqual(highlights(createState(), all), [])
  })

  it('wertet fehlende Einträge bei „alle“ nicht als Fortschritt', () => {
    const s = decemberState()
    assert.equal(kinds(s, all).includes('rarer'), false)
    assert.equal(kinds(s, all).includes('free'), false, 'am 19. hat „Ordnen“ 1')
    s.entries = s.entries.filter((e) => !(e.compulsionId === 'o' && e.date === december(19)))
    s.helpers = []
    s.entries = s.entries.map((e) => ({ ...e, ratings: {}, helperIds: [] }))
    assert.deepEqual(kinds(s, all), ['looked'], 'ohne Eintrag von „Ordnen“ zählt der Tag nicht')
    s.entries.push({ date: december(19), compulsionId: 'o', count: 0, ratings: {}, helperIds: [], note: '' })
    assert.deepEqual(kinds(s, all), ['free'])
  })

  it('nennt keinen Tag „ganz ohne“, an dem ein archivierter Bereich vorkam', () => {
    const s = state([[1, 0]])
    s.compulsions.push({ id: 'alt', name: 'Alt', tagline: '', description: '', color: 'sky', order: 1, archived: true })
    s.entries.push({ date: december(1), compulsionId: 'alt', count: 3, ratings: {}, helperIds: [], note: '' })
    assert.deepEqual(kinds(s, all), ['looked'])
  })

  it('teilt im laufenden Monat nur die vergangenen Tage', () => {
    const s = state([])
    s.entries = Array.from({ length: 10 }, (_, i) => ({ date: `2027-01-${String(i + 1).padStart(2, '0')}`, compulsionId: 'k', count: i < 5 ? 10 : 2, ratings: {}, helperIds: [], note: '' }))
    assert.deepEqual(kinds(s, { compulsionId: 'k', range: rangeOf('month:2027-01', '2027-01-10') }), ['rarer'])
  })

  it('behauptet keine Serien, Ursachen oder Bedauern', () => {
    const states = [decemberState(), state([[1, 0]]), state(twoHalves(9, 1))]
    const text = states.flatMap((s) => highlights(s, k)).map((c) => `${c.title} ${c.text}`).join(' ')
    for (const word of ['Serie', 'in Folge', 'wirkt', 'weil', 'leider']) assert.equal(text.includes(word), false, word)
  })
})
