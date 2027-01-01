/** Runde Knöpfe und Kopfzeilen. */
import { el } from './dom.js'
import { icon } from './icons.js'

/** @param {Parameters<typeof icon>[0]} name @param {string} label @param {() => void} onclick */
export function iconButton(name, label, onclick) {
  return el('button', { type: 'button', class: 'icon-button', 'aria-label': label, onclick }, icon(name, 20))
}
