import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nativeFiles } from '../src/platform/native.js'
import { createWebPlatform } from '../src/platform/web.js'

function memoryStorage() {
  /** @type {Map<string, string>} */
  const data = new Map()
  return {
    data,
    /** @param {string} k */
    getItem: (k) => data.get(k) ?? null,
    /** @param {string} k @param {string} v */
    setItem: (k, v) => void data.set(k, v),
    /** @param {string} k */
    removeItem: (k) => void data.delete(k),
  }
}

describe('Ersatz für den Browser', () => {
  it('liefert für eine fehlende Datei null', async () => {
    const { files } = createWebPlatform(memoryStorage())
    assert.equal(await files.read('fehlt.json'), null)
  })

  it('legt Dateien mit eigenem Präfix ab', async () => {
    const storage = memoryStorage()
    const { files } = createWebPlatform(storage)
    await files.write('a.json', 'Inhalt')
    assert.deepEqual([...storage.data], [['tagebuch.a.json', 'Inhalt']])
    assert.equal(await files.read('a.json'), 'Inhalt')
    await files.remove('a.json')
    assert.equal(await files.read('a.json'), null)
  })
})

describe('Dateien auf dem Handy', () => {
  /** @param {{ read: string|Error, listed: string[] }} behaviour */
  const fake = ({ read, listed }) => /** @type {any} */ ({
    readFile: async () => {
      if (read instanceof Error) throw read
      return { data: read }
    },
    readdir: async () => ({ files: listed.map((name) => ({ name })) }),
  })

  it('liest den Inhalt', async () => {
    assert.equal(await nativeFiles(fake({ read: 'x', listed: [] })).read('a.json'), 'x')
  })

  it('liefert null nur, wenn die Datei wirklich fehlt', async () => {
    assert.equal(await nativeFiles(fake({ read: new Error('weg'), listed: ['anderes'] })).read('a.json'), null)
  })

  it('wirft bei jedem anderen Lesefehler', async () => {
    await assert.rejects(nativeFiles(fake({ read: new Error('gesperrt'), listed: ['a.json'] })).read('a.json'), /gesperrt/)
  })
})
