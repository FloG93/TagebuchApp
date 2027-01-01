/** Monatsansicht ab Montag. Leere Tage bleiben ohne jede Kennzeichnung. */
import { addMonths, formatDay, formatMonth, monthGrid } from '../../core/dates.js'
import { compact, el } from '../dom.js'
import { iconButton } from '../header.js'
import { foot, nav } from '../nav.js'
import { dayEntries, entryText } from './day-entries.js'

const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']

/** Zuletzt angetippter Tag. @type {string | null} */
let selected = null

/** @param {import('../app.js').App} app @param {import('../router.js').Params} params */
export function calendarScreen(app, params) {
  const today = app.today()
  const current = today.slice(0, 7)
  const month = params.month && params.month <= current ? params.month : current
  if (!selected?.startsWith(month)) selected = month === current ? today : null

  const legend = app.session.state.compulsions.filter((c) => !c.archived).sort((a, b) => a.order - b.order)
  const detail = el('div', {})
  const grid = el('div', { class: 'calendar' })

  /** @param {string} date */
  function cell(date) {
    const entries = dayEntries(app.session.state, date)
    const marks = entries.filter((x) => !x.compulsion.archived && x.entry)
    const future = date > today
    return el('button', {
      type: 'button',
      class: 'day',
      'data-date': date,
      disabled: future,
      'aria-pressed': String(date === selected),
      'aria-current': date === today ? 'date' : false,
      'aria-label': [formatDay(date), ...entries.filter((x) => x.entry).map(entryText)].join(', '),
      onclick: () => {
        selected = date
        draw()
      },
    },
      el('span', {}, String(Number(date.slice(8)))),
      el('span', { class: 'dots' },
        ...marks.slice(0, 3).map((x) => el('i', { class: x.entry?.count === 0 ? 'dot ring' : 'dot', 'data-color': x.compulsion.color })),
        marks.length > 3 ? '+' : null))
  }

  function draw() {
    grid.replaceChildren(
      ...WEEKDAYS.map((name) => el('span', { class: 'weekday', 'aria-hidden': 'true' }, name)),
      ...monthGrid(month).flat().map((date) => (date ? cell(date) : el('span'))))
    if (!selected) {
      detail.replaceChildren()
      return
    }
    const date = selected
    const noted = dayEntries(app.session.state, date).filter((x) => x.entry)
    detail.replaceChildren(el('section', { class: 'card day-detail' },
      el('div', { class: 'day-detail-head' },
        el('h2', {}, formatDay(date)),
        el('button', { type: 'button', class: 'link', onclick: () => app.go(`#/tag/${date}`) }, 'Öffnen')),
      ...noted.map((x) => el('p', { class: 'muted' }, entryText(x)))))
  }
  draw()

  /** @param {number} n */
  const turn = (n) => app.go(`#/kalender/${addMonths(month, n)}`, { replace: true })
  const next = iconButton('right', 'Nächster Monat', () => turn(1))
  next.disabled = month >= current

  return el('div', { class: 'screen' },
    el('header', { class: 'head' },
      iconButton('left', 'Voriger Monat', () => turn(-1)),
      el('h1', { class: 'center' }, formatMonth(month)),
      next),
    el('main', { class: 'stack' },
      ...compact(
        grid,
        legend.length > 0 && el('div', { class: 'legend' },
          ...legend.map((c) => el('span', {}, el('i', { class: 'dot', 'data-color': c.color }), c.name)),
          el('span', {}, el('i', { class: 'dot ring', 'data-color': 'mint' }), 'kein Zwang')),
        detail)),
    foot(nav(app, 'calendar')))
}
