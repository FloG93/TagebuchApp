import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseRoute } from '../src/ui/router.js'

describe('Adressen', () => {
  /** @type {[string, string, object][]} */
  const cases = [
    ['#/zwaenge', 'compulsions', {}],
    ['#/zwaenge/neu', 'compulsionForm', {}],
    ['#/zwaenge/abc', 'compulsion', { id: 'abc' }],
    ['#/zwaenge/abc/bearbeiten', 'compulsionForm', { id: 'abc' }],
    ['#/kalender', 'calendar', {}],
    ['#/kalender/2026-12', 'calendar', { month: '2026-12' }],
    ['#/tag/2026-12-15', 'day', { date: '2026-12-15' }],
    ['#/tag/2026-12-15/abc', 'entry', { date: '2026-12-15', id: 'abc' }],
    ['#/auswertung/zahlen', 'insights', { tab: 'zahlen' }],
    ['#/auswertung/lichtblicke', 'insights', { tab: 'lichtblicke' }],
    ['#/einstellungen', 'settings', {}],
    ['#/einstellungen/skalen', 'settings', { section: 'skalen' }],
  ]
  for (const [hash, screen, params] of cases) {
    it(`versteht ${hash}`, () => assert.deepEqual(parseRoute(hash), { screen, params }))
  }

  it('führt Unbekanntes zur Startseite', () => {
    for (const hash of ['', '#', '#/quatsch', '#/tag/2026-02-30', '#/tag', '#/kalender/2026-13', '#/auswertung/nix', '#/zwaenge/a/b/c']) {
      assert.deepEqual(parseRoute(hash), { screen: 'compulsions', params: {} }, hash)
    }
  })
})
