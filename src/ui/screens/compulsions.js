/** Startseite: die Bereiche als farbige Bubbles. */
import { backupHintDue } from '../../core/backup.js'
import { deleteCompulsion, entriesOf, moveCompulsion, updateCompulsion } from '../../core/model.js'
import { compact, el, once, openSheet } from '../dom.js'
import { iconButton } from '../header.js'
import { icon } from '../icons.js'
import { foot, nav } from '../nav.js'

/** @typedef {import('../app.js').App} App */
/** @typedef {import('../../core/model.js').Compulsion} Compulsion */

/** @param {App} app */
export function compulsionsScreen(app) {
  const visible = app.session.state.compulsions.filter((c) => !c.archived).sort((a, b) => a.order - b.order)
  const add = el('button', { type: 'button', class: 'bubble-add', onclick: () => app.go('#/zwaenge/neu') }, '+ Neuer Bereich')

  return el('div', { class: 'screen' },
    el('header', { class: 'head' },
      el('h1', {}, 'Schön, dass', el('br'), 'du da bist'),
      iconButton('settings', 'Einstellungen', () => app.go('#/einstellungen'))),
    el('main', { class: 'stack' },
      ...compact(
        visible.length === 0 && el('p', { class: 'invite' }, 'Lege deinen ersten Bereich an, wenn du magst. Ein Name genügt.'),
        backupHintDue(app.session.state, app.today()) && backupCard(app),
        ...visible.map((c, i) => bubble(app, c, i, visible.length)),
        add)),
    foot(
      visible.length > 0 && el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'button primary', onclick: () => app.go(`#/tag/${app.today()}`) }, 'Heute eintragen')),
      nav(app, 'compulsions')))
}

/** @param {App} app */
function backupCard(app) {
  return el('section', { class: 'card stack' },
    el('p', {}, 'Magst du deine Einträge sichern? Dann gehen sie bei einem Handywechsel nicht verloren.'),
    el('div', { class: 'row' },
      el('button', { type: 'button', class: 'button ghost', onclick: () => app.go('#/einstellungen/sicherung') }, 'Sichern'),
      el('button', { type: 'button', class: 'button', onclick: once(async () => {
        const { state } = app.session
        await app.session.commit({ ...state, settings: { ...state.settings, backupHintAt: app.today() } }, { label: 'Hinweis ausgeblendet', undoable: false })
        app.render()
      }) }, 'Später')))
}

/** @param {App} app @param {Compulsion} c @param {number} index @param {number} total */
function bubble(app, c, index, total) {
  return el('div', { class: 'bubble', 'data-color': c.color },
    el('button', { type: 'button', class: 'bubble-open', onclick: () => app.go(`#/zwaenge/${c.id}`) },
      el('span', { class: 'bubble-name' }, c.name),
      c.tagline ? el('span', { class: 'bubble-tagline' }, c.tagline) : null),
    el('button', { type: 'button', class: 'bubble-more', 'aria-label': `Mehr zu ${c.name}`, onclick: () => menu(app, c, index, total) }, icon('more', 20)))
}

/** @param {App} app @param {Compulsion} c @param {number} index @param {number} total */
function menu(app, c, index, total) {
  /** @type {() => void} */
  let close = () => {}
  /** @param {string} label @param {() => unknown} run */
  const item = (label, run) => el('button', { type: 'button', class: 'button ghost', onclick: once(async () => {
    close()
    await run()
  }, { keep: true }) }, label)
  /** @param {-1|1} direction */
  const move = async (direction) => {
    await app.session.commit(moveCompulsion(app.session.state, c.id, direction), { label: `„${c.name}“ verschoben` })
    app.render()
  }
  close = openSheet(el('div', { class: 'stack' },
    ...compact(
      el('h2', {}, c.name),
      index > 0 && item('Nach oben', () => move(-1)),
      index < total - 1 && item('Nach unten', () => move(1)),
      item('Bearbeiten', () => app.go(`#/zwaenge/${c.id}/bearbeiten`)),
      item('Archivieren', () => archive(app, c)),
      item('Löschen', () => askDelete(app, c)),
    )))
}

/** @param {App} app @param {Compulsion} c */
async function archive(app, c) {
  await app.session.commit(updateCompulsion(app.session.state, c.id, { archived: true }), { label: `„${c.name}“ archiviert` })
  app.render()
  app.notifyDeleted(`„${c.name}“ archiviert`)
}

/** @param {App} app @param {Compulsion} c */
function askDelete(app, c) {
  const count = entriesOf(app.session.state, c.id).length
  const affected = count === 0 ? 'Es gibt noch keine Einträge dazu.'
    : `Dazu ${count === 1 ? 'gehört 1 Eintrag, der mit gelöscht wird' : `gehören ${count} Einträge, die mit gelöscht werden`}. Beim Archivieren bleibt alles erhalten.`
  /** @type {() => void} */
  let close = () => {}
  close = openSheet(el('div', { class: 'stack' },
    el('h2', {}, `„${c.name}“ löschen?`),
    el('p', {}, affected),
    el('button', { type: 'button', class: 'button primary', onclick: once(async () => {
      close()
      await archive(app, c)
    }, { keep: true }) }, 'Archivieren'),
    el('button', { type: 'button', class: 'button ghost', onclick: once(async () => {
      close()
      await app.session.commit(deleteCompulsion(app.session.state, c.id), { label: `„${c.name}“ gelöscht` })
      app.render()
      app.notifyDeleted(`„${c.name}“ gelöscht`)
    }, { keep: true }) }, 'Löschen'),
    el('button', { type: 'button', class: 'button ghost', onclick: () => close() }, 'Abbrechen')))
}
