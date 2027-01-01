import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addHelper, createState } from '../src/core/model.js'
import { openStore } from '../src/core/store.js'
import { sha256Hex } from '../src/core/crypto.js'
import { memoryFiles } from './fixtures/memory-files.mjs'

const A = 'tagebuch-a.json'
const B = 'tagebuch-b.json'
/** Zustand, den man am Namen der letzten Hilfe wiedererkennt. @param {string} name */
const marked = (name) => addHelper(createState(), name)
/** @param {import('../src/core/model.js').State} state */
const mark = (state) => state.helpers.at(-1)?.name

/** Zwei Speicherungen: „eins“ liegt in A, „zwei“ in B. */
async function saved() {
  const files = memoryFiles()
  const store = await openStore(files)
  await store.save(marked('eins'))
  await store.save(marked('zwei'))
  return { files, store }
}

describe('Ablage', () => {
  it('beginnt leer', async () => {
    const store = await openStore(memoryFiles())
    assert.equal(store.status, 'empty')
    assert.deepEqual(store.state, createState())
  })

  it('lädt den neuesten Stand', async () => {
    const { files } = await saved()
    const again = await openStore(files)
    assert.equal(again.status, 'ok')
    assert.equal(mark(again.state), 'zwei')
    assert.deepEqual([...files.data.keys()].sort(), [A, B])
    const hull = JSON.parse(files.data.get(B) ?? '')
    assert.deepEqual([hull.format, hull.revision, typeof hull.state], ['tagebuch-daten', 2, 'string'])
  })

  it('nimmt den vorherigen Stand, wenn die neueste Datei abgeschnitten ist', async () => {
    const { files } = await saved()
    files.data.set(B, (files.data.get(B) ?? '').slice(0, 40))
    const again = await openStore(files)
    assert.equal(again.status, 'ok')
    assert.equal(mark(again.state), 'eins')
    await again.save(marked('drei'))
    assert.equal(mark((await openStore(files)).state), 'drei')
    assert.equal(JSON.parse(files.data.get(A) ?? '').revision, 1, 'die heile Datei blieb unberührt')
  })

  it('erkennt einen veränderten Inhalt an der Prüfsumme', async () => {
    const { files } = await saved()
    files.data.set(B, (files.data.get(B) ?? '').replace('zwei', 'zwoi'))
    assert.equal(mark((await openStore(files)).state), 'eins')
  })

  it('überschreibt nichts, wenn beide Dateien kaputt sind', async () => {
    const files = memoryFiles()
    files.data.set(A, 'kaputt a')
    files.data.set(B, '{"format":')
    const store = await openStore(files)
    assert.equal(store.status, 'corrupt')
    await assert.rejects(store.save(createState()))
    assert.deepEqual([files.data.get(A), files.data.get(B), files.writes.length], ['kaputt a', '{"format":', 0])
  })

  it('hebt kaputte Dateien beim Neubeginn auf', async () => {
    const files = memoryFiles()
    files.data.set(A, 'kaputt a')
    files.data.set(B, 'kaputt b')
    const store = await openStore(files)
    await store.recover(marked('neu'))
    assert.equal(files.data.get('tagebuch-defekt-a.json'), 'kaputt a')
    assert.equal(files.data.get('tagebuch-defekt-b.json'), 'kaputt b')
    assert.equal(store.status, 'ok')
    await store.save(marked('weiter'))
    assert.equal(mark((await openStore(files)).state), 'weiter')
  })

  it('lässt Daten einer neueren Version in Ruhe', async () => {
    const files = memoryFiles()
    const state = JSON.stringify({ ...createState(), version: 2 })
    const text = JSON.stringify({ format: 'tagebuch-daten', revision: 1, checksum: await sha256Hex(new TextEncoder().encode(state)), state })
    files.data.set(A, text)
    const store = await openStore(files)
    assert.equal(store.status, 'newer')
    await assert.rejects(store.save(createState()))
    await assert.rejects(store.recover(createState()))
    assert.equal(files.data.get(A), text)
  })

  it('fasst schnelle Speicherungen zusammen', async () => {
    const files = memoryFiles()
    const store = await openStore(files)
    await Promise.all(Array.from({ length: 50 }, (_, i) => store.save(marked(`Stand ${i}`))))
    assert.ok(files.writes.length <= 3, `${files.writes.length} Schreibvorgänge`)
    assert.equal(mark((await openStore(files)).state), 'Stand 49')
  })

  it('schreibt nach einem Fehler dieselbe Datei erneut', async () => {
    const { files, store } = await saved()
    const good = files.data.get(B)
    files.cut()
    await assert.rejects(store.save(marked('drei')))
    await store.save(marked('vier'))
    assert.deepEqual(files.writes.slice(-2), [A, A])
    assert.equal(files.data.get(B), good)
    assert.equal(mark((await openStore(files)).state), 'vier')
  })

  it('wartet mit flush auf das Schreiben', async () => {
    const files = memoryFiles()
    const store = await openStore(files)
    void store.save(marked('eins'))
    await store.flush()
    assert.equal(files.data.size, 1)
  })

  it('löscht alles, auch Zwischenstände', async () => {
    const { files, store } = await saved()
    files.data.set('tagebuch-defekt-a.json', 'alt')
    files.data.set('tagebuch-defekt-b.json', 'alt')
    void store.save(marked('noch unterwegs'))
    assert.deepEqual(await store.wipe(), createState())
    assert.deepEqual([...files.data.keys()].sort(), [A, B])
    for (const text of files.data.values()) assert.deepEqual(JSON.parse(JSON.parse(text).state), createState())
    assert.deepEqual(store.state, createState())
  })
})
