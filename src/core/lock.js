/** Wann die App gesperrt ist: beim Start und nach 60 Sekunden im Hintergrund. */

const AFTER_MS = 60_000

/** @param {{ enabled: () => boolean, now: () => number }} options */
export function createLock({ enabled, now }) {
  let locked = enabled()
  /** @type {number | null} */
  let pausedAt = null
  return {
    get locked() {
      return locked && enabled()
    },
    onPause() {
      pausedAt ??= now()
    },
    onResume() {
      if (pausedAt !== null && enabled() && now() - pausedAt >= AFTER_MS) locked = true
      else if (!enabled()) locked = false
      pausedAt = null
    },
    unlocked() {
      locked = false
      // Das Entsperr-Fenster selbst legt die App in den Hintergrund.
      pausedAt = null
    },
  }
}
