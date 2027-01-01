/** Solange gesperrt, steht nur das hier im Dokument. */
import { el, once } from './dom.js'

/** @param {() => Promise<void>} unlock */
export function lockScreen(unlock) {
  return el('div', { class: 'screen' },
    el('main', { class: 'problem' },
      el('h1', {}, 'Tagebuch'),
      el('p', {}, 'Die App ist gesperrt.'),
      el('button', { type: 'button', class: 'button primary', onclick: once(unlock) }, 'Entsperren')))
}
