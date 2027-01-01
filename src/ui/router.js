/** Adressen der Bildschirme. Unbekanntes führt zur Startseite. */
import { isValidDate } from '../core/dates.js'

/** @typedef {'compulsions'|'compulsion'|'compulsionForm'|'calendar'|'day'|'entry'|'insights'|'settings'} ScreenName */
/** @typedef {{ id?: string, month?: string, date?: string, tab?: string, section?: string }} Params */

export const HOME = '#/zwaenge'

/** @param {string} hash @returns {{ screen: ScreenName, params: Params }} */
export function parseRoute(hash) {
  const [area, a, b, rest] = hash.replace(/^#\/?/, '').split('/')
  const home = { screen: /** @type {ScreenName} */ ('compulsions'), params: {} }
  if (rest !== undefined) return home
  /** @param {ScreenName} screen @param {Params} [params] */
  const to = (screen, params = {}) => ({ screen, params })

  if (area === 'zwaenge') {
    if (a === undefined) return home
    if (b === undefined) return a === 'neu' ? to('compulsionForm') : to('compulsion', { id: a })
    return b === 'bearbeiten' ? to('compulsionForm', { id: a }) : home
  }
  if (area === 'kalender' && b === undefined) {
    if (a === undefined) return to('calendar')
    return /^\d{4}-(0[1-9]|1[0-2])$/.test(a) ? to('calendar', { month: a }) : home
  }
  if (area === 'tag' && a !== undefined && isValidDate(a)) {
    return b === undefined ? to('day', { date: a }) : to('entry', { date: a, id: b })
  }
  if (area === 'auswertung' && b === undefined && (a === 'zahlen' || a === 'lichtblicke')) return to('insights', { tab: a })
  if (area === 'einstellungen' && b === undefined) return to('settings', a === undefined ? {} : { section: a })
  return home
}
