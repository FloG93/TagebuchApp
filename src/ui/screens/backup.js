/** Sicherung erstellen und einspielen, alles löschen. */
import { createBackup, NotABackupError, readBackup, withImported } from '../../core/backup.js'
import { bytesToBase64, WrongPasswordError } from '../../core/crypto.js'
import { InvalidDataError, NewerVersionError } from '../../core/model.js'
import { el, field, once, openSheet } from '../dom.js'
import { HOME } from '../router.js'
import { confirmSheet } from './confirm-sheet.js'

/** @typedef {import('../app.js').App} App */
/** @typedef {import('../../core/model.js').State} State */

const MIN_PASSWORD = 8

const passwordInput = (autocomplete = 'new-password') => el('input', { type: 'password', autocomplete })

/** @param {number} n @param {string} one @param {string} many */
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

/**
 * Datei wählen, Passwort, Rückfrage, ersetzen.
 * @param {App} app
 * @param {(next: State) => Promise<void>} replace
 */
export function restoreForm(app, replace) {
  // Ohne `accept`: Android graut sonst passende Dateien aus.
  const file = el('input', { type: 'file' })
  const password = passwordInput('current-password')
  const error = el('p', { class: 'error', role: 'alert' })

  const openFile = once(async () => {
    error.textContent = ''
    const chosen = file.files?.[0]
    if (!chosen) {
      error.textContent = 'Bitte wähle zuerst die Sicherungsdatei.'
      return
    }
    try {
      const imported = await readBackup(await chosen.text(), password.value)
      confirmSheet({
        title: 'Alles ersetzen?',
        text: `Die Sicherung enthält ${plural(imported.compulsions.length, 'Bereich', 'Bereiche')}, ${plural(imported.entries.length, 'Eintrag', 'Einträge')}. Sie ersetzt alles, was jetzt in der App steht.`,
        confirm: 'Ersetzen',
        run: () => replace(withImported(app.session.state, imported)),
      })
    } catch (e) {
      const known = [NotABackupError, WrongPasswordError, NewerVersionError, InvalidDataError]
      error.textContent = e instanceof Error && known.some((type) => e instanceof type) ? e.message : 'Die Datei ließ sich nicht lesen.'
    }
  })

  return el('form', { class: 'stack', onsubmit: (/** @type {Event} */ event) => {
    event.preventDefault()
    void openFile()
  } },
    field('Sicherungsdatei', file),
    field('Passwort der Sicherung', password),
    error,
    el('button', { type: 'submit', class: 'button ghost' }, 'Sicherung öffnen'))
}

/** @param {App} app */
export function restoreSheet(app, /** @type {(next: State) => Promise<void>} */ replace) {
  openSheet(el('div', { class: 'stack' }, el('h2', {}, 'Sicherung einspielen'), restoreForm(app, replace)))
}

/** @param {App} app */
export function backupSection(app) {
  const first = passwordInput()
  const second = passwordInput()
  const status = el('p', { class: 'muted', role: 'status' })
  const error = el('p', { class: 'error', role: 'alert' })

  const share = once(async () => {
    error.textContent = ''
    status.textContent = ''
    if (first.value.length < MIN_PASSWORD) {
      error.textContent = `Das Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.`
      return
    }
    if (first.value !== second.value) {
      error.textContent = 'Die Passwörter sind nicht gleich.'
      return
    }
    status.textContent = 'Einen Moment …'
    try {
      const { name, text } = await createBackup(app.session.state, first.value, new Date())
      const result = await app.platform.shareFile({ name, mime: 'application/json', base64: bytesToBase64(new TextEncoder().encode(text)) })
      if (result !== 'shared') {
        status.textContent = ''
        return
      }
      const { state } = app.session
      await app.session.commit({ ...state, settings: { ...state.settings, lastBackupAt: app.today() } }, { label: 'Sicherung', undoable: false })
      first.value = ''
      second.value = ''
      status.textContent = 'Sicherung weitergegeben. Bewahre sie an einem sicheren Ort auf.'
    } catch {
      status.textContent = ''
      error.textContent = 'Das Teilen hat nicht geklappt.'
    }
  })

  return [
    el('form', { class: 'card stack', onsubmit: (/** @type {Event} */ event) => {
      event.preventDefault()
      void share()
    } },
      el('h2', {}, 'Sicherung erstellen'),
      el('p', {}, 'Ohne dieses Passwort lässt sich die Sicherung nicht öffnen. Niemand kann es zurücksetzen.'),
      el('p', { class: 'muted' }, `mindestens ${MIN_PASSWORD} Zeichen`),
      field('Passwort', first),
      field('Passwort wiederholen', second),
      error,
      status,
      el('button', { type: 'submit', class: 'button primary' }, 'Sicherung teilen')),
    el('section', { class: 'card stack' },
      el('h2', {}, 'Sicherung einspielen'),
      restoreForm(app, async (next) => {
        await app.session.commit(next, { label: 'Sicherung eingespielt' })
        app.go(HOME, { replace: true })
        app.notifyDeleted('Sicherung eingespielt')
      })),
  ]
}

const WORD = 'LÖSCHEN'

/** @param {App} app */
export function wipeSection(app) {
  const input = el('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters' })
  const go = el('button', { type: 'button', class: 'button primary', disabled: true, onclick: once(async () => {
    if (input.value.trim() !== WORD) return
    await app.session.wipe()
    await app.platform.cleanExports()
    await app.platform.setReminder(null)
    app.settingsChanged()
    app.go(HOME, { replace: true })
  }, { keep: true }) }, 'Alles endgültig löschen')
  input.addEventListener('input', () => { go.disabled = input.value.trim() !== WORD })
  return [
    el('p', {}, 'Alle Bereiche, Einträge, Skalen, Hilfen und Einstellungen werden gelöscht, auch die Zwischenstände. Das lässt sich nicht zurücknehmen. Bereits geteilte Sicherungen und PDFs bleiben, wo du sie abgelegt hast.'),
    field(`Zum Bestätigen ${WORD} eintippen`, input),
    go,
  ]
}
