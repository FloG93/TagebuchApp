/** App-Sperre, Erinnerung, Hilfe und „Über die App“. */
import biometricLicense from '../../../node_modules/@aparajita/capacitor-biometric-auth/LICENSE?raw'
import capacitorLicense from '../../../node_modules/@capacitor/core/LICENSE?raw'
import jspdfLicense from '../../../node_modules/jspdf/LICENSE?raw'
import hankenLicense from '../../fonts/LICENSE-HankenGrotesk?raw'
import notoLicense from '../../fonts/LICENSE-NotoSans?raw'
import lucideLicense from '../LICENSE-Lucide?raw'
import { el, once } from '../dom.js'
import { icon } from '../icons.js'

/** @typedef {import('../app.js').App} App */

const DEFAULT_TIME = '19:00'

/** @param {App} app @param {Partial<import('../../core/model.js').Settings>} patch */
async function saveSettings(app, patch) {
  const { state } = app.session
  await app.session.commit({ ...state, settings: { ...state.settings, ...patch } }, { label: 'Einstellung', undoable: false })
}

/** @param {string} label @param {boolean} on @param {() => unknown} toggle */
const switchRow = (label, on, toggle) => el('div', { class: 'card item' },
  el('strong', {}, label),
  el('button', { type: 'button', class: 'chip', role: 'switch', 'aria-checked': String(on), 'aria-label': label, onclick: once(toggle) },
    on ? icon('check', 18) : null, on ? 'An' : 'Aus'))

/** @param {App} app */
export function lockSection(app) {
  const on = app.session.state.settings.lock
  const error = el('p', { class: 'error', role: 'alert' })
  return [
    switchRow('App-Sperre', on, async () => {
      error.textContent = ''
      if (!on) {
        // Erst einmal erfolgreich entsperren, sonst sperrt man sich womöglich aus.
        const result = (await app.platform.lockAvailability()) === 'ok' ? await app.platform.unlock() : 'no-device-lock'
        if (result === 'no-device-lock') error.textContent = 'Richte zuerst eine Bildschirmsperre auf deinem Handy ein.'
        if (result !== 'ok') return
      }
      await saveSettings(app, { lock: !on })
      app.settingsChanged()
      app.render()
    }),
    error,
    el('p', {}, 'Nach 60 Sekunden im Hintergrund fragt die App nach Fingerabdruck, Gesicht oder Geräte-PIN. Das ist ein Sichtschutz.'),
    el('p', { class: 'muted' }, 'Solange die Sperre an ist, sind in der App keine Bildschirmfotos möglich.'),
  ]
}

/** @param {App} app */
export function reminderSection(app) {
  const { reminderTime } = app.session.state.settings
  const error = el('p', { class: 'error', role: 'alert' })
  const time = el('input', { type: 'time', value: reminderTime ?? DEFAULT_TIME })
  /** @param {string | null} value */
  const set = async (value) => {
    error.textContent = ''
    if ((await app.platform.setReminder(value)) === 'denied') {
      error.textContent = 'Android erlaubt der App gerade keine Benachrichtigungen. Du kannst das in den Handy-Einstellungen ändern.'
      if (reminderTime !== null) await saveSettings(app, { reminderTime: null })
      return false
    }
    await saveSettings(app, { reminderTime: value })
    return true
  }
  time.addEventListener('change', () => {
    if (app.session.state.settings.reminderTime !== null && time.value) void set(time.value)
  })
  return [
    switchRow('Erinnerung', reminderTime !== null, async () => {
      if (await set(reminderTime === null ? time.value || DEFAULT_TIME : null)) app.render()
    }),
    el('label', { class: 'field' }, el('span', { class: 'field-label' }, 'Uhrzeit'), time),
    error,
    el('p', { class: 'muted' }, 'Höchstens einmal am Tag, ungefähr zur gewählten Zeit: „Magst du kurz vorbeischauen?“'),
  ]
}

// Geprüft am 1.1.2027 per Websuche: gesund.bund.de/notfallnummern (112, 116 117) und
// familienportal.de, hannover.de (TelefonSeelsorge). Vor einem neuen Release erneut prüfen.
const PHONES = [
  ['112', '112', 'Notruf'],
  ['116117', '116 117', 'Ärztlicher Bereitschaftsdienst'],
  ['08001110111', '0800 111 0 111', 'TelefonSeelsorge'],
  ['08001110222', '0800 111 0 222', 'TelefonSeelsorge'],
]

export function helpSection() {
  return [
    el('p', {}, 'Diese App ist ein Notizbuch und ersetzt keine Behandlung. Wenn es dir schlecht geht, sprich mit jemandem.'),
    ...PHONES.map(([number, shown, who]) => el('a', { class: 'phone', href: `tel:${number}` }, el('strong', {}, shown ?? ''), el('span', {}, who ?? ''))),
  ]
}

const LICENSES = [
  ['Hanken Grotesk', hankenLicense],
  ['Noto Sans', notoLicense],
  ['Lucide (Symbole)', lucideLicense],
  ['Capacitor', capacitorLicense],
  ['Biometric Auth', biometricLicense],
  ['jsPDF', jspdfLicense],
]

export function aboutSection() {
  return [
    el('p', {}, 'Deine Einträge bleiben auf diesem Handy.'),
    el('p', { class: 'muted' }, `Version ${__APP_VERSION__}`),
    ...LICENSES.map(([name, text]) => el('details', { class: 'card' },
      el('summary', {}, `Lizenz: ${name}`), el('p', { class: 'license' }, text ?? ''))),
  ]
}
