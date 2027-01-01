import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// Nur beim Bauen: Im Entwicklungsserver würde die Richtlinie das Nachladen sperren.
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'"

/** @type {import('vite').Plugin} */
const contentSecurityPolicy = {
  name: 'inhaltsrichtlinie',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
}

export default defineConfig({
  plugins: [contentSecurityPolicy],
  define: { __APP_VERSION__: JSON.stringify(version) },
  // Die APK liefert die Dateien selbst aus.
  base: './',
})
