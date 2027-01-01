/** Vorläufiger Start für die Probe-APK: ein Zähler, der dauerhaft gespeichert wird. */
import { addCompulsion, getEntry, setEntry, stepCount } from './core/model.js'
import { createSession } from './core/session.js'
import { openStore } from './core/store.js'
import { todayISO } from './core/dates.js'
import { platform } from './platform/index.js'
import { el, once } from './ui/dom.js'

async function start() {
  const root = /** @type {HTMLElement} */ (document.querySelector('#app'))
  const session = createSession(await openStore(platform.files))
  if (session.status === 'corrupt' || session.status === 'newer') {
    root.textContent = 'Deine Daten lassen sich gerade nicht lesen. Es wurde nichts überschrieben.'
    return
  }
  if (session.state.compulsions.length === 0) {
    await session.commit(addCompulsion(session.state, { name: 'Probe', tagline: '', description: '', color: 'mint' }), { label: 'Probe', undoable: false })
  }
  const id = /** @type {string} */ (session.state.compulsions[0]?.id)
  const today = todayISO()
  const count = () => session.state.entries.reduce((sum, e) => sum + (e.count ?? 0), 0)

  const number = el('p', { style: 'font-size:4rem;margin:1rem' }, String(count()))
  const plus = el('button', {
    type: 'button',
    style: 'font-size:1.5rem;min-height:60px;padding:0 2rem',
    onclick: once(async () => {
      const now = getEntry(session.state, today, id)?.count ?? null
      await session.commit(setEntry(session.state, today, id, { count: stepCount(now, 1) }), { label: 'Zählen' })
      number.textContent = String(count())
    }),
  }, '+ 1')
  root.replaceChildren(el('main', { style: 'font-family:sans-serif;text-align:center;padding:calc(3rem + env(safe-area-inset-top)) 1rem' }, el('h1', {}, 'Tagebuch – Probe'), el('p', {}, `Version ${__APP_VERSION__}`), number, plus))
  platform.onLifecycle({ pause: () => void session.flush(), resume: () => {}, back: () => platform.leaveApp() })
}

void start()
