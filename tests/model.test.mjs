import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as m from '../src/core/model.js'
import { decemberState } from './fixtures/december.mjs'

const day = '2026-12-03'

/** Leerer Zustand mit einem Bereich. */
function one(name = 'Kontrollieren') {
  const s = m.addCompulsion(m.createState(), { name, tagline: '', description: '', color: 'mint' })
  return { s, k: /** @type {m.Compulsion} */ (s.compulsions[0]).id }
}

describe('neuer Zustand', () => {
  it('hat die zwei eingebauten Skalen und drei Hilfen', () => {
    assert.deepEqual(m.createState().scales.map((s) => [s.id, s.name, s.tenIs, s.builtin, s.active]),
      [['distress', 'Leidensdruck', 'burden', true, true], ['resist', 'Standhalten', 'good', true, true]])
    assert.deepEqual(m.createState().helpers.map((h) => h.name), ['Kurz abwarten', 'Atmen', 'Rausgehen'])
    assert.deepEqual(m.createState().settings, { lock: false, reminderTime: null, lastBackupAt: null, backupHintAt: null })
  })
})

describe('Bereiche', () => {
  it('verlangt einen Namen und begrenzt die Länge', () => {
    const input = { name: '  ', tagline: '', description: '', color: /** @type {const} */ ('mint') }
    assert.throws(() => m.addCompulsion(m.createState(), input), /Bitte einen Namen eingeben\./)
    assert.throws(() => m.addCompulsion(m.createState(), { ...input, name: 'x'.repeat(41) }), m.ModelError)
  })

  it('ändert nichts am alten Zustand', () => {
    const before = m.createState()
    const copy = structuredClone(before)
    m.addCompulsion(before, { name: 'A', tagline: '', description: '', color: 'mint' })
    assert.deepEqual(before, copy)
  })

  it('vergibt die erste freie Farbe', () => {
    assert.equal(m.nextColor(m.createState()), 'mint')
    assert.equal(m.nextColor(decemberState()), 'peach')
  })

  it('verschiebt und überspringt dabei Archivierte', () => {
    let s = m.createState()
    for (const name of ['A', 'B', 'C']) s = m.addCompulsion(s, { name, tagline: '', description: '', color: 'mint' })
    const [, b, c] = s.compulsions.map((x) => x.id)
    const names = (/** @type {m.State} */ state) => [...state.compulsions].sort((x, y) => x.order - y.order).map((x) => x.name).join('')
    assert.equal(names(m.moveCompulsion(s, /** @type {string} */ (c), -1)), 'ACB')
    const archived = m.updateCompulsion(s, /** @type {string} */ (b), { archived: true })
    assert.equal(names(m.moveCompulsion(archived, /** @type {string} */ (c), -1)), 'CBA')
    assert.equal(names(m.moveCompulsion(s, /** @type {string} */ (c), 1)), 'ABC')
  })

  it('räumt beim Löschen die Einträge auf', () => {
    const before = decemberState()
    const copy = structuredClone(before)
    const after = m.deleteCompulsion(before, 'k')
    assert.deepEqual(after.compulsions.map((c) => c.id), ['o'])
    assert.equal(after.entries.length, 2)
    assert.deepEqual(before, copy)
  })

  it('listet Einträge neueste zuerst', () => {
    assert.deepEqual(m.entriesOf(decemberState(), 'o').map((e) => e.date), ['2026-12-19', '2026-12-02'])
  })
})

describe('Einträge', () => {
  it('zählt mit − und +', () => {
    assert.deepEqual([m.stepCount(null, 1), m.stepCount(1, -1), m.stepCount(0, -1), m.stepCount(0, 1), m.stepCount(null, -1), m.stepCount(999, 1)],
      [1, null, null, 1, null, 999])
    assert.equal(m.stepCount(3, -1), 2)
  })

  it('liest eine getippte Anzahl', () => {
    assert.deepEqual([m.parseCount(''), m.parseCount('0'), m.parseCount('12'), m.parseCount('1000'), m.parseCount('2,5'), m.parseCount('-1')],
      [null, 0, 12, undefined, undefined, undefined])
  })

  it('speichert keinen leeren Eintrag, aber eine 0', () => {
    const { s, k } = one()
    assert.equal(m.getEntry(m.setEntry(s, day, k, { count: 0 }), day, k)?.count, 0)
    assert.equal(m.getEntry(m.setEntry(s, day, k, { note: '  ' }), day, k), null)
    const filled = m.setEntry(s, day, k, { ratings: { distress: 5 } })
    assert.equal(m.getEntry(m.setEntry(filled, day, k, { ratings: { distress: null } }), day, k), null)
  })

  it('ergänzt Felder, ohne andere zu verlieren', () => {
    const { s, k } = one()
    let next = m.setEntry(s, day, k, { count: 2, ratings: { distress: 5 } })
    next = m.setEntry(next, day, k, { ratings: { resist: 7 }, helperIds: ['h1', 'h1'], note: 'Tür 🌱 ' })
    assert.deepEqual(m.getEntry(next, day, k), { date: day, compulsionId: k, count: 2, ratings: { distress: 5, resist: 7 }, helperIds: ['h1'], note: 'Tür 🌱 ' })
    assert.equal(m.getEntry(m.deleteEntry(next, day, k), day, k), null)
  })

  it('weist ungültige Werte ab', () => {
    const { s, k } = one()
    assert.throws(() => m.setEntry(s, day, k, { count: 1000 }), m.ModelError)
    assert.throws(() => m.setEntry(s, day, k, { ratings: { distress: 11 } }), m.ModelError)
    assert.throws(() => m.setEntry(s, day, k, { ratings: { fehlt: 1 } }), m.ModelError)
    assert.throws(() => m.setEntry(s, day, k, { helperIds: ['fehlt'] }), m.ModelError)
    assert.throws(() => m.setEntry(s, day, k, { note: 'x'.repeat(1001) }), m.ModelError)
    assert.throws(() => m.setEntry(s, '2026-02-30', k, { count: 1 }), m.ModelError)
    assert.throws(() => m.setEntry(s, day, 'fehlt', { count: 1 }), m.ModelError)
  })
})

describe('Skalen', () => {
  const own = () => {
    const s = m.addScale(m.createState(), { name: 'Innere Ruhe', tenIs: 'good' })
    return { s, id: /** @type {m.Scale} */ (s.scales[2]).id }
  }

  it('sperrt die Bedeutung nach dem ersten Wert', () => {
    const { s, id } = own()
    assert.equal(m.scaleHasValues(s, id), false)
    assert.equal(m.updateScale(s, id, { tenIs: 'burden' }).scales[2]?.tenIs, 'burden')
    const k = one()
    let used = m.addScale(k.s, { name: 'Innere Ruhe', tenIs: 'good' })
    const usedId = /** @type {m.Scale} */ (used.scales[2]).id
    used = m.setEntry(used, day, k.k, { ratings: { [usedId]: 4 } })
    assert.equal(m.scaleHasValues(used, usedId), true)
    assert.throws(() => m.updateScale(used, usedId, { tenIs: 'burden' }), /lässt sich nicht mehr ändern/)
    assert.equal(m.updateScale(used, usedId, { name: 'Ruhe' }).scales[2]?.name, 'Ruhe')
  })

  it('löscht eigene Skalen samt Werten, eingebaute nie', () => {
    const k = one()
    let s = m.addScale(k.s, { name: 'Ruhe', tenIs: 'good' })
    const id = /** @type {m.Scale} */ (s.scales[2]).id
    s = m.setEntry(s, day, k.k, { ratings: { [id]: 4 } })
    const gone = m.deleteScale(s, id)
    assert.equal(gone.scales.length, 2)
    assert.equal(gone.entries.length, 0)
    assert.throws(() => m.deleteScale(s, 'distress'), m.ModelError)
  })

  it('erlaubt höchstens acht eingeschaltete', () => {
    let s = m.createState()
    for (let i = 0; i < 6; i += 1) s = m.addScale(s, { name: `S${i}`, tenIs: 'good' })
    assert.throws(() => m.addScale(s, { name: 'neun', tenIs: 'good' }), /Mehr als 8 Skalen/)
    let off = m.updateScale(s, 'distress', { active: false })
    off = m.addScale(off, { name: 'neun', tenIs: 'good' })
    assert.throws(() => m.updateScale(off, 'distress', { active: true }), /Mehr als 8 Skalen/)
  })

  it('weist doppelte Namen und fehlende Bedeutung ab', () => {
    const { s } = own()
    assert.throws(() => m.addScale(s, { name: ' innere ruhe ', tenIs: 'good' }), /gibt es schon\. Ausgeschaltete Skalen/)
    assert.throws(() => m.addScale(s, { name: 'Neu', tenIs: /** @type {any} */ (null) }), /Bitte wähle, was eine 10 bedeutet\./)
  })

  it('hat vier belastende Vorschläge', () => {
    assert.deepEqual(m.SCALE_SUGGESTIONS.map((x) => [x.name, x.tenIs]),
      [['Stärke des Drangs', 'burden'], ['Anspannung', 'burden'], ['Einschränkung im Alltag', 'burden'], ['Erschöpfung', 'burden']])
  })
})

describe('Hilfen', () => {
  it('ergänzt, benennt um und weist doppelte Namen ab', () => {
    const s = m.addHelper(m.createState(), ' Musik ')
    const id = /** @type {m.Helper} */ (s.helpers[3]).id
    assert.equal(s.helpers[3]?.name, 'Musik')
    assert.throws(() => m.addHelper(s, 'atmen'), m.ModelError)
    assert.equal(m.updateHelper(s, id, { name: 'musik' }).helpers[3]?.name, 'musik')
  })

  it('löscht samt Nennungen', () => {
    const gone = m.deleteHelper(decemberState(), 'h1')
    assert.equal(gone.entries.some((e) => e.helperIds.includes('h1')), false)
    assert.equal(gone.entries.length, 22)
  })
})

describe('parseState', () => {
  const valid = () => /** @type {any} */ (structuredClone(decemberState()))

  it('nimmt einen gültigen Zustand an', () => {
    assert.deepEqual(m.parseState(valid()), decemberState())
  })

  it('weist Kaputtes ab', () => {
    /** @type {((s: any) => void)[]} */
    const damages = [
      (s) => delete s.helpers,
      (s) => delete s.settings.lock,
      (s) => delete s.entries[0].note,
      (s) => { s.entries[0].ratings.distress = 11 },
      (s) => { s.entries[0].date = '2026-02-30' },
      (s) => { s.entries[0].compulsionId = 'fehlt' },
      (s) => { s.entries[0].ratings.fehlt = 2 },
      (s) => { s.entries[0].helperIds = ['fehlt'] },
      (s) => s.entries.push(structuredClone(s.entries[0])),
      (s) => { s.entries[0].count = -1 },
      (s) => { s.compulsions[0].color = 'schwarz' },
      (s) => s.compulsions.push(structuredClone(s.compulsions[0])),
    ]
    for (const damage of damages) {
      const broken = valid()
      damage(broken)
      assert.throws(() => m.parseState(broken), m.InvalidDataError, damage.toString())
    }
    for (const junk of [null, 3, 'x', [], {}]) assert.throws(() => m.parseState(junk), m.InvalidDataError)
  })

  it('erkennt Daten aus einer neueren Version', () => {
    assert.throws(() => m.parseState({ ...valid(), version: 2 }), m.NewerVersionError)
  })
})
