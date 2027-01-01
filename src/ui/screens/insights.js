/** Auswertung: Zahlen und Lichtblicke mit gemeinsamem Filter. */
import { addDays, formatMonth, isValidDate, MONTHS, rangeOf } from '../../core/dates.js'
import { formatNumber } from '../../core/format.js'
import { highlights } from '../../core/highlights.js'
import { series, summarize } from '../../core/stats.js'
import { chartGeometry, chartSvg, chartTable, pointLabel } from '../charts.js'
import { compact, el, field } from '../dom.js'
import { iconButton } from '../header.js'
import { foot, nav } from '../nav.js'

/** @typedef {import('../app.js').App} App */
/** @typedef {import('../../core/stats.js').Filter} Filter */

/** Bleibt beim Wechsel der Reiter und Bildschirme. */
const chosen = {
  /** `null` noch nicht gewählt, sonst Kennung oder `alle` */
  compulsion: /** @type {string | null} */ (null),
  preset: /** @type {string} */ ('30'),
  from: '',
  to: '',
}

const EMPTY = 'Hier erscheint etwas, sobald du etwas notiert hast.'

/** @param {App} app @returns {Filter} */
export function currentFilter(app) {
  const { compulsions } = app.session.state
  const today = app.today()
  const sorted = [...compulsions].sort((a, b) => Number(a.archived) - Number(b.archived) || a.order - b.order)
  if (chosen.compulsion === null || (chosen.compulsion !== 'alle' && !compulsions.some((c) => c.id === chosen.compulsion))) {
    chosen.compulsion = sorted[0]?.id ?? 'alle'
  }
  const range = chosen.preset === 'eigen'
    ? { from: chosen.from, to: chosen.to }
    : rangeOf(/** @type {Parameters<typeof rangeOf>[0]} */ (chosen.preset), today)
  return { compulsionId: chosen.compulsion === 'alle' ? null : chosen.compulsion, range }
}

/** Monate mit Einträgen und der laufende, neueste zuerst. @param {App} app */
function months(app) {
  const found = new Set([app.today().slice(0, 7), ...app.session.state.entries.map((e) => e.date.slice(0, 7))])
  if (chosen.preset.startsWith('month:')) found.add(chosen.preset.slice(6))
  return [...found].filter((m) => m <= app.today().slice(0, 7)).sort().reverse()
}

/** @param {App} app */
function filterBar(app) {
  const { compulsions } = app.session.state
  const active = compulsions.filter((c) => !c.archived).sort((a, b) => a.order - b.order)
  const archived = compulsions.filter((c) => c.archived)
  /** @param {string} value @param {string} label */
  const option = (value, label) => el('option', { value }, label)

  const who = el('select', { 'aria-label': 'Bereich' },
    ...compact(
      ...active.map((c) => option(c.id, c.name)),
      option('alle', 'Alle'),
      archived.length > 0 && el('optgroup', { label: 'Archiviert' }, ...archived.map((c) => option(c.id, c.name)))))
  who.value = chosen.compulsion ?? 'alle'
  who.addEventListener('change', () => {
    chosen.compulsion = who.value
    app.render()
  })

  const currentYear = app.today().slice(0, 4)
  const when = el('select', { 'aria-label': 'Zeitraum' },
    option('7', '7 Tage'),
    option('30', '30 Tage'),
    option('90', '90 Tage'),
    ...months(app).map((m) => option(`month:${m}`, m.startsWith(currentYear) ? /** @type {string} */ (MONTHS[Number(m.slice(5)) - 1]) : formatMonth(m))),
    option('eigen', 'Eigener Zeitraum'))
  when.value = chosen.preset
  when.addEventListener('change', () => {
    if (when.value === 'eigen') {
      const today = app.today()
      chosen.from = chosen.from || addDays(today, -29)
      chosen.to = chosen.to || today
    }
    chosen.preset = when.value
    app.render()
  })

  /** @param {'from'|'to'} key @param {string} label */
  const dateInput = (key, label) => {
    const input = el('input', { type: 'date', name: key, value: chosen[key], max: app.today() })
    input.addEventListener('change', () => {
      if (!isValidDate(input.value)) return
      chosen[key] = input.value
      if (chosen.from > chosen.to) [chosen.from, chosen.to] = [chosen.to, chosen.from]
      // Erst nach dem Wechsel des Feldes neu zeichnen, sonst verliert die Auswahl den Fokus.
      setTimeout(() => app.render())
    })
    return field(label, input)
  }

  return el('div', { class: 'stack' },
    ...compact(
      el('div', { class: 'row' }, el('span', { class: 'pill' }, who), el('span', { class: 'pill' }, when)),
      chosen.preset === 'eigen' && el('div', { class: 'range' }, dateInput('from', 'Von'), dateInput('to', 'Bis'))))
}

/** @param {string} value @param {string} label @param {string} [detail] */
const tile = (value, label, detail) => el('div', { class: 'tile card' },
  el('strong', {}, value), el('span', {}, label), detail ? el('small', {}, detail) : null)

/** @param {App} app @param {Filter} filter @param {string} measure @param {string} title @param {'bar'|'line'} kind */
function chart(app, filter, measure, title, kind) {
  const data = series(app.session.state, filter, measure)
  const heading = data.bucket === 'week' ? `${title}, je Woche` : title
  const max = kind === 'line' ? 10 : Math.max(0, ...data.points.map((p) => p.value ?? 0))
  const picked = el('p', { class: 'picked', 'aria-live': 'polite' }, 'Tippe auf einen Wert.')
  const geometry = chartGeometry(data, { kind, width: 320, height: 130, max })
  return el('section', { class: 'card chart' },
    el('h2', {}, measure === 'count' ? (data.bucket === 'week' ? 'Häufigkeit pro Woche' : 'Häufigkeit pro Tag') : heading),
    chartSvg(geometry, heading, (hit) => { picked.textContent = `${pointLabel(hit.date, data.bucket)}: ${formatNumber(hit.value)}` }),
    picked,
    el('details', {}, el('summary', {}, 'Als Tabelle zeigen'), chartTable(data)))
}

/** @param {App} app @param {Filter} filter */
function numbers(app, filter) {
  const r = summarize(app.session.state, filter)
  if (r.daysWithEntry === 0) return [el('p', { class: 'invite' }, EMPTY)]
  return compact(
    el('div', { class: 'tiles' },
      tile(String(r.total), 'Zwangshandlungen'),
      tile(String(r.daysWithEntry), 'Tage mit Eintrag'),
      tile(String(r.daysWithAny), 'Tage mit mindestens einer Handlung'),
      r.avgCount === null ? null : tile(formatNumber(r.avgCount), 'Ø je Tag', 'an Tagen mit notierter Anzahl'),
      ...r.scales.map((s) => tile(formatNumber(s.avg), `Ø ${s.name}`,
        `niedrigster ${s.min} · höchster ${s.max} · aus ${s.n === 1 ? '1 Eintrag' : `${s.n} Einträgen`}`))),
    r.countDays > 0 && chart(app, filter, 'count', 'Häufigkeit', 'bar'),
    ...r.scales.map((s) => chart(app, filter, s.id, `${s.name} (1–10)`, 'line')),
    filter.compulsionId === null && el('section', { class: 'card per-compulsion' },
      el('h2', {}, 'Anzahl je Bereich'),
      ...r.perCompulsion.map((c) => el('p', { class: 'line' }, el('span', {}, c.name), el('strong', {}, String(c.total))))),
    r.helpers.length > 0 && el('section', { class: 'card' },
      el('h2', {}, 'Was hat geholfen?'),
      ...r.helpers.map((h) => el('p', { class: 'line' },
        el('span', {}, h.name),
        el('span', { class: 'muted' }, `an ${h.days === 1 ? '1 Tag' : `${h.days} Tagen`}${h.avgResist === null ? '' : ` · Ø Standhalten ${formatNumber(h.avgResist)}`}`)))),
    el('p', { class: 'muted' }, 'Tage ohne Eintrag bleiben leer und zählen nicht mit.'))
}

const CARD_COLORS = { resisted: 'yellow', rarer: 'mint', scale: 'sky', helper: 'lilac', free: 'peach', looked: 'mint' }

/** @param {App} app @param {Filter} filter */
function brightSpots(app, filter) {
  const cards = highlights(app.session.state, filter)
  if (cards.length === 0) return [el('p', { class: 'invite' }, EMPTY)]
  return cards.map((c) => el('section', { class: 'highlight', 'data-color': CARD_COLORS[c.kind] }, el('h2', {}, c.title), el('p', {}, c.text)))
}

/** @param {App} app @param {import('../router.js').Params} params */
export function insightsScreen(app, { tab = 'zahlen' }) {
  const filter = currentFilter(app)
  /** @param {string} name @param {string} label */
  const toggle = (name, label) => el('button', {
    type: 'button',
    class: 'segment',
    'aria-current': tab === name ? 'page' : false,
    onclick: () => app.go(`#/auswertung/${name}`, { replace: true }),
  }, label)

  return el('div', { class: 'screen' },
    el('header', { class: 'head' },
      el('div', { class: 'segments' }, toggle('zahlen', 'Zahlen'), toggle('lichtblicke', 'Lichtblicke')),
      iconButton('settings', 'Einstellungen', () => app.go('#/einstellungen'))),
    el('main', { class: 'stack' },
      filterBar(app),
      ...(tab === 'zahlen' ? numbers(app, filter) : brightSpots(app, filter)),
      el('button', { type: 'button', class: 'button ghost', onclick: () => app.go('#/einstellungen/pdf') }, 'Als PDF teilen')),
    foot(nav(app, 'insights')))
}
