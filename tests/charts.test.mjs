import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { chartGeometry } from '../src/ui/charts.js'

/** @param {(number|null)[]} values */
const make = (values) => ({ bucket: /** @type {const} */ ('day'), points: values.map((value, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, value })) })
const size = { width: 300, height: 120 }

describe('Diagramm-Geometrie', () => {
  it('unterbricht die Linie an Lücken', () => {
    const g = chartGeometry(make([3, 4, null, 5, null, null, 6, 7]), { kind: 'line', max: 10, ...size })
    assert.deepEqual(g.segments.map((s) => s.length), [2, 1, 2])
    assert.equal(g.dots.length, 5)
    assert.deepEqual(g.yTicks.map((t) => t.value), [1, 5, 10])
  })

  it('zeigt die 0 als Ring und eine Lücke gar nicht', () => {
    const g = chartGeometry(make([2, 0, null]), { kind: 'bar', max: 2, ...size })
    assert.deepEqual(g.bars.map((b) => b.date), ['2026-12-01'])
    assert.deepEqual(g.zeros.map((z) => z.date), ['2026-12-02'])
    assert.deepEqual(g.yTicks.map((t) => t.value), [0, 1, 2])
  })

  it('rundet die obere Marke auf eine gerade Zahl und bleibt im Bild', () => {
    const g = chartGeometry(make([5, 1]), { kind: 'bar', max: 5, ...size })
    assert.deepEqual(g.yTicks.map((t) => t.value), [0, 3, 6])
    for (const b of g.bars) assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= size.width && b.y + b.h <= size.height)
  })

  it('erzeugt nie NaN', () => {
    for (const values of [[4], [null], [], [0], [0, 0]]) {
      for (const kind of /** @type {const} */ (['bar', 'line'])) {
        const g = chartGeometry(make(values), { kind, max: kind === 'line' ? 10 : 0, ...size })
        assert.equal(JSON.stringify(g).includes('null,"y"'), false)
        const numbers = [...g.bars.flatMap((b) => [b.x, b.y, b.w, b.h]), ...g.dots.flatMap((d) => [d.cx, d.cy]), ...g.zeros.flatMap((d) => [d.cx, d.cy]), ...g.xTicks.map((t) => t.x), ...g.yTicks.map((t) => t.y)]
        assert.ok(numbers.every(Number.isFinite), `${kind} ${values}`)
      }
    }
  })
})
