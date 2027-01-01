import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addDays, daysBetween, formatDay, formatMonth, halves, monthGrid, rangeOf, todayISO, weekStart } from '../src/core/dates.js'
import { formatNumber, formatTimes } from '../src/core/format.js'

describe('Kalendertage', () => {
  it('nimmt den Ortstag, nicht den UTC-Tag', () => {
    assert.equal(todayISO(new Date(2027, 0, 1, 0, 30)), '2027-01-01')
  })

  it('rechnet über die Sommerzeit hinweg', () => {
    assert.equal(addDays('2026-03-28', 2), '2026-03-30')
    assert.equal(daysBetween('2026-10-24', '2026-10-26'), 2)
    assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  })

  it('findet den Montag', () => {
    assert.equal(weekStart('2026-12-01'), '2026-11-30')
    assert.equal(weekStart('2026-12-07'), '2026-12-07')
    assert.equal(weekStart('2026-12-13'), '2026-12-07')
  })

  it('baut das Monatsraster ab Montag', () => {
    const grid = monthGrid('2026-12')
    assert.deepEqual(grid[0], [null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'])
    assert.deepEqual(grid.at(-1), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null])
  })

  it('teilt in zwei Hälften, die erste länger', () => {
    assert.deepEqual(halves({ from: '2026-12-01', to: '2026-12-31' }),
      [{ from: '2026-12-01', to: '2026-12-16' }, { from: '2026-12-17', to: '2026-12-31' }])
  })

  it('schneidet Zeiträume bei heute ab', () => {
    assert.deepEqual(rangeOf('month:2027-01', '2027-01-10'), { from: '2027-01-01', to: '2027-01-10' })
    assert.deepEqual(rangeOf('month:2026-12', '2027-01-10'), { from: '2026-12-01', to: '2026-12-31' })
    assert.deepEqual(rangeOf('30', '2026-12-30'), { from: '2026-12-01', to: '2026-12-30' })
    assert.deepEqual(rangeOf('7', '2027-01-02'), { from: '2026-12-27', to: '2027-01-02' })
  })

  it('schreibt Tag und Monat deutsch', () => {
    assert.equal(formatDay('2026-12-15'), 'Di, 15. Dezember')
    assert.equal(formatMonth('2026-12'), 'Dezember 2026')
  })
})

describe('Zahlen schreiben', () => {
  it('rundet kaufmännisch auf eine Stelle', () => {
    assert.equal(formatNumber(5.47), '5,5')
    assert.equal(formatNumber(3.15), '3,2')
    assert.equal(formatNumber(4), '4')
  })

  it('schreibt die Anzahl mit „mal“', () => {
    assert.equal(formatTimes(1), '1-mal')
  })
})
