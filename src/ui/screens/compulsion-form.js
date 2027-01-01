/** Bereich anlegen oder bearbeiten. */
import { addCompulsion, COLORS, LIMITS, ModelError, nextColor, updateCompulsion } from '../../core/model.js'
import { el, field, once, textArea, textInput } from '../dom.js'
import { iconButton } from '../header.js'
import { icon } from '../icons.js'
import { foot } from '../nav.js'

export const COLOR_NAMES = { mint: 'Mint', peach: 'Pfirsich', lilac: 'Flieder', yellow: 'Gelb', sky: 'Himmelblau', rose: 'Rosa' }

/** @param {import('../app.js').App} app @param {import('../router.js').Params} params */
export function compulsionFormScreen(app, { id }) {
  const old = app.session.state.compulsions.find((c) => c.id === id)
  const start = {
    name: old?.name ?? '',
    tagline: old?.tagline ?? '',
    description: old?.description ?? '',
    color: old?.color ?? nextColor(app.session.state),
  }
  const values = { ...start }
  app.setGuard(() => JSON.stringify(values) !== JSON.stringify(start))
  app.keepOnResume()

  const error = el('p', { class: 'error', role: 'alert' })
  const name = textInput({ value: values.name, onInput: (v) => { values.name = v } })
  name.maxLength = LIMITS.name
  const tagline = textInput({ value: values.tagline, onInput: (v) => { values.tagline = v } })
  tagline.maxLength = LIMITS.tagline
  const description = textArea({ value: values.description, rows: 4, onInput: (v) => { values.description = v } })
  description.maxLength = LIMITS.description

  const colors = el('div', { class: 'swatches', role: 'radiogroup', 'aria-label': 'Farbe' })
  const paint = () => {
    colors.replaceChildren(...COLORS.map((color) => el('button', {
      type: 'button',
      class: 'swatch',
      role: 'radio',
      'data-color': color,
      'aria-checked': String(values.color === color),
      'aria-label': COLOR_NAMES[color],
      onclick: () => {
        values.color = color
        paint()
      },
    }, values.color === color ? icon('check', 22) : null)))
  }
  paint()

  const save = once(async () => {
    const { state } = app.session
    try {
      const next = old ? updateCompulsion(state, old.id, values) : addCompulsion(state, values)
      app.setGuard(null)
      await app.session.commit(next, { label: `„${values.name.trim()}“ ${old ? 'geändert' : 'angelegt'}` })
      app.back()
      return true
    } catch (e) {
      if (!(e instanceof ModelError)) throw e
      error.textContent = e.message
      return false
    }
  }, { keep: true })

  const submit = el('button', { type: 'submit', class: 'button primary', form: 'compulsion-form' }, 'Speichern')
  return el('div', { class: 'screen' },
    el('header', { class: 'head' },
      iconButton('back', 'Zurück', () => app.back()),
      el('h1', {}, old ? 'Bereich bearbeiten' : 'Neuer Bereich')),
    el('main', {},
      el('form', { id: 'compulsion-form', class: 'stack', onsubmit: (/** @type {Event} */ event) => {
        event.preventDefault()
        void save()
      } },
        field('Name', name),
        field('Kurzzeile', tagline),
        field('So erlebe ich es', description),
        colors,
        error)),
    foot(el('div', { class: 'actions' }, submit)))
}
