/** Verschlüsselte Sicherungsdatei. */
import { decryptJson, encryptJson, WrongPasswordError } from './crypto.js'
import { daysBetween, todayISO } from './dates.js'
import { NewerVersionError, parseState } from './model.js'

/** @typedef {import('./model.js').State} State */

/** Grenzen für die Rundenzahl: darunter unsicher, darüber fröre die App ein. */
const ITERATIONS = { min: 100_000, max: 5_000_000 }
const HINT_AFTER_DAYS = 30

export class NotABackupError extends Error {
  constructor() {
    super('Diese Datei ist keine Sicherung vom Tagebuch.')
    this.name = 'NotABackupError'
  }
}

/** @param {State} state @param {string} password @param {Date} now */
export async function createBackup(state, password, now) {
  return { name: `tagebuch-sicherung-${todayISO(now)}.json`, text: JSON.stringify(await encryptJson(state, password)) }
}

/** @param {unknown} v */
const isBase64 = (v) => typeof v === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(v)

/** @param {string} text */
function readEnvelope(text) {
  let box
  try {
    box = JSON.parse(text)
  } catch {
    throw new NotABackupError()
  }
  if (box?.format !== 'tagebuch-sicherung') throw new NotABackupError()
  if (box.version > 1) throw new NewerVersionError()
  const iterations = box.kdf?.iterations
  if (!Number.isInteger(iterations) || iterations < ITERATIONS.min || iterations > ITERATIONS.max) throw new NotABackupError()
  if (!isBase64(box.kdf.salt) || !isBase64(box.cipher?.iv) || !isBase64(box.data)) throw new NotABackupError()
  return /** @type {import('./crypto.js').Envelope} */ (box)
}

/** @param {string} text @param {string} password @returns {Promise<State>} */
export async function readBackup(text, password) {
  const box = readEnvelope(text)
  let value
  try {
    value = await decryptJson(box, password)
  } catch (error) {
    if (error instanceof WrongPasswordError) throw error
    throw new NotABackupError()
  }
  return parseState(value)
}

/** @param {State} state @param {string} today */
export function backupHintDue(state, today) {
  if (state.entries.length === 0) return false
  const { lastBackupAt, backupHintAt } = state.settings
  const since = lastBackupAt ?? state.entries.reduce((oldest, e) => (e.date < oldest ? e.date : oldest), today)
  if (daysBetween(since, today) < HINT_AFTER_DAYS) return false
  return backupHintAt === null || daysBetween(backupHintAt, today) >= HINT_AFTER_DAYS
}

/** Alles aus der Sicherung, Sperre und Erinnerung bleiben. @param {State} current @param {State} imported @returns {State} */
export function withImported(current, imported) {
  return { ...imported, settings: current.settings }
}
