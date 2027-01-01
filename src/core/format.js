/** Zahlen für die Anzeige. */

/** Höchstens eine Nachkommastelle, kaufmännisch gerundet. @param {number} x */
export function formatNumber(x) {
  return String(Math.round((x + 1e-9) * 10) / 10).replace('.', ',')
}

/** @param {number} count */
export function formatTimes(count) {
  return `${count}-mal`
}
