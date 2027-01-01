/** Ein Eintrag je Bereich und Tag. Jede Änderung wird sofort gespeichert. */
import { formatDay } from '../../core/dates.js'
import { deleteEntry, getEntry, LIMITS, parseCount, setEntry, stepCount } from '../../core/model.js'
import { compact, el, field, once, openSheet, textArea, textInput } from '../dom.js'
import { iconButton } from '../header.js'
import { icon } from '../icons.js'
import { foot } from '../nav.js'
import { ratingRow } from '../rating.js'
import { helperSheet } from './helper-sheet.js'
import { scaleSheet } from './scale-sheet.js'

/** @typedef {import('../../core/model.js').Scale} Scale */

const NOTE_DELAY_MS = 400

/** Überschrift und Beschriftung der Enden. @param {Scale} scale */
export function scaleTexts(scale) {
  if (scale.id === 'resist') return { label: 'Konnte ich standhalten?', low: 'gar nicht', high: 'sehr gut' }
  if (scale.tenIs === 'good') return { label: scale.name, low: 'wenig', high: 'viel' }
  return { label: scale.name, low: 'kaum', high: 'sehr stark' }
}

/** @param {import('../app.js').App} app @param {import('../router.js').Params} params */
export function entryScreen(app, { date = app.today(), id = '' }) {
  const compulsion = /** @type {import('../../core/model.js').Compulsion} */ (app.session.state.compulsions.find((c) => c.id === id))
  const group = `entry:${date}:${id}`
  const label = `Eintrag ${compulsion.name}, ${formatDay(date)}`
  const entry = () => getEntry(app.session.state, date, id)

  /** @param {import('../../core/model.js').EntryPatch} patch */
  function change(patch) {
    flushNote()
    void app.session.commit(setEntry(app.session.state, date, id, patch), { label, group })
    draw()
  }

  // ---- Notiz: verzögert speichern, beim Verlassen sofort ----
  /** Noch nicht gespeicherter Text. @type {string | null} */
  let pending = null
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let noteTimer
  function flushNote() {
    clearTimeout(noteTimer)
    if (pending === null) return
    const note = pending
    pending = null
    const existed = entry() !== null
    void app.session.commit(setEntry(app.session.state, date, id, { note }), { label, group })
    // Erst jetzt gibt es den Eintrag (oder nicht mehr): Löschknopf nachziehen.
    if (existed !== (entry() !== null)) drawActions()
  }
  const area = textArea({
    value: entry()?.note ?? '',
    rows: 4,
    onInput: (text) => {
      pending = text
      clearTimeout(noteTimer)
      noteTimer = setTimeout(flushNote, NOTE_DELAY_MS)
    },
  })
  area.maxLength = LIMITS.note
  area.addEventListener('blur', flushNote)
  const note = el('section', { class: 'card', hidden: !entry()?.note }, field('Notiz', area))

  app.onPause(flushNote)
  app.onLeave(() => {
    flushNote()
    app.session.endGroup()
    void app.session.flush()
  })
  app.keepOnResume()

  // ---- Veränderliche Teile ----
  const values = el('div', { class: 'stack' })
  const actions = el('div', { class: 'stack' })

  function typeCount() {
    let text = String(entry()?.count ?? '')
    /** @type {() => void} */
    let close = () => {}
    const error = el('p', { class: 'error', role: 'alert' })
    const input = textInput({ value: text, mode: 'numeric', onInput: (v) => { text = v } })
    const apply = () => {
      const count = parseCount(text)
      if (count === undefined) {
        error.textContent = `Bitte 0 bis ${LIMITS.count}`
        return
      }
      close()
      change({ count })
    }
    close = openSheet(el('form', { class: 'stack', onsubmit: (/** @type {Event} */ event) => {
      event.preventDefault()
      apply()
    } },
      el('h2', {}, 'Wie oft?'),
      field('Anzahl', input),
      error,
      el('button', { type: 'submit', class: 'button primary' }, 'Übernehmen')))
  }

  function drawValues() {
    const current = entry()
    const count = current?.count ?? null
    const { state } = app.session
    const chosen = current?.helperIds ?? []
    const helpers = state.helpers.filter((h) => !h.archived || chosen.includes(h.id))
    /** @param {-1|1} direction */
    const step = (direction) => el('button', {
      type: 'button',
      class: 'step',
      'aria-label': direction === 1 ? 'Mehr' : 'Weniger',
      onclick: once(() => change({ count: stepCount(entry()?.count ?? null, direction) })),
    }, icon(direction === 1 ? 'plus' : 'minus'))

    values.replaceChildren(
      el('section', { class: 'card counter' },
        el('h2', {}, 'Wie oft?'),
        el('div', { class: 'counter-controls' },
          step(-1),
          el('button', { type: 'button', class: 'count-value', onclick: typeCount }, count === null ? '–' : String(count)),
          step(1))),
      ...state.scales.filter((s) => s.active).sort((a, b) => a.order - b.order).map((scale) => ratingRow({
        ...scaleTexts(scale),
        tenIs: scale.tenIs,
        value: current?.ratings[scale.id] ?? null,
        onChange: (value) => change({ ratings: { [scale.id]: value } }),
      })),
      el('section', { class: 'card' },
        el('h2', {}, 'Was hat geholfen?'),
        el('div', { class: 'chips' },
          ...helpers.map((h) => {
            const on = chosen.includes(h.id)
            return el('button', {
              type: 'button',
              class: 'chip',
              'aria-pressed': String(on),
              onclick: once(() => {
                const ids = entry()?.helperIds ?? []
                change({ helperIds: on ? ids.filter((x) => x !== h.id) : [...ids, h.id] })
              }),
            }, on ? icon('check', 18) : null, h.name)
          }),
          el('button', { type: 'button', class: 'chip', onclick: () => {
            flushNote()
            helperSheet(app, (helperId) => change({ helperIds: [...(entry()?.helperIds ?? []), helperId] }), { label, group })
          } }, '+ Neu'))))
  }

  function drawActions() {
    actions.replaceChildren(...compact(
      el('div', { class: 'row' },
        note.hidden
          ? el('button', { type: 'button', class: 'chip', onclick: () => {
            note.hidden = false
            drawActions()
            area.focus()
          } }, '+ Notiz')
          : el('span'),
        el('button', { type: 'button', class: 'chip', onclick: () => {
          flushNote()
          scaleSheet(app, { step: { label, group }, done: draw })
        } }, '+ Eigene Skala')),
      el('button', { type: 'button', class: 'button ghost', onclick: once(() => change({ count: 0 })) }, 'Kein Zwang an diesem Tag'),
      entry() !== null && el('button', { type: 'button', class: 'link', onclick: once(async () => {
        clearTimeout(noteTimer)
        flushNote()
        app.session.endGroup()
        await app.session.commit(deleteEntry(app.session.state, date, id), { label: `${label} gelöscht` })
        app.back()
        app.notifyDeleted('Eintrag gelöscht')
      }, { keep: true }) }, 'Eintrag löschen')))
  }

  function draw() {
    drawValues()
    drawActions()
  }
  draw()

  return el('div', { class: 'screen' },
    el('header', { class: 'head' },
      el('div', {}, el('h1', {}, compulsion.name), el('p', { class: 'muted' }, formatDay(date))),
      iconButton('close', 'Schließen', () => app.back())),
    el('main', { class: 'stack' }, values, note, actions),
    foot(el('div', { class: 'actions' },
      el('button', { type: 'button', class: 'button primary', onclick: () => app.back() }, 'Fertig'))))
}
