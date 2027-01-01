/**
 * Diagramme: die Geometrie ohne DOM (auch fürs PDF), darunter die Darstellung
 * als SVG und Tabelle. Je Bild genau ein Maß.
 */
import { formatDay } from '../core/dates.js'
import { formatNumber } from '../core/format.js'
import { el } from './dom.js'

/** @typedef {import('../core/stats.js').Series} Series */
/**
 * @typedef {object} Geometry
 * @property {number} width
 * @property {number} height
 * @property {{ left: number, right: number, top: number, bottom: number }} plot
 * @property {{ x: number, y: number, w: number, h: number, date: string, value: number }[]} bars
 * @property {{ x: number, y: number }[][]} segments
 * @property {{ cx: number, cy: number, date: string, value: number }[]} dots
 * @property {{ cx: number, cy: number, date: string, value: number }[]} zeros
 * @property {{ x: number, w: number, date: string, value: number }[]} hits Tippflächen
 * @property {{ x: number, label: string }[]} xTicks
 * @property {{ y: number, value: number }[]} yTicks
 */

const MARGIN = { left: 24, right: 6, top: 8, bottom: 16 }
const MAX_BAR = 14
const X_TICKS = 4

/** „5.“ je Tag, „7.12.“ je Woche. @param {string} date @param {'day'|'week'} bucket */
const tickLabel = (date, bucket) => (bucket === 'day' ? `${Number(date.slice(8))}.` : `${Number(date.slice(8))}.${Number(date.slice(5, 7))}.`)

/**
 * @param {Series} series
 * @param {{ kind: 'bar'|'line', width: number, height: number, max: number }} options
 * @returns {Geometry}
 */
export function chartGeometry(series, { kind, width, height, max }) {
  const plot = { left: MARGIN.left, right: width - MARGIN.right, top: MARGIN.top, bottom: height - MARGIN.bottom }
  const { points } = series
  const slot = (plot.right - plot.left) / Math.max(points.length, 1)
  /** @param {number} i */
  const center = (i) => plot.left + slot * (i + 0.5)

  const low = kind === 'line' ? 1 : 0
  const even = Math.ceil(Math.max(max, 2) / 2) * 2
  const high = kind === 'line' ? 10 : even
  const ticks = kind === 'line' ? [1, 5, 10] : [0, high / 2, high]
  /** @param {number} value */
  const yOf = (value) => plot.bottom - ((value - low) / (high - low)) * (plot.bottom - plot.top)

  /** @type {Geometry} */
  const g = { width, height, plot, bars: [], segments: [], dots: [], zeros: [], hits: [], xTicks: [], yTicks: ticks.map((value) => ({ value, y: yOf(value) })) }

  /** @type {{ x: number, y: number }[]} */
  let segment = []
  points.forEach(({ date, value }, i) => {
    if (value === null) {
      segment = []
      return
    }
    const cx = center(i)
    g.hits.push({ x: plot.left + slot * i, w: slot, date, value })
    if (kind === 'line') {
      if (segment.length === 0) g.segments.push(segment)
      segment.push({ x: cx, y: yOf(value) })
      g.dots.push({ cx, cy: yOf(value), date, value })
    } else if (value === 0) {
      g.zeros.push({ cx, cy: plot.bottom - 4, date, value })
    } else {
      const w = Math.min(Math.max(slot - 2, 1), MAX_BAR)
      g.bars.push({ x: cx - w / 2, y: yOf(value), w, h: plot.bottom - yOf(value), date, value })
    }
  })

  const step = Math.max(Math.ceil(points.length / X_TICKS), 1)
  for (let i = 0; i < points.length; i += step) {
    g.xTicks.push({ x: center(i), label: tickLabel(/** @type {{ date: string }} */ (points[i]).date, series.bucket) })
  }
  return g
}

// ---- Darstellung -----------------------------------------------------------

const NS = 'http://www.w3.org/2000/svg'

/** @param {string} tag @param {Record<string, string|number>} attrs @param {string} [text] */
function svg(tag, attrs, text) {
  const node = document.createElementNS(NS, tag)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value))
  if (text !== undefined) node.textContent = text
  return node
}

/** @param {string} date @param {'day'|'week'} bucket */
export const pointLabel = (date, bucket) => (bucket === 'week' ? `Woche ab ${formatDay(date)}` : formatDay(date))

/**
 * @param {Geometry} g
 * @param {string} label
 * @param {(hit: Geometry['hits'][number]) => void} [onPick]
 */
export function chartSvg(g, label, onPick) {
  const root = svg('svg', { viewBox: `0 0 ${g.width} ${g.height}`, role: 'img', 'aria-label': label, class: 'plot' })
  for (const tick of g.yTicks) {
    root.append(
      svg('line', { x1: g.plot.left, x2: g.plot.right, y1: tick.y, y2: tick.y, stroke: '#e6e1d7' }),
      svg('text', { x: g.plot.left - 6, y: tick.y + 3, 'text-anchor': 'end', class: 'tick' }, String(tick.value)))
  }
  for (const tick of g.xTicks) root.append(svg('text', { x: tick.x, y: g.height - 3, 'text-anchor': 'middle', class: 'tick' }, tick.label))
  for (const b of g.bars) root.append(svg('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: Math.min(2, b.w / 2), fill: '#0f8f7f' }))
  for (const z of g.zeros) root.append(svg('circle', { cx: z.cx, cy: z.cy, r: 3, fill: 'none', stroke: '#0f8f7f', 'stroke-width': 2 }))
  for (const s of g.segments) {
    if (s.length > 1) root.append(svg('polyline', { points: s.map((p) => `${p.x},${p.y}`).join(' '), fill: 'none', stroke: '#0f8f7f', 'stroke-width': 2 }))
  }
  for (const d of g.dots) root.append(svg('circle', { cx: d.cx, cy: d.cy, r: 4, fill: '#0f8f7f' }))
  if (onPick) {
    for (const hit of g.hits) {
      const area = svg('rect', { x: hit.x, y: 0, width: hit.w, height: g.plot.bottom, fill: 'transparent', class: 'hit', 'data-date': hit.date })
      area.addEventListener('click', () => onPick(hit))
      root.append(area)
    }
  }
  return root
}

/** Nur Zeilen mit Werten: Leere Tage bleiben unerwähnt. @param {Series} series */
export function chartTable({ bucket, points }) {
  return el('table', { class: 'values' },
    el('thead', {}, el('tr', {}, el('th', {}, bucket === 'week' ? 'Woche' : 'Tag'), el('th', {}, 'Wert'))),
    el('tbody', {}, ...points.flatMap(({ date, value }) =>
      value === null ? [] : [el('tr', {}, el('td', {}, pointLabel(date, bucket)), el('td', {}, formatNumber(value)))])))
}
