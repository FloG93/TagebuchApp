/** Gemeinsames für die Ablauf-Tests: Server, Browser, Beispieldaten. */
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { preview } from 'vite'

const { chromium } = createRequire(import.meta.url)('playwright')

export async function startApp() {
  const server = await preview({ preview: { port: 4300 }, logLevel: 'silent' })
  const url = /** @type {string} */ (server.resolvedUrls?.local[0])
  const browser = await chromium.launch()
  return {
    url,
    /**
     * Neue, leere App.
     * @param {{ state?: object, today?: Date, preset?: object, width?: number, fontSize?: number }} [options]
     */
    async open({ state, today, preset, width = 384, fontSize } = {}) {
      const context = await browser.newContext({ viewport: { width, height: 800 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', hasTouch: true })
      const page = await context.newPage()
      page.setDefaultTimeout(5000)
      /** @type {string[]} */
      const errors = []
      page.on('pageerror', (/** @type {Error} */ e) => errors.push(e.message))
      page.on('console', (/** @type {any} */ m) => m.type() === 'error' && errors.push(m.text()))
      if (today) await page.clock.install({ time: today })
      if (preset) await page.addInitScript((/** @type {object} */ p) => Object.assign(window, { tagebuchVorgabe: p }), preset)
      if (fontSize) await page.addInitScript((/** @type {number} */ size) => addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = `${size}%` }), fontSize)
      if (state) {
        const text = JSON.stringify(state)
        const hull = JSON.stringify({ format: 'tagebuch-daten', revision: 1, checksum: createHash('sha256').update(text).digest('hex'), state: text })
        await page.addInitScript((/** @type {string} */ value) => {
          if (sessionStorage.getItem('gesetzt')) return
          localStorage.setItem('tagebuch.tagebuch-a.json', value)
          sessionStorage.setItem('gesetzt', '1')
        }, hull)
      }
      await page.goto(url)
      await page.waitForSelector('#app .screen')
      return { page, errors, close: () => context.close() }
    },
    async stop() {
      await browser.close()
      await new Promise((resolve) => server.httpServer.close(resolve))
    },
  }
}

/** Der gespeicherte Stand (neueste Datei). @param {any} page */
export async function storedState(page) {
  await page.waitForTimeout(150)
  return page.evaluate(() => {
    const hulls = ['a', 'b'].map((x) => localStorage.getItem(`tagebuch.tagebuch-${x}.json`)).filter(Boolean).map((t) => JSON.parse(/** @type {string} */ (t)))
    const newest = hulls.sort((x, y) => y.revision - x.revision)[0]
    return newest ? JSON.parse(newest.state) : null
  })
}
