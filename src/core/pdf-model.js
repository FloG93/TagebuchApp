/** Was ins PDF kommt. Gerechnet wird mit denselben Funktionen wie am Bildschirm. */
import { formatDay, formatRange, MONTHS } from './dates.js'
import { formatNumber, formatTimes } from './format.js'
import { highlights } from './highlights.js'
import { entriesIn, series, summarize } from './stats.js'

/** @typedef {import('./model.js').State} State */
/** @typedef {import('./model.js').Color} Color */
/** @typedef {import('./dates.js').Range} Range */
/** @typedef {{ compulsionIds: string[], range: Range, title: string, sections: { highlights: boolean, numbers: boolean, charts: boolean, days: boolean, notes: boolean } }} PdfOptions */
/**
 * @typedef {{ type: 'highlights', cards: import('./highlights.js').Highlight[] }
 *   | { type: 'numbers', tiles: { value: string, label: string, detail: string }[], helpers: string[] }
 *   | { type: 'chart', title: string, kind: 'bar'|'line', series: import('./stats.js').Series }
 *   | { type: 'days', rows: { date: string, text: string }[] }
 *   | { type: 'notes', rows: { date: string, text: string }[] }
 *   | { type: 'empty', text: string }} Block
 */
/** @typedef {{ color: Color, subtitle: string, blocks: Block[] }} Part */
/** @typedef {{ title: string, parts: Part[] }} PdfModel */

/** Emojis samt Variantenzeichen und Verbindern hätte die Schrift nur als Kästchen. */
const EMOJI = /(?![©®™])\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[\u200D\u20E3\uFE0E\uFE0F\u{E0000}-\u{E007F}]/gu

/** @param {string} text */
export function pdfText(text) {
  return text.replace(EMOJI, '').replace(/[^\S\n]+/g, ' ').trim()
}

/** @param {State} state @param {{ compulsionId: string|null, range: Range }} filter @returns {PdfOptions} */
export function defaultPdfOptions(state, { compulsionId, range }) {
  const active = state.compulsions.filter((c) => !c.archived).sort((a, b) => a.order - b.order)
  const oneMonth = range.from.endsWith('-01') && range.from.slice(0, 7) === range.to.slice(0, 7)
  return {
    compulsionIds: compulsionId === null ? active.map((c) => c.id) : [compulsionId],
    range,
    title: oneMonth ? `Mein ${MONTHS[Number(range.from.slice(5, 7)) - 1]}` : 'Meine Übersicht',
    sections: { highlights: true, numbers: true, charts: true, days: true, notes: false },
  }
}

/** @param {Range} range */
export const pdfFileName = ({ from, to }) => `tagebuch-${from}-bis-${to}.pdf`

/** „Di, 15.12.2026“ @param {string} iso */
const shortDay = (iso) => `${formatDay(iso).slice(0, 2)}, ${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`

/** @param {State} state @param {PdfOptions} options @param {string} id @returns {Block[]} */
function blocksFor(state, { range, sections }, id) {
  const filter = { compulsionId: id, range }
  const summary = summarize(state, filter)
  if (summary.daysWithEntry === 0) return [{ type: 'empty', text: 'In diesem Zeitraum ist nichts notiert.' }]
  /** @type {Block[]} */
  const blocks = []

  if (sections.highlights) {
    const cards = highlights(state, filter).map((c) => ({ ...c, title: pdfText(c.title), text: pdfText(c.text) }))
    blocks.push({ type: 'highlights', cards })
  }
  if (sections.numbers) {
    const tiles = [
      { value: String(summary.total), label: 'Zwangshandlungen', detail: '' },
      { value: String(summary.daysWithEntry), label: 'Tage mit Eintrag', detail: '' },
      { value: String(summary.daysWithAny), label: 'Tage mit Handlung', detail: '' },
      ...(summary.avgCount === null ? [] : [{ value: formatNumber(summary.avgCount), label: 'Ø je Tag', detail: 'mit notierter Anzahl' }]),
      ...summary.scales.map((s) => ({ value: formatNumber(s.avg), label: pdfText(`Ø ${s.name}`), detail: `${s.min} bis ${s.max}, ${s.n} ${s.n === 1 ? 'Wert' : 'Werte'}` })),
    ]
    const helpers = summary.helpers.map((h) => pdfText(
      `${h.name}: an ${h.days === 1 ? '1 Tag' : `${h.days} Tagen`}${h.avgResist === null ? '' : `, Ø Standhalten ${formatNumber(h.avgResist)}`}`))
    blocks.push({ type: 'numbers', tiles, helpers })
  }
  if (sections.charts) {
    /** @param {string} measure @param {string} title @param {'bar'|'line'} kind */
    const chart = (measure, title, kind) => {
      const data = series(state, filter, measure)
      const per = measure === 'count' ? (data.bucket === 'week' ? 'Häufigkeit pro Woche' : 'Häufigkeit pro Tag') : data.bucket === 'week' ? `${title}, je Woche` : title
      blocks.push({ type: 'chart', title: pdfText(per), kind, series: data })
    }
    if (summary.countDays > 0) chart('count', 'Häufigkeit', 'bar')
    for (const s of summary.scales) chart(s.id, `${s.name} (1–10)`, 'line')
  }

  const entries = entriesIn(state, filter).sort((a, b) => a.date.localeCompare(b.date))
  if (sections.days) {
    const rows = entries.map((e) => {
      const ratings = [...state.scales].sort((a, b) => a.order - b.order)
        .flatMap((s) => (e.ratings[s.id] === undefined ? [] : [`${s.name} ${e.ratings[s.id]}`]))
      const helped = state.helpers.filter((h) => e.helperIds.includes(h.id)).map((h) => h.name)
      const parts = [
        ...(e.count === null ? [] : [e.count === 0 ? 'kein Zwang' : formatTimes(e.count)]),
        ...ratings,
        ...(helped.length ? [`geholfen: ${helped.join(', ')}`] : []),
      ]
      // Ein Eintrag nur mit Notiz verrät hier nichts über ihren Inhalt.
      return { date: shortDay(e.date), text: pdfText(parts.join(' · ')) || 'notiert' }
    })
    blocks.push({ type: 'days', rows })
  }
  if (sections.notes) {
    const rows = entries.flatMap((e) => (pdfText(e.note) ? [{ date: shortDay(e.date), text: pdfText(e.note) }] : []))
    if (rows.length) blocks.push({ type: 'notes', rows })
  }
  return blocks
}

/** @param {State} state @param {PdfOptions} options @returns {PdfModel} */
export function buildPdfModel(state, options) {
  const chosen = state.compulsions.filter((c) => options.compulsionIds.includes(c.id)).sort((a, b) => a.order - b.order)
  return {
    title: pdfText(options.title) || 'Meine Übersicht',
    parts: chosen.map((c) => ({
      color: c.color,
      subtitle: `${pdfText(c.name)} · ${formatRange(options.range)}`,
      blocks: blocksFor(state, options, c.id),
    })),
  }
}
