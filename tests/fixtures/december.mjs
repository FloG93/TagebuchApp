/** Erfundene Beispieldaten aus den Bildern: Dezember 2026. */
import { createState } from '../../src/core/model.js'

/** @type {[number, number, number | null, number | null][]} [Tag, Anzahl, Leidensdruck, Standhalten] */
const CHECKING = [
  [1, 6, 8, 3], [2, 5, 7, 3], [4, 6, 8, 2], [5, 4, 7, 4], [7, 5, 7, 4], [8, 4, 6, 5], [9, 3, 6, 5], [11, 5, 7, 4], [12, 3, 5, 6], [14, 4, 6, 5],
  [15, 2, 5, 7], [16, 3, 5, 6], [18, 2, 4, 7], [19, 0, null, null], [21, 3, 5, 7], [22, 2, 4, 7], [24, 1, 3, 8], [26, 2, 4, 7], [28, 1, 3, 8], [30, 2, 4, 8],
]
const WAIT_DAYS = [15, 18, 21, 22, 24, 26, 28, 30]
const BREATHE_DAYS = [5, 8]

/** @param {number} day */
export const december = (day) => `2026-12-${String(day).padStart(2, '0')}`

/** @returns {import('../../src/core/model.js').State} */
export function decemberState() {
  const state = createState()
  state.compulsions = [
    { id: 'k', name: 'Kontrollieren', tagline: 'Herd, Tür, Fenster', description: 'Vor dem Losgehen sehe ich mehrmals nach.', color: 'mint', order: 0, archived: false },
    { id: 'o', name: 'Ordnen', tagline: 'Dinge ausrichten', description: '', color: 'lilac', order: 1, archived: false },
  ]
  state.entries = CHECKING.map(([day, count, distress, resist]) => ({
    date: december(day),
    compulsionId: 'k',
    count,
    ratings: /** @type {Record<string, number>} */ ({ ...(distress === null ? {} : { distress }), ...(resist === null ? {} : { resist }) }),
    helperIds: [...(WAIT_DAYS.includes(day) ? ['h1'] : []), ...(BREATHE_DAYS.includes(day) ? ['h2'] : [])],
    note: '',
  }))
  for (const day of [2, 19]) {
    state.entries.push({ date: december(day), compulsionId: 'o', count: 1, ratings: {}, helperIds: [], note: '' })
  }
  return state
}
