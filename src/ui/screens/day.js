/** Alle Bereiche eines Tages; ein Tipp führt zum Eintrag. */
import { formatDay } from '../../core/dates.js'
import { compact, el } from '../dom.js'
import { iconButton } from '../header.js'
import { foot } from '../nav.js'
import { countText, dayEntries } from './day-entries.js'

/** @param {import('../app.js').App} app @param {import('../router.js').Params} params */
export function dayScreen(app, { date = app.today() }) {
  const list = dayEntries(app.session.state, date)
  return el('div', { class: 'screen' },
    el('header', { class: 'head' },
      iconButton('back', 'Zurück', () => app.back()),
      el('h1', {}, formatDay(date))),
    el('main', { class: 'stack' },
      ...compact(
        list.length === 0 && el('p', { class: 'invite' }, 'Lege zuerst einen Bereich an.'),
        list.length === 0 && el('button', { type: 'button', class: 'bubble-add', onclick: () => app.go('#/zwaenge/neu') }, '+ Neuer Bereich'),
        ...list.map(({ compulsion, entry }) => el('div', { class: 'bubble', 'data-color': compulsion.color },
          el('button', { type: 'button', class: 'bubble-open', onclick: () => app.go(`#/tag/${date}/${compulsion.id}`) },
            el('span', { class: 'bubble-name' }, compulsion.name),
            entry ? el('span', { class: 'bubble-tagline' }, countText(entry.count)) : null))))),
    foot())
}
