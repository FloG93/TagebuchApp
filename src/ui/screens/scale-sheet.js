/** Eigene Skala anlegen oder ändern. */
import { addScale, LIMITS, ModelError, SCALE_SUGGESTIONS, scaleHasValues, updateScale } from '../../core/model.js'
import { compact, el, field, once, openSheet, textInput } from '../dom.js'
import { icon } from '../icons.js'

const MEANINGS = /** @type {const} */ ([
  ['good', 'Das ist gut', 'z. B. Ruhe, Zuversicht'],
  ['burden', 'Das ist belastend', 'z. B. Anspannung, Erschöpfung'],
])

/**
 * @param {import('../app.js').App} app
 * @param {object} [options]
 * @param {import('../../core/model.js').Scale} [options.scale] ohne: neu anlegen
 * @param {import('../../core/session.js').CommitOptions} [options.step]
 * @param {() => void} [options.done]
 */
export function scaleSheet(app, { scale, step, done = () => app.render() } = {}) {
  let name = scale?.name ?? ''
  /** @type {'good'|'burden'|null} */
  let tenIs = scale?.tenIs ?? null
  const locked = scale !== undefined && scaleHasValues(app.session.state, scale.id)
  /** @type {() => void} */
  let close = () => {}
  const error = el('p', { class: 'error', role: 'alert' })
  const input = textInput({ value: name, onInput: (v) => { name = v } })
  input.maxLength = LIMITS.name

  const choices = el('div', { class: 'stack', role: 'radiogroup', 'aria-label': 'Was bedeutet eine 10?' })
  const paint = () => choices.replaceChildren(...MEANINGS.map(([value, title, example]) => el('button', {
    type: 'button',
    class: 'choice',
    role: 'radio',
    'aria-checked': String(tenIs === value),
    'aria-label': title,
    disabled: locked && tenIs !== value,
    onclick: () => {
      tenIs = value
      paint()
    },
  },
    el('strong', {}, tenIs === value ? icon('check', 18) : null, title),
    el('small', {}, example))))
  paint()

  /** @param {() => import('../../core/model.js').State} build @param {string} text */
  const apply = async (build, text) => {
    try {
      const next = build()
      close()
      await app.session.commit(next, step ?? { label: text })
      done()
      return true
    } catch (e) {
      if (!(e instanceof ModelError)) throw e
      error.textContent = e.message
      return false
    }
  }

  const save = once(() => {
    const { state } = app.session
    const meaning = /** @type {'good'|'burden'} */ (tenIs)
    return scale
      ? apply(() => updateScale(state, scale.id, { name, tenIs: meaning }), `Skala „${name.trim()}“ geändert`)
      : apply(() => addScale(state, { name, tenIs: meaning }), `Skala „${name.trim()}“ angelegt`)
  }, { keep: true })

  const taken = new Set(app.session.state.scales.map((s) => s.name.toLocaleLowerCase('de')))
  const suggestions = scale ? [] : SCALE_SUGGESTIONS.filter((s) => !taken.has(s.name.toLocaleLowerCase('de')))

  close = openSheet(el('form', { class: 'stack', onsubmit: (/** @type {Event} */ event) => {
    event.preventDefault()
    void save()
  } },
    ...compact(
      el('h2', {}, scale ? 'Skala ändern' : 'Eigene Skala'),
      field('Was möchtest du einschätzen?', input),
      el('h2', {}, 'Was bedeutet eine 10?'),
      choices,
      locked && el('p', { class: 'muted' }, 'Was eine 10 bedeutet, lässt sich nicht mehr ändern, weil es schon Werte gibt.'),
      suggestions.length > 0 && el('h2', {}, 'Oder aus Vorschlägen'),
      suggestions.length > 0 && el('div', { class: 'chips' },
        ...suggestions.map((s) => el('button', {
          type: 'button',
          class: 'chip',
          onclick: once(() => apply(() => addScale(app.session.state, s), `Skala „${s.name}“ angelegt`), { keep: true }),
        }, s.name))),
      error,
      el('button', { type: 'submit', class: 'button primary' }, scale ? 'Speichern' : 'Hinzufügen'))))
}
