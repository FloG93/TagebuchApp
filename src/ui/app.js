/**
 * Rahmen der App: Seitenwechsel, Zurück-Taste, Meldungen und Startzustände.
 * Jeder Bildschirm ist eine Funktion `(app, params) => HTMLElement`.
 */
import { todayISO } from '../core/dates.js'
import { createLock } from '../core/lock.js'
import { createState } from '../core/model.js'
import { closeSheets, el, hideToast, once, toast } from './dom.js'
import { lockScreen } from './lock-screen.js'
import { HOME, parseRoute } from './router.js'
import { compulsionScreen } from './screens/compulsion.js'
import { calendarScreen } from './screens/calendar.js'
import { dayScreen } from './screens/day.js'
import { entryScreen } from './screens/entry.js'
import { compulsionFormScreen } from './screens/compulsion-form.js'
import { compulsionsScreen } from './screens/compulsions.js'
import { insightsScreen } from './screens/insights.js'
import { settingsScreen } from './screens/settings.js'
import { restoreSheet } from './screens/backup.js'
import { confirmSheet } from './screens/confirm-sheet.js'

/** @typedef {import('./router.js').ScreenName} ScreenName */
/** @typedef {import('./router.js').Params} Params */

/**
 * @typedef {object} App
 * @property {import('../core/session.js').Session} session
 * @property {import('../platform/types.js').Platform} platform
 * @property {() => string} today
 * @property {() => void} render
 * @property {(text: string) => void} notifyDeleted Meldung mit „Rückgängig“ für den letzten Schritt
 * @property {(hash: string, options?: { replace?: boolean }) => void} go
 * @property {(fallback?: string) => void} back
 * @property {(dirty: (() => boolean) | null) => void} setGuard fragt vor dem Verlassen
 * @property {(cb: () => void) => void} onLeave wird beim Verlassen oder Neuzeichnen gerufen
 * @property {(cb: () => void) => void} onPause wird gerufen, wenn die App in den Hintergrund geht
 * @property {() => void} keepOnResume beim Zurückkehren nicht neu zeichnen
 * @property {() => void} settingsChanged Sperre neu übernehmen
 */

/** @typedef {(app: App, params: Params) => HTMLElement} Screen */

/** @type {Partial<Record<ScreenName, Screen>>} */
const SCREENS = {
  compulsions: compulsionsScreen,
  compulsion: compulsionScreen,
  compulsionForm: compulsionFormScreen,
  calendar: calendarScreen,
  day: dayScreen,
  entry: entryScreen,
  settings: settingsScreen,
  insights: insightsScreen,
}

/** So lange zählen nach einem Seitenwechsel keine Tipps auf die neue Seite. */
const GHOST_MS = 600

/**
 * @param {HTMLElement} root
 * @param {App['session']} session
 * @param {App['platform']} platform
 */
export function createApp(root, session, platform) {
  const banner = el('div', { class: 'banner', role: 'alert', hidden: true },
    el('span', {}, 'Nicht gespeichert. Ist der Speicher voll?'),
    el('button', { type: 'button', class: 'button small', onclick: once(() => session.flush()) }, 'Erneut versuchen'))
  const stage = el('div', { class: 'stage' })
  root.replaceChildren(banner, stage)

  let shownHash = ''
  /** @type {(() => boolean) | null} */
  let guard = null
  /** @type {(() => void)[]} */
  let leaving = []
  /** @type {(() => void)[]} */
  let pausing = []
  let keep = false
  let shownDay = ''
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let arriveTimer
  /** Schritt, zu dem die sichtbare Meldung gehört. */
  let toastFor = 0

  const lock = createLock({ enabled: () => session.state.settings.lock, now: () => Date.now() })
  /** Je Sperre fragt die App nur einmal von selbst. */
  let asked = false

  async function unlock() {
    const result = await platform.unlock()
    if (result === 'failed') return
    lock.unlocked()
    asked = false
    if (result === 'no-device-lock') {
      const { state } = session
      await session.commit({ ...state, settings: { ...state.settings, lock: false } }, { label: 'App-Sperre aus', undoable: false })
      void platform.setPreviewHidden(false)
      toast('Dein Handy hat keine Bildschirmsperre mehr. Die App-Sperre ist deshalb aus.', undefined, 15_000)
    }
    render()
  }

  const depth = () => /** @type {number} */ (history.state?.depth ?? 0)

  function leave() {
    const callbacks = leaving
    leaving = []
    pausing = []
    guard = null
    keep = false
    for (const callback of callbacks) callback()
  }

  function render() {
    leave()
    if (lock.locked) {
      // Nichts vom Inhalt bleibt im Dokument, auch keine Blätter und Meldungen.
      closeSheets()
      hideToast()
      toastFor = 0
      shownHash = location.hash
      stage.replaceChildren(lockScreen(unlock))
      root.classList.remove('arriving')
      if (!asked) {
        asked = true
        void unlock()
      }
      return
    }
    let route = parseRoute(location.hash)
    const { id } = route.params
    if (id !== undefined && !session.state.compulsions.some((c) => c.id === id)) route = { screen: 'compulsions', params: {} }
    // Künftige Tage sind gesperrt.
    if (route.params.date !== undefined && route.params.date > todayISO()) route = { screen: 'compulsions', params: {} }
    const screen = SCREENS[route.screen]
    if (!screen || (route.screen === 'compulsions' && location.hash !== HOME)) {
      history.replaceState({ depth: depth() }, '', HOME)
      route = { screen: 'compulsions', params: {} }
    }
    const changed = location.hash !== shownHash
    const scroll = changed ? 0 : window.scrollY
    shownHash = location.hash

    shownDay = todayISO()
    const broken = session.status === 'corrupt' || session.status === 'newer'
    stage.replaceChildren(broken ? problemScreen() : /** @type {Screen} */ (SCREENS[route.screen])(app, route.params))
    window.scrollTo(0, scroll)
    if (changed) {
      root.classList.add('arriving')
      clearTimeout(arriveTimer)
      arriveTimer = setTimeout(() => root.classList.remove('arriving'), GHOST_MS)
    }
  }

  function problemScreen() {
    const newer = session.status === 'newer'
    return el('div', { class: 'screen' },
      el('main', { class: 'problem' },
        el('h1', {}, 'Tagebuch'),
        el('p', {}, newer
          ? 'Deine Daten stammen aus einer neueren Version der App. Bitte installiere die neuere Version.'
          : 'Deine Daten lassen sich gerade nicht lesen. Es wurde nichts überschrieben.'),
        newer ? null : el('button', { type: 'button', class: 'button primary', onclick: () => restoreSheet(app, async (next) => {
          await session.recover(next)
          app.go(HOME, { replace: true })
        }) }, 'Sicherung einspielen'),
        newer ? null : el('button', { type: 'button', class: 'button ghost', onclick: once(() => {
          confirmSheet({
            title: 'Neu beginnen?',
            text: 'Die App startet leer. Die unlesbaren Dateien werden aufgehoben.',
            confirm: 'Neu beginnen',
            run: async () => {
              await session.recover(createState())
              app.go(HOME, { replace: true })
            },
          })
        }) }, 'Neu beginnen')))
  }

  /** @type {App} */
  const app = {
    session,
    platform,
    today: () => todayISO(),
    render,
    go(hash, { replace = false } = {}) {
      closeSheets()
      // Liegt ein Blatt-Eintrag oben, wird er ersetzt statt gestapelt.
      if (replace || history.state?.sheet) history.replaceState({ depth: depth() }, '', hash)
      else history.pushState({ depth: depth() + 1 }, '', hash)
      render()
    },
    back(fallback = HOME) {
      if (depth() > 0) history.back()
      else app.go(fallback, { replace: true })
    },
    notifyDeleted(text) {
      const step = session.lastStep()
      toast(text, {
        label: 'Rückgängig',
        run: async () => {
          // Nie eine andere Änderung zurücknehmen als die gemeldete.
          if (session.lastStep() !== step) return
          await session.undo()
          render()
        },
      })
      toastFor = step
    },
    setGuard(dirty) {
      guard = dirty
    },
    onLeave: (cb) => void leaving.push(cb),
    onPause: (cb) => void pausing.push(cb),
    keepOnResume() {
      keep = true
    },
    settingsChanged() {
      void platform.setPreviewHidden(session.state.settings.lock)
    },
  }

  session.onChange(() => {
    banner.hidden = !session.saveFailed
    if (toastFor) {
      toastFor = 0
      hideToast()
    }
  })
  session.onSaveError(() => {
    banner.hidden = false
  })

  window.addEventListener('popstate', () => {
    // Gleiche Adresse: Es ging nur ein Blatt auf oder zu.
    if (location.hash === shownHash) return
    if (guard?.()) {
      history.pushState({ depth: depth() + 1 }, '', shownHash)
      confirmSheet({
        title: 'Änderungen verwerfen?',
        confirm: 'Verwerfen',
        cancel: 'Weiter bearbeiten',
        run: () => {
          guard = null
          closeSheets()
          history.go(-2)
        },
        keepOpen: true,
      })
      return
    }
    closeSheets()
    render()
  })

  platform.onLifecycle({
    pause() {
      lock.onPause()
      for (const callback of pausing) callback()
      void session.flush()
    },
    resume() {
      const wasLocked = lock.locked
      lock.onResume()
      // Schon gesperrt: Der Sperrbildschirm steht, er wird nicht neu gezeichnet.
      if (lock.locked) {
        if (!wasLocked) render()
      } else if (!keep && todayISO() !== shownDay) {
        // Nur bei neuem Tag: Dateiauswahl und Teilen-Menü legen die App auch kurz
        // in den Hintergrund, und Neuzeichnen würde Eingaben verwerfen.
        render()
      }
    },
    back() {
      if (lock.locked) platform.leaveApp()
      else if (depth() > 0) history.back()
      else platform.leaveApp()
    },
  })

  history.replaceState({ depth: 0 }, '', location.hash || HOME)
  if (session.state.settings.lock) void platform.setPreviewHidden(true)
  return app
}
