import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { addHelper } from '../src/core/model.js'
import { createSession } from '../src/core/session.js'
import { openStore } from '../src/core/store.js'
import { memoryFiles } from './fixtures/memory-files.mjs'

async function start() {
  const files = memoryFiles()
  return { files, session: createSession(await openStore(files)) }
}

/** @typedef {import('../src/core/session.js').Session} Session */
/** @param {Session} session @param {string} name @param {string} [group] */
const add = (session, name, group) => session.commit(addHelper(session.state, name), { label: name, ...(group ? { group } : {}) })
/** @param {Session} session */
const names = (session) => session.state.helpers.slice(3).map((h) => h.name)

describe('Sitzung', () => {
  it('speichert jeden Schritt', async () => {
    const { files, session } = await start()
    await add(session, 'a')
    assert.equal((await openStore(files)).state.helpers.length, 4)
  })

  it('merkt sich die letzten 20 Schritte, neueste zuerst', async () => {
    const { session } = await start()
    assert.equal(session.lastStep(), 0)
    for (let i = 1; i <= 25; i += 1) await add(session, `s${i}`)
    assert.equal(session.labels().length, 20)
    assert.equal(session.labels()[0], 's25')
    assert.equal(session.lastStep(), 25)
    assert.equal(await session.undo(), 's25')
    assert.equal(names(session).at(-1), 's24')
    assert.equal(session.lastStep(), 24)
  })

  it('fasst eine Gruppe zu einem Schritt zusammen', async () => {
    const { session } = await start()
    for (let i = 0; i < 5; i += 1) await add(session, `a${i}`, 'eintrag')
    assert.equal(session.labels().length, 1)
    session.endGroup()
    await add(session, 'b', 'eintrag')
    assert.equal(session.labels().length, 2)
    await session.undo()
    await session.undo()
    assert.deepEqual(names(session), [])
    assert.equal(await session.undo(), null)
  })

  it('lässt Einstellungen beim Zurücknehmen stehen', async () => {
    const { session } = await start()
    await add(session, 'a')
    await session.commit({ ...session.state, settings: { ...session.state.settings, lock: true } }, { label: 'Sperre', undoable: false })
    assert.equal(session.labels().length, 1)
    await session.undo()
    assert.deepEqual([names(session), session.state.settings.lock], [[], true])
  })

  it('vergisst nach „Alles löschen“ alle Schritte', async () => {
    const { session } = await start()
    await add(session, 'a')
    await session.wipe()
    assert.deepEqual([session.labels(), names(session), session.lastStep()], [[], [], 0])
  })

  it('behält den Stand, wenn das Speichern scheitert, und meldet es', async () => {
    const { files, session } = await start()
    let errors = 0
    session.onSaveError(() => { errors += 1 })
    files.fail()
    await add(session, 'a')
    assert.deepEqual([names(session), errors, session.saveFailed], [['a'], 1, true])
    await session.flush()
    assert.equal(session.saveFailed, false)
    assert.equal((await openStore(files)).state.helpers.length, 4)
  })

  it('meldet Änderungen, bis man sich abmeldet', async () => {
    const { session } = await start()
    let changes = 0
    const off = session.onChange(() => { changes += 1 })
    await add(session, 'a')
    off()
    await add(session, 'b')
    assert.equal(changes, 1)
  })

  it('beginnt nach kaputten Dateien neu', async () => {
    const files = memoryFiles()
    files.data.set('tagebuch-a.json', 'kaputt')
    const session = createSession(await openStore(files))
    assert.equal(session.status, 'corrupt')
    await session.recover(addHelper(session.state, 'neu'))
    assert.deepEqual([session.status, names(session), session.labels()], ['ok', ['neu'], []])
  })
})
