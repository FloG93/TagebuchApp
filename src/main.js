/** Start der App. */
import './styles/tokens.css'
import './styles/base.css'
import './styles/screens.css'
import { createSession } from './core/session.js'
import { openStore } from './core/store.js'
import { platform } from './platform/index.js'
import { createApp } from './ui/app.js'
import { el } from './ui/dom.js'

async function start() {
  const root = /** @type {HTMLElement} */ (document.querySelector('#app'))
  try {
    await platform.cleanExports()
    const session = createSession(await openStore(platform.files))
    createApp(root, session, platform).render()
  } catch {
    // Ein Lesefehler ist kein leeres Tagebuch: nichts anlegen, nichts überschreiben.
    root.replaceChildren(el('main', { class: 'problem' },
      el('p', {}, 'Die App konnte nicht starten. Es wurde nichts überschrieben. Bitte schließe sie und öffne sie erneut.')))
  }
}

void start()
