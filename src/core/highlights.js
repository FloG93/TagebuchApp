/**
 * Die ermutigenden Karten. Jede beruht auf echten Einträgen; fehlende
 * Einträge zählen nie als gute Tage.
 */
import { halves } from './dates.js'
import { formatNumber } from './format.js'
import { dailyValues, entriesIn, mean, summarize } from './stats.js'

/** @typedef {import('./model.js').State} State */
/** @typedef {import('./stats.js').Filter} Filter */
/** @typedef {{ kind: 'resisted'|'rarer'|'scale'|'helper'|'free'|'looked', title: string, text: string }} Highlight */

const MAX_CARDS = 4
const MIN_VALUES = 5
const EPSILON = 1e-9

/**
 * Mittel der ersten und zweiten Hälfte; `null`, wenn eine zu wenig Werte hat.
 * @param {State} state @param {Filter} filter @param {string} measure
 */
function compare(state, filter, measure) {
  const [first, second] = halves(filter.range).map((range) => [...dailyValues(state, { ...filter, range }, measure).values()])
  if (!first || !second || first.length < MIN_VALUES || second.length < MIN_VALUES) return null
  return { before: mean(first), after: mean(second) }
}

/** @param {State} state @param {Filter} filter */
function freeDays(state, filter) {
  if (filter.compulsionId !== null) return [...dailyValues(state, filter, 'count').values()].filter((v) => v === 0).length
  // Bei „alle“ muss für jeden aktiven Bereich 0 notiert sein und nirgends mehr.
  const active = state.compulsions.filter((c) => !c.archived)
  if (active.length === 0) return 0
  const entries = entriesIn(state, filter)
  return [...dailyValues(state, filter, 'count')].filter(([date, sum]) =>
    sum === 0 && active.every((c) => entries.some((e) => e.date === date && e.compulsionId === c.id && e.count === 0))).length
}

/** @param {State} state @param {Filter} filter @returns {Highlight[]} */
export function highlights(state, filter) {
  const summary = summarize(state, filter)
  if (summary.daysWithEntry === 0) return []
  /** @type {Highlight[]} */
  const cards = []

  const resisted = [...dailyValues(state, filter, 'resist').values()].filter((v) => v >= 7 - EPSILON).length
  if (resisted > 0) {
    cards.push({
      kind: 'resisted',
      title: resisted === 1 ? 'An einem Tag konntest du gut standhalten.' : `An ${resisted} Tagen konntest du gut standhalten.`,
      text: resisted === 1 ? 'Das war ein Tag mit 7 oder mehr.' : 'Das waren Tage mit 7 oder mehr.',
    })
  }

  // Nur für einen einzelnen Bereich: Sonst sähen fehlende Einträge wie Fortschritt aus.
  const count = filter.compulsionId === null ? null : compare(state, filter, 'count')
  if (count && count.before > 0 && (count.before - count.after) / count.before >= 0.15 - EPSILON) {
    cards.push({
      kind: 'rarer',
      title: 'Es ist seltener geworden.',
      text: `In der ersten Hälfte waren es im Schnitt ${formatNumber(count.before)} am Tag, in der zweiten ${formatNumber(count.after)}.`,
    })
  }

  const [best] = summary.scales
    .flatMap((scale) => {
      const c = compare(state, filter, scale.id)
      if (!c) return []
      const gain = scale.tenIs === 'good' ? c.after - c.before : c.before - c.after
      return gain >= 1 - EPSILON ? [{ scale, ...c, gain }] : []
    })
    .sort((a, b) => b.gain - a.gain)
  if (best) {
    cards.push({
      kind: 'scale',
      title: `„${best.scale.name}“ ist ${best.scale.tenIs === 'good' ? 'gestiegen' : 'gesunken'}.`,
      text: `Anfangs im Schnitt ${formatNumber(best.before)}, zuletzt ${formatNumber(best.after)}.`,
    })
  }

  const helper = summary.helpers[0]
  if (helper && helper.days >= 2) {
    cards.push({
      kind: 'helper',
      title: `„${helper.name}“ hast du am häufigsten notiert.`,
      text: `An ${helper.days} Tagen stand es bei „Was hat geholfen?“.`,
    })
  }

  const free = freeDays(state, filter)
  if (free > 0) {
    cards.push({
      kind: 'free',
      title: free === 1 ? 'Ein Tag ganz ohne.' : `${free} Tage ganz ohne.`,
      text: 'Da hast du notiert: kein Zwang.',
    })
  }

  if (cards.length === 0) {
    const days = summary.daysWithEntry
    cards.push({
      kind: 'looked',
      title: days === 1 ? 'Du hast an einem Tag hingeschaut.' : `Du hast an ${days} Tagen hingeschaut.`,
      text: 'Auch schwere Tage gehören dazu.',
    })
  }
  return cards.slice(0, MAX_CARDS)
}
