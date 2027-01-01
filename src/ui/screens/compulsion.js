/** Eine geöffnete Bubble. */
import { formatDay } from '../../core/dates.js'
import { formatTimes } from '../../core/format.js'
import { entriesOf } from '../../core/model.js'
import { compact, el } from '../dom.js'
import { iconButton } from '../header.js'
import { foot, nav } from '../nav.js'
import { helperSheet } from './helper-sheet.js'

/** Anzahl eines Eintrags als Text. @param {number | null} count */
export const countText = (count) => (count === null ? '–' : count === 0 ? 'kein Zwang' : formatTimes(count))

/** @param {import('../app.js').App} app @param {import('../router.js').Params} params */
export function compulsionScreen(app, { id }) {
  const { state } = app.session
  const c = /** @type {import('../../core/model.js').Compulsion} */ (state.compulsions.find((x) => x.id === id))
  const recent = entriesOf(state, c.id).slice(0, 2)
  const helpers = state.helpers.filter((h) => !h.archived)

  return el('div', { class: 'screen' },
    el('header', { class: 'head' },
      iconButton('back', 'Zurück', () => app.back()),
      iconButton('pencil', 'Bearbeiten', () => app.go(`#/zwaenge/${c.id}/bearbeiten`))),
    el('main', { class: 'stack' },
      ...compact(
        el('div', { class: 'hero', 'data-color': c.color }, el('h1', {}, c.name)),
        c.description !== '' && el('section', { class: 'card' }, el('h2', {}, 'So erlebe ich es'), el('p', { class: 'free-text' }, c.description)),
        el('section', { class: 'card' },
          el('h2', {}, 'Was mir helfen kann'),
          el('div', { class: 'chips' },
            ...helpers.map((h) => el('span', { class: 'chip static' }, h.name)),
            el('button', { type: 'button', class: 'chip', onclick: () => helperSheet(app, () => app.render()) }, '+ Neu'))),
        recent.length > 0 && el('section', { class: 'card' },
          el('h2', {}, 'Zuletzt'),
          ...recent.map((e) => el('button', { type: 'button', class: 'recent', onclick: () => app.go(`#/tag/${e.date}/${c.id}`) },
            el('span', {}, formatDay(e.date)),
            el('strong', {}, countText(e.count))))))),
    foot(
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'button primary', onclick: () => app.go(`#/tag/${app.today()}/${c.id}`) }, 'Für heute eintragen')),
      nav(app, 'compulsions')))
}
