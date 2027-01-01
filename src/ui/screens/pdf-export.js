/** PDF zusammenstellen und teilen. */
import { bytesToBase64 } from '../../core/crypto.js'
import { isValidDate } from '../../core/dates.js'
import { buildPdfModel, defaultPdfOptions, pdfFileName } from '../../core/pdf-model.js'
import { el, field, once, textInput } from '../dom.js'
import { currentFilter } from './insights.js'

const SECTION_NAMES = /** @type {const} */ ([
  ['highlights', 'Lichtblicke'],
  ['numbers', 'Zahlen'],
  ['charts', 'Diagramme'],
  ['days', 'Tagesliste'],
  ['notes', 'Notizen'],
])

/** @param {string} label @param {boolean} checked @param {(on: boolean) => void} onChange */
function check(label, checked, onChange) {
  const box = el('input', { type: 'checkbox', checked })
  box.addEventListener('change', () => onChange(box.checked))
  return el('label', { class: 'check' }, box, el('span', {}, label))
}

/** @param {import('../app.js').App} app */
export function pdfSection(app) {
  const { state } = app.session
  if (state.compulsions.length === 0) return [el('p', {}, 'Lege zuerst einen Bereich an.')]
  // Auswahl wie in der Auswertung, Notizen immer erst aus.
  const filter = currentFilter(app)
  const options = defaultPdfOptions(state, filter)
  const chosen = new Set(options.compulsionIds)
  const suggested = options.title
  let title = ''
  const error = el('p', { class: 'error', role: 'alert' })
  const status = el('p', { class: 'muted', role: 'status' })

  /** @param {'from'|'to'} key */
  const dateInput = (key) => {
    const input = el('input', { type: 'date', value: options.range[key], max: app.today() })
    input.addEventListener('change', () => { options.range = { ...options.range, [key]: input.value } })
    return input
  }
  const titleInput = textInput({ value: '', placeholder: suggested, onInput: (v) => { title = v } })
  titleInput.maxLength = 60

  const share = once(async () => {
    error.textContent = ''
    const { from, to } = options.range
    if (!isValidDate(from) || !isValidDate(to)) {
      error.textContent = 'Bitte wähle den Zeitraum.'
      return
    }
    if (chosen.size === 0) {
      error.textContent = 'Bitte wähle mindestens einen Bereich.'
      return
    }
    const range = from <= to ? { from, to } : { from: to, to: from }
    status.textContent = 'Einen Moment …'
    try {
      // Erst jetzt laden: Die PDF-Bibliothek ist groß.
      const [{ jsPDF }, { renderPdf }, { loadFonts }] = await Promise.all([import('jspdf'), import('../../pdf/render.js'), import('../../pdf/fonts.js')])
      const base = defaultPdfOptions(app.session.state, { compulsionId: filter.compulsionId, range })
      const model = buildPdfModel(app.session.state, { ...base, compulsionIds: [...chosen], sections: options.sections, title: title.trim() || base.title })
      const doc = renderPdf(model, jsPDF, await loadFonts())
      const base64 = bytesToBase64(new Uint8Array(doc.output('arraybuffer')))
      const result = await app.platform.shareFile({ name: pdfFileName(range), mime: 'application/pdf', base64 })
      status.textContent = result === 'shared' ? 'PDF weitergegeben.' : ''
    } catch {
      status.textContent = ''
      error.textContent = 'Das PDF ließ sich nicht erstellen.'
    }
  })

  return [
    el('div', { class: 'range' }, field('Von', dateInput('from')), field('Bis', dateInput('to'))),
    el('fieldset', { class: 'card' }, el('legend', {}, 'Bereiche'),
      ...[...state.compulsions].sort((a, b) => Number(a.archived) - Number(b.archived) || a.order - b.order).map((c) =>
        check(c.archived ? `${c.name} (archiviert)` : c.name, chosen.has(c.id), (on) => (on ? chosen.add(c.id) : chosen.delete(c.id))))),
    el('fieldset', { class: 'card' }, el('legend', {}, 'Abschnitte'),
      ...SECTION_NAMES.map(([key, label]) => check(label, options.sections[key], (on) => { options.sections[key] = on }))),
    field('Titel', titleInput, 'Dein Name steht nur im PDF, wenn du ihn hier einträgst.'),
    el('p', { class: 'notice' }, 'Das PDF ist nicht geschützt. Wer die Datei hat, kann sie lesen.'),
    error,
    status,
    el('button', { type: 'button', class: 'button primary', onclick: share }, 'PDF teilen'),
  ]
}
