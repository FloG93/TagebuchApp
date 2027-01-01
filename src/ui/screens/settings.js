/** Einstellungen und ihre Unterseiten. */
import { deleteCompulsion, deleteHelper, deleteScale, entriesOf, ModelError, updateCompulsion, updateHelper, updateScale } from '../../core/model.js'
import { compact, el, once, toast } from '../dom.js'
import { iconButton } from '../header.js'
import { icon } from '../icons.js'
import { foot } from '../nav.js'
import { backupSection, wipeSection } from './backup.js'
import { confirmSheet } from './confirm-sheet.js'
import { helperSheet } from './helper-sheet.js'
import { nameSheet } from './name-sheet.js'
import { pdfSection } from './pdf-export.js'
import { aboutSection, helpSection, lockSection, reminderSection } from './protection.js'
import { scaleSheet } from './scale-sheet.js'

/** @typedef {import('../app.js').App} App */
/** @typedef {{ title: string, body: (app: App) => (Node | false | null)[] }} Section */

/** @param {number} n */
const entriesText = (n) => (n === 1 ? '1 Eintrag' : `${n} Einträge`)

/** Nach der Änderung speichern, neu zeichnen. @param {App} app @param {import('../../core/model.js').State} next @param {string} label */
async function apply(app, next, label) {
  await app.session.commit(next, { label })
  app.render()
}

/** @param {App} app @param {string} title @param {string} text @param {() => import('../../core/model.js').State} build @param {string} done */
function askDelete(app, title, text, build, done) {
  confirmSheet({
    title,
    text,
    confirm: 'Löschen',
    run: async () => {
      await apply(app, build(), done)
      app.notifyDeleted(done)
    },
  })
}

/** @param {string} title @param {string | null} detail @param {...(Node | null | false)} controls */
const row = (title, detail, ...controls) => el('li', { class: 'card item' },
  el('div', { class: 'item-text' }, el('strong', {}, title), detail ? el('small', { class: 'muted' }, detail) : null),
  el('div', { class: 'item-controls' }, ...controls))

/** @param {string} label @param {string} text @param {() => unknown} run */
const action = (label, text, run) => el('button', { type: 'button', class: 'link', 'aria-label': label, onclick: once(run) }, text)

/** @type {Section} */
const scales = {
  title: 'Skalen',
  body: (app) => [
    el('ul', { class: 'stack list' }, ...[...app.session.state.scales].sort((a, b) => a.order - b.order).map((s) => row(
      s.name,
      `10 = ${s.tenIs === 'good' ? 'gut' : 'belastend'}`,
      el('button', {
        type: 'button',
        class: 'chip',
        role: 'switch',
        'aria-checked': String(s.active),
        'aria-label': s.name,
        onclick: once(async () => {
          try {
            await apply(app, updateScale(app.session.state, s.id, { active: !s.active }), `Skala „${s.name}“ ${s.active ? 'aus' : 'ein'}geschaltet`)
          } catch (e) {
            if (!(e instanceof ModelError)) throw e
            toast(e.message)
          }
        }),
      }, s.active ? icon('check', 18) : null, s.active ? 'An' : 'Aus'),
      !s.builtin && action(`${s.name} ändern`, 'Ändern', () => scaleSheet(app, { scale: s })),
      !s.builtin && action(`${s.name} löschen`, 'Löschen', () => {
        const n = app.session.state.entries.filter((e) => e.ratings[s.id] !== undefined).length
        askDelete(app, `„${s.name}“ löschen?`,
          n === 0 ? 'Es gibt noch keine Werte dazu.' : `Die Werte in ${entriesText(n)} werden mit gelöscht. Ausschalten behält sie.`,
          () => deleteScale(app.session.state, s.id), `Skala „${s.name}“ gelöscht`)
      })))),
    el('button', { type: 'button', class: 'button ghost', onclick: () => scaleSheet(app) }, '+ Eigene Skala'),
  ],
}

/** @type {Section} */
const helpers = {
  title: 'Hilfen',
  body: (app) => [
    el('ul', { class: 'stack list' }, ...app.session.state.helpers.map((h) => row(h.name, null,
      action(`${h.name} ändern`, 'Ändern', () => nameSheet('Hilfe ändern', h.name, (name) => apply(app, updateHelper(app.session.state, h.id, { name }), `Hilfe „${h.name}“ geändert`))),
      action(`${h.name} löschen`, 'Löschen', () => {
        const n = app.session.state.entries.filter((e) => e.helperIds.includes(h.id)).length
        askDelete(app, `„${h.name}“ löschen?`,
          n === 0 ? 'Sie ist noch nirgends notiert.' : `Sie ist in ${entriesText(n)} notiert und wird dort mit entfernt.`,
          () => deleteHelper(app.session.state, h.id), `Hilfe „${h.name}“ gelöscht`)
      })))),
    el('button', { type: 'button', class: 'button ghost', onclick: () => helperSheet(app, () => app.render()) }, '+ Neue Hilfe'),
  ],
}

/** @type {Section} */
const archive = {
  title: 'Archiv',
  body: (app) => {
    const list = app.session.state.compulsions.filter((c) => c.archived)
    if (list.length === 0) return [el('p', {}, 'Hier liegen archivierte Bereiche. Gerade ist keiner dabei.')]
    return [el('ul', { class: 'stack list' }, ...list.map((c) => {
      const n = entriesOf(app.session.state, c.id).length
      return row(c.name, entriesText(n),
        action(`${c.name} wiederherstellen`, 'Wiederherstellen', () => apply(app, updateCompulsion(app.session.state, c.id, { archived: false }), `„${c.name}“ wiederhergestellt`)),
        action(`${c.name} löschen`, 'Löschen', () => askDelete(app, `„${c.name}“ löschen?`,
          n === 0 ? 'Es gibt noch keine Einträge dazu.' : `Dazu gehören ${entriesText(n)}. Sie werden mit gelöscht.`,
          () => deleteCompulsion(app.session.state, c.id), `„${c.name}“ gelöscht`)))
    }))]
  },
}

/** @type {Section} */
const steps = {
  title: 'Letzte Schritte',
  body: (app) => {
    const labels = app.session.labels()
    if (labels.length === 0) return [el('p', {}, 'In dieser Sitzung gibt es noch nichts zurückzunehmen.')]
    return [
      el('p', { class: 'muted' }, 'Neueste zuerst. Gilt, solange die App geöffnet bleibt.'),
      el('ol', { class: 'card step-list' }, ...labels.map((label) => el('li', {}, label))),
      el('button', { type: 'button', class: 'button primary', onclick: once(async () => {
        await app.session.undo()
        app.render()
      }) }, 'Neuesten Schritt zurücknehmen'),
    ]
  },
}

/** @type {Section} */
const backup = { title: 'Sicherung', body: backupSection }

/** @type {Section} */
const pdf = { title: 'PDF', body: pdfSection }

/** @type {Section} */
const wipe = { title: 'Alles löschen', body: wipeSection }

/** @type {Section} */
const lock = { title: 'App-Sperre', body: lockSection }
/** @type {Section} */
const reminder = { title: 'Erinnerung', body: reminderSection }
/** @type {Section} */
const help = { title: 'Hilfe', body: helpSection }
/** @type {Section} */
const about = { title: 'Über die App', body: aboutSection }

/** @type {Record<string, Section>} */
const SECTIONS = { skalen: scales, hilfen: helpers, sperre: lock, erinnerung: reminder, sicherung: backup, pdf, archiv: archive, schritte: steps, hilfe: help, ueber: about, loeschen: wipe }

/** @param {App} app @param {import('../router.js').Params} params */
export function settingsScreen(app, { section }) {
  const chosen = section ? SECTIONS[section] : undefined
  const body = chosen
    ? compact(...chosen.body(app))
    : Object.entries(SECTIONS).map(([key, s]) => el('button', { type: 'button', class: 'menu', onclick: () => app.go(`#/einstellungen/${key}`) },
      el('span', {}, s.title), icon('right', 20)))
  return el('div', { class: 'screen' },
    el('header', { class: 'head' },
      iconButton('back', 'Zurück', () => app.back(chosen ? '#/einstellungen' : undefined)),
      el('h1', {}, chosen?.title ?? 'Einstellungen')),
    el('main', { class: 'stack' }, ...body),
    foot())
}
