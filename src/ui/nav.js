/** Untere Leiste und Fußbereich. */
import { el } from './dom.js'
import { HOME } from './router.js'

const TABS = /** @type {const} */ ([
  ['compulsions', 'Zwänge', HOME],
  ['calendar', 'Kalender', '#/kalender'],
  ['insights', 'Auswertung', '#/auswertung/zahlen'],
])

/** @param {import('./app.js').App} app @param {'compulsions'|'calendar'|'insights'} active */
export function nav(app, active) {
  return el('nav', { class: 'tabs' }, ...TABS.map(([name, label, hash]) =>
    el('button', {
      type: 'button',
      class: 'tab',
      'aria-current': name === active ? 'page' : false,
      // Ersetzen, damit die Zurück-Taste nicht durch alle Reiter läuft.
      onclick: () => app.go(hash, { replace: true }),
    }, label)))
}

/**
 * Unten festsitzender Bereich: Hauptknopf und Leiste.
 * @param {...(Node | null | false)} children
 */
export function foot(...children) {
  return el('footer', { class: 'foot' }, ...children)
}
