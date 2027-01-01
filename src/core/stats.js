/** Rechnet die Auswertung. `compulsionId: null` heißt alle, samt Archivierten. */
import { daysBetween, addDays, weekStart } from './dates.js'

/** @typedef {import('./model.js').State} State */
/** @typedef {import('./model.js').Entry} Entry */
/** @typedef {import('./dates.js').Range} Range */
/** @typedef {{ compulsionId: string|null, range: Range }} Filter */
/** @typedef {{ bucket: 'day'|'week', points: { date: string, value: number|null }[] }} Series */
/**
 * @typedef {object} Summary
 * @property {number} total
 * @property {number} daysWithEntry
 * @property {number} daysWithAny Tage mit mindestens einer Handlung
 * @property {number} countDays Tage mit notierter Anzahl
 * @property {number|null} avgCount
 * @property {{ id: string, name: string, tenIs: 'good'|'burden', avg: number, min: number, max: number, n: number }[]} scales
 * @property {{ id: string, name: string, days: number, avgResist: number|null }[]} helpers
 * @property {{ id: string, name: string, total: number }[]} perCompulsion
 */

/** Ab so vielen Tagen Wochenwerte. */
const WEEKLY_FROM_DAYS = 32

/** @param {number[]} values */
export const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length

/** @param {State} state @param {Filter} filter */
export function entriesIn(state, { compulsionId, range }) {
  return state.entries.filter((e) => e.date >= range.from && e.date <= range.to && (compulsionId === null || e.compulsionId === compulsionId))
}

/** @param {Entry} entry @param {string} measure */
const valueOf = (entry, measure) => (measure === 'count' ? entry.count : entry.ratings[measure] ?? null)

/** @param {Entry[]} entries @param {(e: Entry) => string} key @param {string} measure */
function group(entries, key, measure) {
  /** @type {Map<string, number[]>} */
  const groups = new Map()
  for (const entry of entries) {
    const value = valueOf(entry, measure)
    if (value === null) continue
    const k = key(entry)
    groups.set(k, [...(groups.get(k) ?? []), value])
  }
  /** Anzahl als Summe, Skala als Mittel. @param {number[]} v */
  const combine = (v) => (measure === 'count' ? v.reduce((a, b) => a + b, 0) : mean(v))
  return new Map([...groups].map(([k, v]) => [k, combine(v)]))
}

/** Anzahl je Tag summiert, Skala je Tag gemittelt. @param {State} state @param {Filter} filter @param {string} measure */
export function dailyValues(state, filter, measure) {
  return group(entriesIn(state, filter), (e) => e.date, measure)
}

/** @param {State} state @param {Filter} filter @param {string} measure @returns {Series} */
export function series(state, filter, measure) {
  const { from, to } = filter.range
  const days = daysBetween(from, to) + 1
  const weekly = days >= WEEKLY_FROM_DAYS
  /** Ein Wochenpunkt trägt den Montag, frühestens den Anfang. @param {string} date */
  const bucketOf = (date) => {
    if (!weekly) return date
    const monday = weekStart(date)
    return monday < from ? from : monday
  }
  const values = group(entriesIn(state, filter), (e) => bucketOf(e.date), measure)
  const dates = [...new Set(Array.from({ length: Math.max(days, 0) }, (_, i) => bucketOf(addDays(from, i))))]
  return { bucket: weekly ? 'week' : 'day', points: dates.map((date) => ({ date, value: values.get(date) ?? null })) }
}

/** @param {State} state @param {Filter} filter @returns {Summary} */
export function summarize(state, filter) {
  const entries = entriesIn(state, filter)
  const perDay = dailyValues(state, filter, 'count')
  const total = [...perDay.values()].reduce((a, b) => a + b, 0)

  const scales = [...state.scales].sort((a, b) => a.order - b.order).flatMap(({ id, name, tenIs }) => {
    const values = entries.flatMap((e) => e.ratings[id] ?? [])
    if (values.length === 0) return []
    return [{ id, name, tenIs, avg: mean(values), min: Math.min(...values), max: Math.max(...values), n: values.length }]
  })

  const helpers = state.helpers
    .map(({ id, name }) => {
      const used = entries.filter((e) => e.helperIds.includes(id))
      const resist = [...group(used, (e) => e.date, 'resist').values()]
      return { id, name, days: new Set(used.map((e) => e.date)).size, avgResist: resist.length >= 3 ? mean(resist) : null }
    })
    .filter((h) => h.days > 0)
    // Stabil: bei Gleichstand bleibt die Reihenfolge der Liste.
    .sort((a, b) => b.days - a.days)

  const perCompulsion = [...state.compulsions]
    .sort((a, b) => a.order - b.order)
    .filter((c) => entries.some((e) => e.compulsionId === c.id))
    .map(({ id, name }) => ({ id, name, total: entries.reduce((sum, e) => sum + (e.compulsionId === id ? e.count ?? 0 : 0), 0) }))

  return {
    total,
    daysWithEntry: new Set(entries.map((e) => e.date)).size,
    daysWithAny: [...perDay.values()].filter((v) => v > 0).length,
    countDays: perDay.size,
    avgCount: perDay.size ? total / perDay.size : null,
    scales,
    helpers,
    perCompulsion,
  }
}
