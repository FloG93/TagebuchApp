import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatNumber } from '../src/core/format.js'
import { createState } from '../src/core/model.js'
import { dailyValues, series, summarize } from '../src/core/stats.js'
import { decemberState } from './fixtures/december.mjs'

const dec = { from: '2026-12-01', to: '2026-12-31' }
const k = { compulsionId: 'k', range: dec }
const all = { compulsionId: null, range: dec }

describe('Zahlen', () => {
  it('fasst den Dezember zusammen', () => {
    const r = summarize(decemberState(), k)
    assert.deepEqual([r.total, r.daysWithEntry, r.daysWithAny, r.countDays, formatNumber(r.avgCount ?? NaN)], [63, 20, 19, 20, '3,2'])
    assert.deepEqual(r.scales.map((s) => [s.id, formatNumber(s.avg), s.min, s.max, s.n]), [['distress', '5,5', 3, 8, 19], ['resist', '5,6', 2, 8, 19]])
    assert.deepEqual(r.helpers.map((h) => [h.id, h.days, h.avgResist === null ? null : formatNumber(h.avgResist)]), [['h1', 8, '7,4'], ['h2', 2, null]])
  })

  it('rechnet bei „alle“ je Tag zusammen', () => {
    const r = summarize(decemberState(), all)
    assert.equal(r.total, 65)
    assert.deepEqual(r.perCompulsion.map((c) => [c.id, c.total]), [['k', 63], ['o', 2]])
    assert.equal(dailyValues(decemberState(), all, 'count').get('2026-12-02'), 6)
  })

  it('nennt auch ausgeschaltete Skalen mit Werten', () => {
    const state = decemberState()
    const distress = state.scales[0]
    if (distress) distress.active = false
    assert.equal(summarize(state, k).scales.length, 2)
  })

  it('erfindet ohne Einträge nichts', () => {
    const r = summarize(createState(), all)
    assert.deepEqual([r.total, r.daysWithEntry, r.avgCount, r.scales, r.helpers], [0, 0, null, [], []])
  })
})

describe('Reihen', () => {
  it('hat je Tag einen Punkt, Lücken bleiben leer', () => {
    const s = series(decemberState(), k, 'count')
    assert.equal(s.bucket, 'day')
    assert.equal(s.points.length, 31)
    assert.equal(s.points[2]?.value, null)
    assert.equal(s.points[18]?.value, 0)
  })

  it('fasst ab 32 Tagen zu Wochen ab Montag zusammen', () => {
    const filter = { compulsionId: 'k', range: { from: '2026-12-01', to: '2027-01-05' } }
    const week = series(decemberState(), filter, 'count')
    assert.equal(week.bucket, 'week')
    assert.deepEqual(week.points, [['2026-12-01', 21], ['2026-12-07', 20], ['2026-12-14', 11], ['2026-12-21', 8], ['2026-12-28', 3], ['2027-01-04', null]]
      .map(([date, value]) => ({ date, value })))
    assert.equal(formatNumber(series(decemberState(), filter, 'resist').points[0]?.value ?? NaN), '3')
    assert.equal(series(decemberState(), { compulsionId: 'k', range: { from: '2026-12-01', to: '2027-01-01' } }, 'count').bucket, 'week')
    assert.equal(series(decemberState(), k, 'count').bucket, 'day')
  })
})
