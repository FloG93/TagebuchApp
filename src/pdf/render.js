/** Zeichnet das PDF: A4 hoch, hell und farbig, Noto Sans eingebettet. */
import { chartGeometry } from '../ui/charts.js'

/** @typedef {import('../core/pdf-model.js').PdfModel} PdfModel */
/** @typedef {import('../core/pdf-model.js').Block} Block */
/** @typedef {InstanceType<typeof import('jspdf').jsPDF>} Doc */

export const MARGIN = 15
const PAGE = { width: 210, height: 297 }
const WIDTH = PAGE.width - 2 * MARGIN
/** Darunter steht nur noch die Seitenzahl. */
const BOTTOM = PAGE.height - 18

const SURFACE = { mint: '#bfe8df', peach: '#ffd9b8', lilac: '#dcd3f7', yellow: '#ffe79a', sky: '#c9e4fb', rose: '#fbd3e2' }
const CARD_COLOR = { resisted: SURFACE.yellow, rarer: SURFACE.mint, scale: SURFACE.sky, helper: SURFACE.lilac, free: SURFACE.peach, looked: SURFACE.mint }
const TEXT = '#23343a'
const MUTED = '#566a70'
const CHART = '#0f8f7f'
const GRID = '#e6e1d7'

/** Zeilenhöhe in mm zur Schriftgröße in Punkt. @param {number} size */
const lineHeight = (size) => size * 0.47

/**
 * @param {PdfModel} model
 * @param {typeof import('jspdf').jsPDF} JsPDF
 * @param {{ regular: string, bold: string }} fonts TTF als Base64
 */
export function renderPdf(model, JsPDF, fonts) {
  const doc = new JsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait', compress: true })
  doc.addFileToVFS('NotoSans-Regular.ttf', fonts.regular)
  doc.addFont('NotoSans-Regular.ttf', 'Noto', 'normal')
  doc.addFileToVFS('NotoSans-Bold.ttf', fonts.bold)
  doc.addFont('NotoSans-Bold.ttf', 'Noto', 'bold')
  doc.setProperties({ title: model.title })
  let y = MARGIN

  /** @param {number} size @param {'normal'|'bold'} [weight] @param {string} [color] */
  const style = (size, weight = 'normal', color = TEXT) => {
    doc.setFont('Noto', weight)
    doc.setFontSize(size)
    doc.setTextColor(color)
  }
  /** Umbricht mit der gerade gesetzten Schrift. @param {string} text @param {number} width @returns {string[]} */
  const wrap = (text, width) => doc.splitTextToSize(text, width)

  const newPage = () => {
    doc.addPage()
    y = MARGIN
  }
  /** @param {number} height */
  const room = (height) => {
    if (y + height > BOTTOM) newPage()
  }
  /** Überschrift nie allein am Seitenende. @param {string} text @param {number} following Höhe des ersten Inhalts */
  const heading = (text, following) => {
    style(13, 'bold')
    const lines = wrap(text, WIDTH)
    room(lines.length * lineHeight(13) + 3 + following)
    style(13, 'bold')
    for (const line of lines) {
      y += lineHeight(13)
      doc.text(line, MARGIN, y)
    }
    y += 3
  }

  /** Farbige Kopffläche. @param {string} subtitle @param {string} color */
  const header = (subtitle, color) => {
    style(20, 'bold')
    const title = wrap(model.title, WIDTH)
    style(11)
    const sub = wrap(subtitle, WIDTH)
    const height = 12 + title.length * lineHeight(20) + sub.length * lineHeight(11) + 4
    doc.setFillColor(color)
    doc.rect(0, 0, PAGE.width, height, 'F')
    y = 10
    style(20, 'bold')
    for (const line of title) {
      y += lineHeight(20)
      doc.text(line, MARGIN, y)
    }
    y += 1
    style(11)
    for (const line of sub) {
      y += lineHeight(11)
      doc.text(line, MARGIN, y)
    }
    y = height + 6
  }

  /** @param {Extract<Block, { type: 'highlights' }>} block */
  const drawHighlights = ({ cards }) => {
    for (const card of cards) {
      style(11, 'bold')
      const title = wrap(card.title, WIDTH - 10)
      style(9.5)
      const text = wrap(card.text, WIDTH - 10)
      const height = title.length * lineHeight(11) + text.length * lineHeight(9.5) + 6
      room(height)
      doc.setFillColor(CARD_COLOR[card.kind])
      doc.roundedRect(MARGIN, y, WIDTH, height, 4, 4, 'F')
      let line = y + 1.5
      style(11, 'bold')
      for (const t of title) doc.text(t, MARGIN + 5, (line += lineHeight(11)))
      style(9.5)
      for (const t of text) doc.text(t, MARGIN + 5, (line += lineHeight(9.5)))
      y += height + 2.5
    }
    y += 2
  }

  /** @param {Extract<Block, { type: 'numbers' }>} block */
  const drawNumbers = ({ tiles, helpers }) => {
    const columns = 3
    const width = WIDTH / columns
    for (let start = 0; start < tiles.length; start += columns) {
      const row = tiles.slice(start, start + columns).map((tile) => {
        style(9)
        return { ...tile, lines: [...wrap(tile.label, width - 4), ...(tile.detail ? wrap(tile.detail, width - 4) : [])] }
      })
      const height = 10 + Math.max(...row.map((t) => t.lines.length)) * lineHeight(9) + 3
      room(height)
      row.forEach((tile, i) => {
        const x = MARGIN + i * width
        style(18, 'bold')
        doc.text(tile.value, x, y + 7)
        style(9, 'normal', MUTED)
        let line = y + 8
        for (const t of tile.lines) doc.text(t, x, (line += lineHeight(9)))
      })
      y += height
    }
    if (helpers.length) {
      y += 1
      heading('Was hat geholfen?', lineHeight(10))
      for (const helper of helpers) {
        style(10)
        for (const line of wrap(helper, WIDTH)) {
          room(lineHeight(10))
          style(10)
          doc.text(line, MARGIN, (y += lineHeight(10)))
        }
      }
    }
    y += 5
  }

  /** @param {Extract<Block, { type: 'chart' }>} block */
  const drawChart = ({ title, kind, series }) => {
    const max = kind === 'line' ? 10 : Math.max(0, ...series.points.map((p) => p.value ?? 0))
    const g = chartGeometry(series, { kind, width: 360, height: 100, max })
    const scale = WIDTH / g.width
    const height = g.height * scale
    heading(title, height)
    /** @param {number} x */
    const px = (x) => MARGIN + x * scale
    /** @param {number} v */
    const py = (v) => y + v * scale
    style(7, 'normal', MUTED)
    doc.setLineWidth(0.2)
    doc.setDrawColor(GRID)
    for (const tick of g.yTicks) {
      doc.line(px(g.plot.left), py(tick.y), px(g.plot.right), py(tick.y))
      doc.text(String(tick.value), px(g.plot.left) - 1.5, py(tick.y) + 0.9, { align: 'right' })
    }
    for (const tick of g.xTicks) doc.text(tick.label, px(tick.x), py(g.height - 3), { align: 'center' })
    doc.setFillColor(CHART)
    doc.setDrawColor(CHART)
    for (const b of g.bars) doc.rect(px(b.x), py(b.y), b.w * scale, b.h * scale, 'F')
    doc.setLineWidth(0.5)
    for (const z of g.zeros) doc.circle(px(z.cx), py(z.cy), 0.9, 'S')
    for (const segment of g.segments) {
      segment.slice(1).forEach((point, i) => {
        const from = /** @type {{ x: number, y: number }} */ (segment[i])
        doc.line(px(from.x), py(from.y), px(point.x), py(point.y))
      })
    }
    for (const d of g.dots) doc.circle(px(d.cx), py(d.cy), 0.9, 'F')
    y += height + 6
  }

  /** Datum links, Text rechts, über Seiten hinweg. @param {string} title @param {{ date: string, text: string }[]} rows */
  const drawRows = (title, rows) => {
    const indent = 34
    heading(title, 2 * lineHeight(9.5))
    for (const row of rows) {
      style(9.5)
      const lines = row.text.split('\n').flatMap((part) => (part ? wrap(part, WIDTH - indent) : ['']))
      room(Math.min(lines.length, 2) * lineHeight(9.5))
      style(9.5, 'bold')
      doc.text(row.date, MARGIN, y + lineHeight(9.5))
      for (const line of lines) {
        room(lineHeight(9.5))
        style(9.5)
        y += lineHeight(9.5)
        if (line) doc.text(line, MARGIN + indent, y)
      }
      y += 1.5
    }
    y += 4
  }

  model.parts.forEach((part, index) => {
    if (index > 0) newPage()
    header(part.subtitle, SURFACE[part.color])
    for (const block of part.blocks) {
      if (block.type === 'highlights') drawHighlights(block)
      else if (block.type === 'numbers') drawNumbers(block)
      else if (block.type === 'chart') drawChart(block)
      else if (block.type === 'days') drawRows('Tag für Tag', block.rows)
      else if (block.type === 'notes') drawRows('Notizen', block.rows)
      else {
        style(11)
        doc.text(block.text, MARGIN, (y += lineHeight(11)))
      }
    }
  })
  if (model.parts.length === 0) header('', SURFACE.mint)

  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page)
    style(8, 'normal', MUTED)
    doc.text(`Seite ${page} von ${pages}`, MARGIN, PAGE.height - 8)
  }
  return doc
}
