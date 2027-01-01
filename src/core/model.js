/**
 * Datenmodell. Jede Änderung liefert einen neuen Zustand und lässt den alten
 * unberührt. `ModelError`-Texte werden so angezeigt.
 */
import { isValidDate } from './dates.js'

/** @typedef {'mint'|'peach'|'lilac'|'yellow'|'sky'|'rose'} Color */
/** @typedef {{ id: string, name: string, tagline: string, description: string, color: Color, order: number, archived: boolean }} Compulsion */
/** @typedef {{ id: string, name: string, tenIs: 'good'|'burden', active: boolean, builtin: boolean, order: number }} Scale */
/** @typedef {{ id: string, name: string, archived: boolean }} Helper */
/** @typedef {{ date: string, compulsionId: string, count: number|null, ratings: Record<string, number>, helperIds: string[], note: string }} Entry */
/** @typedef {{ lock: boolean, reminderTime: string|null, lastBackupAt: string|null, backupHintAt: string|null }} Settings */
/** @typedef {{ version: 1, compulsions: Compulsion[], scales: Scale[], helpers: Helper[], entries: Entry[], settings: Settings }} State */
/** @typedef {{ name: string, tagline: string, description: string, color: Color }} CompulsionInput */
/** @typedef {{ count?: number|null, ratings?: Record<string, number|null>, helperIds?: string[], note?: string }} EntryPatch */

/** Reihenfolge auf Farbfehlsichtigkeit geprüft. @type {readonly Color[]} */
export const COLORS = ['mint', 'peach', 'lilac', 'yellow', 'sky', 'rose']

export const LIMITS = { name: 40, tagline: 60, description: 1000, note: 1000, count: 999, activeScales: 8 }

/** @type {{ name: string, tenIs: 'good'|'burden' }[]} */
export const SCALE_SUGGESTIONS = ['Stärke des Drangs', 'Anspannung', 'Einschränkung im Alltag', 'Erschöpfung'].map((name) => ({ name, tenIs: 'burden' }))

export class ModelError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message)
    this.name = 'ModelError'
  }
}

export class InvalidDataError extends Error {
  constructor(detail = '') {
    super(`Die Daten sind beschädigt${detail ? ` (${detail})` : ''}.`)
    this.name = 'InvalidDataError'
  }
}

export class NewerVersionError extends Error {
  constructor() {
    super('Diese Daten stammen aus einer neueren Version der App.')
    this.name = 'NewerVersionError'
  }
}

const newId = () => crypto.randomUUID()

/** @returns {State} */
export function createState() {
  return {
    version: 1,
    compulsions: [],
    scales: [
      { id: 'distress', name: 'Leidensdruck', tenIs: 'burden', active: true, builtin: true, order: 0 },
      { id: 'resist', name: 'Standhalten', tenIs: 'good', active: true, builtin: true, order: 1 },
    ],
    helpers: ['Kurz abwarten', 'Atmen', 'Rausgehen'].map((name, i) => ({ id: `h${i + 1}`, name, archived: false })),
    entries: [],
    settings: { lock: false, reminderTime: null, lastBackupAt: null, backupHintAt: null },
  }
}

/** @param {{ order: number }[]} list */
const nextOrder = (list) => list.reduce((max, item) => Math.max(max, item.order + 1), 0)

/** Erste noch nicht benutzte Farbe, danach reihum. @param {State} state @returns {Color} */
export function nextColor(state) {
  const used = new Set(state.compulsions.map((c) => c.color))
  return COLORS.find((c) => !used.has(c)) ?? /** @type {Color} */ (COLORS[state.compulsions.length % COLORS.length])
}

/**
 * @param {string} text
 * @param {number} limit
 * @param {string} what
 */
function limited(text, limit, what) {
  if (text.length > limit) throw new ModelError(`${what} darf höchstens ${limit} Zeichen haben.`)
  return text
}

/** @param {string} name */
function cleanName(name) {
  const trimmed = name.trim()
  if (!trimmed) throw new ModelError('Bitte einen Namen eingeben.')
  return limited(trimmed, LIMITS.name, 'Der Name')
}

/** @param {CompulsionInput} input */
const cleanCompulsion = (input) => ({
  name: cleanName(input.name),
  tagline: limited(input.tagline.trim(), LIMITS.tagline, 'Die Kurzzeile'),
  description: limited(input.description.trim(), LIMITS.description, 'Die Beschreibung'),
  color: input.color,
})

/** @template {{ id: string }} T @param {T[]} list @param {string} id */
function byId(list, id) {
  const found = list.find((item) => item.id === id)
  if (!found) throw new ModelError('Das gibt es nicht mehr.')
  return found
}

/** @template {{ id: string }} T @param {T[]} list @param {T} next */
const replaced = (list, next) => list.map((item) => (item.id === next.id ? next : item))

/** @param {State} state @param {CompulsionInput} input @returns {State} */
export function addCompulsion(state, input) {
  const compulsion = { id: newId(), ...cleanCompulsion(input), order: nextOrder(state.compulsions), archived: false }
  return { ...state, compulsions: [...state.compulsions, compulsion] }
}

/** @param {State} state @param {string} id @param {Partial<CompulsionInput> & { archived?: boolean }} patch @returns {State} */
export function updateCompulsion(state, id, patch) {
  const old = byId(state.compulsions, id)
  const next = { ...old, ...cleanCompulsion({ ...old, ...patch }), archived: patch.archived ?? old.archived }
  return { ...state, compulsions: replaced(state.compulsions, next) }
}

/** Tauscht mit dem nächsten nicht archivierten Nachbarn. @param {State} state @param {string} id @param {-1|1} direction @returns {State} */
export function moveCompulsion(state, id, direction) {
  const self = byId(state.compulsions, id)
  const visible = state.compulsions.filter((c) => !c.archived || c.id === id).sort((a, b) => a.order - b.order)
  const other = visible[visible.findIndex((c) => c.id === id) + direction]
  if (!other) return state
  return { ...state, compulsions: replaced(replaced(state.compulsions, { ...self, order: other.order }), { ...other, order: self.order }) }
}

/** @param {State} state @param {string} id @returns {State} */
export function deleteCompulsion(state, id) {
  byId(state.compulsions, id)
  return {
    ...state,
    compulsions: state.compulsions.filter((c) => c.id !== id),
    entries: state.entries.filter((e) => e.compulsionId !== id),
  }
}

/** Neueste zuerst. @param {State} state @param {string} compulsionId */
export function entriesOf(state, compulsionId) {
  return state.entries.filter((e) => e.compulsionId === compulsionId).sort((a, b) => b.date.localeCompare(a.date))
}

/** @param {State} state @param {string} date @param {string} compulsionId @returns {Entry | null} */
export function getEntry(state, date, compulsionId) {
  return state.entries.find((e) => e.date === date && e.compulsionId === compulsionId) ?? null
}

/** @param {Entry} e */
const isEmpty = (e) => e.count === null && Object.keys(e.ratings).length === 0 && e.helperIds.length === 0 && e.note.trim() === ''

/** @param {unknown} v */
const isCount = (v) => v === null || (Number.isInteger(v) && /** @type {number} */ (v) >= 0 && /** @type {number} */ (v) <= LIMITS.count)
/** @param {unknown} v */
const isRating = (v) => Number.isInteger(v) && /** @type {number} */ (v) >= 1 && /** @type {number} */ (v) <= 10

/**
 * Ändert die genannten Felder. Eine Bewertung `null` leert die Skala. Ein
 * völlig leerer Eintrag verschwindet.
 * @param {State} state @param {string} date @param {string} compulsionId @param {EntryPatch} patch
 * @returns {State}
 */
export function setEntry(state, date, compulsionId, patch) {
  if (!isValidDate(date)) throw new ModelError('Diesen Tag gibt es nicht.')
  byId(state.compulsions, compulsionId)
  const old = getEntry(state, date, compulsionId) ?? { date, compulsionId, count: null, ratings: {}, helperIds: [], note: '' }

  const count = patch.count === undefined ? old.count : patch.count
  if (!isCount(count)) throw new ModelError(`Bitte 0 bis ${LIMITS.count}`)

  const ratings = { ...old.ratings }
  for (const [scaleId, value] of Object.entries(patch.ratings ?? {})) {
    byId(state.scales, scaleId)
    if (value === null) delete ratings[scaleId]
    else if (isRating(value)) ratings[scaleId] = value
    else throw new ModelError('Bitte 1 bis 10')
  }

  const helperIds = patch.helperIds ? [...new Set(patch.helperIds)] : old.helperIds
  for (const id of helperIds) byId(state.helpers, id)
  const note = limited(patch.note ?? old.note, LIMITS.note, 'Die Notiz')

  const next = { date, compulsionId, count, ratings, helperIds, note }
  const rest = state.entries.filter((e) => e.date !== date || e.compulsionId !== compulsionId)
  return { ...state, entries: isEmpty(next) ? rest : [...rest, next] }
}

/** @param {State} state @param {string} date @param {string} compulsionId @returns {State} */
export function deleteEntry(state, date, compulsionId) {
  return { ...state, entries: state.entries.filter((e) => e.date !== date || e.compulsionId !== compulsionId) }
}

/** − und + am Zähler. Die 0 entsteht nur über „Kein Zwang“. @param {number|null} count @param {-1|1} direction */
export function stepCount(count, direction) {
  if (count === null) return direction === 1 ? 1 : null
  if (direction === 1) return Math.min(count + 1, LIMITS.count)
  return count <= 1 ? null : count - 1
}

/** Getippte Anzahl; leer ist `null`, ungültig `undefined`. @param {string} text @returns {number | null | undefined} */
export function parseCount(text) {
  const trimmed = text.trim()
  if (trimmed === '') return null
  if (!/^\d+$/.test(trimmed)) return undefined
  const n = Number(trimmed)
  return n <= LIMITS.count ? n : undefined
}

/** @param {string} a @param {string} b */
const sameName = (a, b) => a.trim().toLocaleLowerCase('de') === b.trim().toLocaleLowerCase('de')

/** @param {{ id: string, name: string }[]} list @param {string} name @param {string} [ownId] @param {string} [hint] */
function uniqueName(list, name, ownId, hint = '') {
  const clean = cleanName(name)
  if (list.some((item) => item.id !== ownId && sameName(item.name, clean))) throw new ModelError(`„${clean}“ gibt es schon.${hint}`)
  return clean
}

const SCALE_HINT = ' Ausgeschaltete Skalen findest du in den Einstellungen.'

/** @param {Scale[]} scales */
function limitActive(scales) {
  if (scales.filter((s) => s.active).length > LIMITS.activeScales) {
    throw new ModelError(`Mehr als ${LIMITS.activeScales} Skalen auf einmal wären zu viel. Schalte zuerst eine andere aus.`)
  }
}

/** @param {unknown} tenIs */
const isTenIs = (tenIs) => tenIs === 'good' || tenIs === 'burden'

/** @param {State} state @param {{ name: string, tenIs: 'good'|'burden' }} input @returns {State} */
export function addScale(state, { name, tenIs }) {
  const clean = uniqueName(state.scales, name, undefined, SCALE_HINT)
  if (!isTenIs(tenIs)) throw new ModelError('Bitte wähle, was eine 10 bedeutet.')
  const scales = [...state.scales, { id: newId(), name: clean, tenIs, active: true, builtin: false, order: nextOrder(state.scales) }]
  limitActive(scales)
  return { ...state, scales }
}

/** @param {State} state @param {string} id */
export function scaleHasValues(state, id) {
  return state.entries.some((e) => e.ratings[id] !== undefined)
}

/** @param {State} state @param {string} id @param {{ name?: string, tenIs?: 'good'|'burden', active?: boolean }} patch @returns {State} */
export function updateScale(state, id, patch) {
  const old = byId(state.scales, id)
  const next = { ...old }
  if (patch.name !== undefined) next.name = uniqueName(state.scales, patch.name, id, SCALE_HINT)
  if (patch.tenIs !== undefined && patch.tenIs !== old.tenIs) {
    if (old.builtin || scaleHasValues(state, id)) throw new ModelError('Was eine 10 bedeutet, lässt sich nicht mehr ändern, weil es schon Werte gibt.')
    next.tenIs = patch.tenIs
  }
  if (patch.active !== undefined) next.active = patch.active
  const scales = replaced(state.scales, next)
  limitActive(scales)
  return { ...state, scales }
}

/** @param {State} state @param {Entry[]} entries @returns {State} */
const withEntries = (state, entries) => ({ ...state, entries: entries.filter((e) => !isEmpty(e)) })

/** Löscht eine eigene Skala samt ihren Werten. @param {State} state @param {string} id @returns {State} */
export function deleteScale(state, id) {
  if (byId(state.scales, id).builtin) throw new ModelError('Diese Skala lässt sich nur ausschalten.')
  const entries = state.entries.map((e) => {
    if (e.ratings[id] === undefined) return e
    const ratings = { ...e.ratings }
    delete ratings[id]
    return { ...e, ratings }
  })
  return withEntries({ ...state, scales: state.scales.filter((s) => s.id !== id) }, entries)
}

/** @param {State} state @param {string} name @returns {State} */
export function addHelper(state, name) {
  return { ...state, helpers: [...state.helpers, { id: newId(), name: uniqueName(state.helpers, name), archived: false }] }
}

/** @param {State} state @param {string} id @param {{ name?: string, archived?: boolean }} patch @returns {State} */
export function updateHelper(state, id, patch) {
  const old = byId(state.helpers, id)
  const name = patch.name === undefined ? old.name : uniqueName(state.helpers, patch.name, id)
  return { ...state, helpers: replaced(state.helpers, { ...old, name, archived: patch.archived ?? old.archived }) }
}

/** Löscht eine Hilfe samt allen Nennungen. @param {State} state @param {string} id @returns {State} */
export function deleteHelper(state, id) {
  byId(state.helpers, id)
  const entries = state.entries.map((e) => (e.helperIds.includes(id) ? { ...e, helperIds: e.helperIds.filter((h) => h !== id) } : e))
  return withEntries({ ...state, helpers: state.helpers.filter((h) => h.id !== id) }, entries)
}

// ---- Gelesene Daten prüfen -------------------------------------------------

/** @param {unknown} ok @param {string} detail */
function check(ok, detail) {
  if (!ok) throw new InvalidDataError(detail)
}

/** @param {unknown} v @returns {v is Record<string, unknown>} */
const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
/** @param {unknown} v @returns {v is string} */
const isText = (v) => typeof v === 'string'
/** @param {unknown} v */
const isFlag = (v) => typeof v === 'boolean'
/** @param {unknown} v */
const isTextOrNull = (v) => v === null || isText(v)

/** @param {unknown} list @param {string} what @returns {Record<string, unknown>[]} */
function records(list, what) {
  check(Array.isArray(list) && list.every(isObject), what)
  return /** @type {Record<string, unknown>[]} */ (list)
}

/** @param {Record<string, unknown>[]} list @param {string} what */
function uniqueIds(list, what) {
  check(list.every((x) => isText(x['id']) && x['id'] !== ''), `${what} ohne Kennung`)
  const ids = new Set(list.map((x) => x['id']))
  check(ids.size === list.length, `${what} doppelt`)
  return /** @type {Set<unknown>} */ (ids)
}

/**
 * Prüft gelesene Daten und übernimmt nur die bekannten Felder. Längen werden
 * bewusst nicht geprüft: daran soll niemand seine Einträge verlieren.
 * @param {unknown} value
 * @returns {State}
 */
export function parseState(value) {
  if (!isObject(value)) throw new InvalidDataError('kein Datenstand')
  const version = value['version']
  if (typeof version === 'number' && version > 1) throw new NewerVersionError()
  check(version === 1, 'Version')

  const compulsions = records(value['compulsions'], 'Bereiche').map((c) => {
    check(isText(c['name']) && isText(c['tagline']) && isText(c['description']) && COLORS.includes(/** @type {Color} */ (c['color'])) && Number.isFinite(c['order']) && isFlag(c['archived']), 'Bereich')
    const { id, name, tagline, description, color, order, archived } = /** @type {Compulsion} */ (/** @type {unknown} */ (c))
    return { id, name, tagline, description, color, order, archived }
  })
  const compulsionIds = uniqueIds(compulsions, 'Bereich')

  const scales = records(value['scales'], 'Skalen').map((s) => {
    check(isText(s['name']) && isTenIs(s['tenIs']) && isFlag(s['active']) && isFlag(s['builtin']) && Number.isFinite(s['order']), 'Skala')
    const { id, name, tenIs, active, builtin, order } = /** @type {Scale} */ (/** @type {unknown} */ (s))
    return { id, name, tenIs, active, builtin, order }
  })
  const scaleIds = uniqueIds(scales, 'Skala')

  const helpers = records(value['helpers'], 'Hilfen').map((h) => {
    check(isText(h['name']) && isFlag(h['archived']), 'Hilfe')
    const { id, name, archived } = /** @type {Helper} */ (/** @type {unknown} */ (h))
    return { id, name, archived }
  })
  const helperIds = uniqueIds(helpers, 'Hilfe')

  const seen = new Set()
  const entries = records(value['entries'], 'Einträge').map((e) => {
    const ratings = e['ratings']
    const used = e['helperIds']
    check(isValidDate(e['date']) && compulsionIds.has(e['compulsionId']) && isCount(e['count']) && isText(e['note']), 'Eintrag')
    check(isObject(ratings) && Object.entries(/** @type {object} */ (ratings)).every(([id, v]) => scaleIds.has(id) && isRating(v)), 'Bewertung')
    check(Array.isArray(used) && used.every((id) => helperIds.has(id)), 'Hilfe im Eintrag')
    const { date, compulsionId, count, note } = /** @type {Entry} */ (/** @type {unknown} */ (e))
    const key = `${date} ${compulsionId}`
    check(!seen.has(key), 'Eintrag doppelt')
    seen.add(key)
    return { date, compulsionId, count, ratings: { .../** @type {Record<string, number>} */ (ratings) }, helperIds: [.../** @type {string[]} */ (used)], note }
  })

  const settings = value['settings']
  if (!isObject(settings)) throw new InvalidDataError('Einstellungen')
  check(isFlag(settings['lock']) && isTextOrNull(settings['reminderTime']) && isTextOrNull(settings['lastBackupAt']) && isTextOrNull(settings['backupHintAt']), 'Einstellungen')
  const { lock, reminderTime, lastBackupAt, backupHintAt } = /** @type {Settings} */ (/** @type {unknown} */ (settings))

  return { version: 1, compulsions, scales, helpers, entries, settings: { lock, reminderTime, lastBackupAt, backupHintAt } }
}
