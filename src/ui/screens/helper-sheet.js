/** Blatt „+ Neu“ für eine Hilfe. */
import { addHelper, LIMITS, ModelError } from '../../core/model.js'
import { el, field, once, openSheet, textInput } from '../dom.js'

/**
 * @param {import('../app.js').App} app
 * @param {(id: string) => void} onAdded
 * @param {import('../../core/session.js').CommitOptions} [step] Schritt, zu dem das Anlegen gehört
 */
export function helperSheet(app, onAdded, step) {
  let name = ''
  /** @type {() => void} */
  let close = () => {}
  const error = el('p', { class: 'error', role: 'alert' })
  const input = textInput({ value: '', onInput: (v) => { name = v } })
  input.maxLength = LIMITS.name
  const save = once(async () => {
    try {
      const next = addHelper(app.session.state, name)
      const id = /** @type {string} */ (next.helpers.at(-1)?.id)
      close()
      await app.session.commit(next, step ?? { label: `Hilfe „${name.trim()}“ angelegt` })
      onAdded(id)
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
    el('h2', {}, 'Was hilft dir?'),
    field('Name der Hilfe', input),
    error,
    el('button', { type: 'submit', class: 'button primary' }, 'Hinzufügen')))
}
