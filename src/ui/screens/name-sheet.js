/** Einen Namen ändern. */
import { LIMITS, ModelError } from '../../core/model.js'
import { el, field, once, openSheet, textInput } from '../dom.js'

/**
 * @param {string} title
 * @param {string} value
 * @param {(name: string) => Promise<void>} apply darf `ModelError` werfen
 */
export function nameSheet(title, value, apply) {
  let name = value
  /** @type {() => void} */
  let close = () => {}
  const error = el('p', { class: 'error', role: 'alert' })
  const input = textInput({ value, onInput: (v) => { name = v } })
  input.maxLength = LIMITS.name
  const save = once(async () => {
    try {
      const done = apply(name)
      await done
      close()
      return true
    } catch (e) {
      if (!(e instanceof ModelError)) throw e
      error.textContent = e.message
      return false
    }
  }, { keep: true })
  close = openSheet(el('form', { class: 'stack', onsubmit: (/** @type {Event} */ event) => {
    event.preventDefault()
    void save()
  } },
    el('h2', {}, title),
    field('Name', input),
    error,
    el('button', { type: 'submit', class: 'button primary' }, 'Speichern')))
}
