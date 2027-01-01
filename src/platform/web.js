/** Ersatz für den Browser: Entwicklung und Ablauf-Tests. */
import { base64ToBytes } from '../core/crypto.js'
import { downloadBlob } from '../ui/dom.js'

const PREFIX = 'tagebuch.'

/**
 * Von Tests steuerbar über `globalThis.tagebuchTest`.
 * @param {Pick<Storage, 'getItem'|'setItem'|'removeItem'>} [storage]
 * @returns {import('./types.js').Platform}
 */
export function createWebPlatform(storage = globalThis.localStorage) {
  const test = {
    lock: /** @type {'ok'|'no-device-lock'} */ ('ok'),
    unlock: /** @type {'ok'|'failed'|'no-device-lock'} */ ('ok'),
    reminder: /** @type {'ok'|'denied'} */ ('ok'),
    share: /** @type {'shared'|'cancelled'} */ ('shared'),
    /** @type {unknown[][]} */
    log: [],
    pause: () => {},
    resume: () => {},
    back: () => {},
  }
  if (typeof window !== 'undefined') {
    // Vorgaben, die ein Test vor dem Start setzt.
    const preset = /** @type {any} */ (window).tagebuchVorgabe
    Object.assign(test, preset)
    Object.assign(window, { tagebuchTest: test })
  }

  return {
    native: false,
    files: {
      read: async (name) => storage.getItem(PREFIX + name),
      write: async (name, text) => storage.setItem(PREFIX + name, text),
      remove: async (name) => storage.removeItem(PREFIX + name),
    },
    async shareFile({ name, mime, base64 }) {
      test.log.push(['share', name, mime])
      if (test.share === 'shared') downloadBlob(new Blob([base64ToBytes(base64)], { type: mime }), name)
      return test.share
    },
    async cleanExports() {
      test.log.push(['cleanExports'])
    },
    async lockAvailability() {
      return test.lock
    },
    async unlock() {
      test.log.push(['unlock'])
      return test.unlock
    },
    async setPreviewHidden(on) {
      test.log.push(['previewHidden', on])
    },
    async setReminder(time) {
      test.log.push(['reminder', time])
      return time === null ? 'ok' : test.reminder
    },
    onLifecycle({ pause, resume, back }) {
      test.pause = pause
      test.resume = resume
      test.back = back
      document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()))
    },
    leaveApp() {
      test.log.push(['leaveApp'])
    },
  }
}
