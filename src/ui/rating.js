/** Eine Skala von 1 bis 10. Nochmaliger Tipp auf die gewählte Zahl leert sie. */
import { el, once } from './dom.js'

/**
 * @param {object} options
 * @param {string} options.label
 * @param {'good'|'burden'} options.tenIs
 * @param {string} options.low
 * @param {string} options.high
 * @param {number | null} options.value
 * @param {(value: number | null) => void} options.onChange
 * @returns {HTMLElement}
 */
export function ratingRow({ label, tenIs, low, high, value, onChange }) {
  return el('section', { class: 'card rating', role: 'group', 'aria-label': label, 'data-ten-is': tenIs },
    el('h2', {}, label),
    el('div', { class: 'rating-values' }, ...Array.from({ length: 10 }, (_, i) => {
      const n = i + 1
      return el('button', {
        type: 'button',
        class: 'rating-value',
        'aria-pressed': String(value === n),
        onclick: once(() => onChange(value === n ? null : n)),
      }, String(n))
    })),
    el('div', { class: 'rating-ends' }, el('span', {}, low), el('span', {}, high)))
}
