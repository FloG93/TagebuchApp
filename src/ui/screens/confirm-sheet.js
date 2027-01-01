/** Rückfrage als Blatt von unten. */
import { el, once, openSheet } from '../dom.js'

/**
 * @param {object} options
 * @param {string} options.title
 * @param {string} [options.text]
 * @param {string} options.confirm
 * @param {string} [options.cancel]
 * @param {() => unknown} options.run
 * @param {boolean} [options.keepOpen] `run` räumt das Blatt selbst weg
 */
export function confirmSheet({ title, text, confirm, cancel = 'Abbrechen', run, keepOpen = false }) {
  /** @type {() => void} */
  let close = () => {}
  const content = el('div', { class: 'stack' },
    el('h2', {}, title),
    text ? el('p', {}, text) : null,
    el('button', { type: 'button', class: 'button primary', onclick: once(async () => {
      if (!keepOpen) close()
      await run()
    }, { keep: true }) }, confirm),
    el('button', { type: 'button', class: 'button ghost', onclick: () => close() }, cancel))
  close = openSheet(content)
}
