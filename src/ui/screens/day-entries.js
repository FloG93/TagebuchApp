/** Welche Bereiche zu einem Tag gehören, und wie ein Eintrag benannt wird. */
import { getEntry } from '../../core/model.js'
import { formatTimes } from '../../core/format.js'

/** @typedef {import('../../core/model.js').State} State */
/** @typedef {{ compulsion: import('../../core/model.js').Compulsion, entry: import('../../core/model.js').Entry | null }} DayEntry */

/**
 * Alle nicht archivierten Bereiche, dazu archivierte mit Eintrag an diesem Tag.
 * @param {State} state @param {string} date @returns {DayEntry[]}
 */
export function dayEntries(state, date) {
  return [...state.compulsions]
    .sort((a, b) => a.order - b.order)
    .map((compulsion) => ({ compulsion, entry: getEntry(state, date, compulsion.id) }))
    .filter((x) => !x.compulsion.archived || x.entry)
}

/** Anzahl eines Eintrags als Text. @param {number | null} count */
export const countText = (count) => (count === null ? 'notiert' : count === 0 ? 'kein Zwang' : formatTimes(count))

/** @param {DayEntry} x */
export const entryText = ({ compulsion, entry }) => `${compulsion.name}: ${countText(entry?.count ?? null)}`
