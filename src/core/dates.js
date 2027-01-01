/**
 * Kalendertage als Text `YYYY-MM-DD` in Ortszeit. Gerechnet wird über
 * `Date.UTC`, das kennt keine Sommerzeit-Sprünge.
 */

/** @typedef {{ from: string, to: string }} Range */

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
export const MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

/** @param {number} n */
const two = (n) => String(n).padStart(2, '0')

/** @param {string} iso */
const toUTC = (iso) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))

/** @param {number} ms */
const fromUTC = (ms) => new Date(ms).toISOString().slice(0, 10)

/** @param {unknown} value */
export function isValidDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && fromUTC(toUTC(value)) === value
}

/** Heute nach der Uhr des Handys. @param {Date} [now] */
export function todayISO(now = new Date()) {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

/** @param {string} iso @param {number} n */
export function addDays(iso, n) {
  return fromUTC(toUTC(iso) + n * 86_400_000)
}

/** Tage von `a` bis `b`. @param {string} a @param {string} b */
export function daysBetween(a, b) {
  return Math.round((toUTC(b) - toUTC(a)) / 86_400_000)
}

/** 0 = Montag. @param {string} iso */
const weekday = (iso) => (new Date(toUTC(iso)).getUTCDay() + 6) % 7

/** Montag der Woche. @param {string} iso */
export function weekStart(iso) {
  return addDays(iso, -weekday(iso))
}

/** Letzter Tag des Monats `YYYY-MM`. @param {string} month */
export function monthEnd(month) {
  return fromUTC(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0))
}

/** @param {string} month `YYYY-MM` @param {number} n */
export function addMonths(month, n) {
  return fromUTC(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1)).slice(0, 7)
}

/**
 * Wochen ab Montag, Tage außerhalb des Monats sind `null`.
 * @param {string} month `YYYY-MM`
 * @returns {(string | null)[][]}
 */
export function monthGrid(month) {
  const first = `${month}-01`
  const days = daysBetween(first, monthEnd(month)) + 1
  /** @type {(string | null)[]} */
  const cells = Array(weekday(first)).fill(null)
  for (let i = 0; i < days; i += 1) cells.push(addDays(first, i))
  while (cells.length % 7 !== 0) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7))
}

/**
 * Teilt nach Kalendertagen; bei ungerader Zahl ist die erste Hälfte länger.
 * @param {Range} range
 * @returns {[Range, Range]}
 */
export function halves({ from, to }) {
  const first = Math.ceil((daysBetween(from, to) + 1) / 2)
  return [{ from, to: addDays(from, first - 1) }, { from: addDays(from, first), to }]
}

/**
 * Zeitraum zu einer Auswahl; er endet nie nach heute.
 * @param {'7' | '30' | '90' | `month:${string}`} preset
 * @param {string} today
 * @returns {Range}
 */
export function rangeOf(preset, today) {
  if (preset.startsWith('month:')) {
    const month = preset.slice(6)
    const end = monthEnd(month)
    return { from: `${month}-01`, to: end < today ? end : today }
  }
  return { from: addDays(today, 1 - Number(preset)), to: today }
}

/** „Di, 15. Dezember“ @param {string} iso */
export function formatDay(iso) {
  const day = Number(iso.slice(8, 10))
  return `${WEEKDAYS[new Date(toUTC(iso)).getUTCDay()]}, ${day}. ${MONTHS[Number(iso.slice(5, 7)) - 1]}`
}

/** „Dezember 2026“ @param {string} month `YYYY-MM` */
export function formatMonth(month) {
  return `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`
}

/** „1. bis 31. Dezember 2026“ @param {Range} range */
export function formatRange({ from, to }) {
  /** @param {string} iso */
  const day = (iso) => `${Number(iso.slice(8, 10))}.`
  /** @param {string} iso */
  const full = (iso) => `${day(iso)} ${formatMonth(iso.slice(0, 7))}`
  if (from === to) return full(to)
  return from.slice(0, 7) === to.slice(0, 7) ? `${day(from)} bis ${full(to)}` : `${full(from)} bis ${full(to)}`
}
