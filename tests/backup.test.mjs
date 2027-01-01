import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { backupHintDue, createBackup, NotABackupError, readBackup, withImported } from '../src/core/backup.js'
import { encryptJson, WrongPasswordError } from '../src/core/crypto.js'
import { createState, InvalidDataError, NewerVersionError } from '../src/core/model.js'
import { decemberState } from './fixtures/december.mjs'

const now = new Date(2027, 0, 10, 0, 30)
const password = 'geheim-123'

describe('Sicherung', () => {
  it('lässt sich hin und zurück lesen, ohne Klartext', async () => {
    const { name, text } = await createBackup(decemberState(), password, now)
    assert.equal(name, 'tagebuch-sicherung-2027-01-10.json')
    for (const word of ['Kontrollieren', 'Kurz abwarten', '2026-12']) assert.equal(text.includes(word), false, word)
    assert.equal(JSON.parse(text).kdf.iterations, 600000)
    assert.deepEqual(await readBackup(text, password), decemberState())
    await assert.rejects(readBackup(text, 'falsch-123'), WrongPasswordError)
  })

  it('erkennt fremde Dateien', async () => {
    for (const text of ['', 'kein json', '{"a":1}', '[]', 'null']) {
      await assert.rejects(readBackup(text, password), NotABackupError, text)
    }
  })

  it('friert bei unsinnigen Rundenzahlen nicht ein', async () => {
    const box = await encryptJson(createState(), password, 100000)
    for (const iterations of [1000, 99999, 5000001, 1e12, '600000']) {
      await assert.rejects(readBackup(JSON.stringify({ ...box, kdf: { ...box.kdf, iterations } }), password), NotABackupError, String(iterations))
    }
    await assert.rejects(readBackup(JSON.stringify({ ...box, data: '%%%' }), password), NotABackupError)
  })

  it('prüft auch den Inhalt', async () => {
    const newer = await encryptJson({ ...createState(), version: 2 }, password, 100000)
    await assert.rejects(readBackup(JSON.stringify(newer), password), NewerVersionError)
    await assert.rejects(readBackup(JSON.stringify({ ...newer, version: 2 }), password), NewerVersionError)
    const broken = await encryptJson({ version: 1 }, password, 100000)
    await assert.rejects(readBackup(JSON.stringify(broken), password), InvalidDataError)
  })

  it('lässt Sperre und Erinnerung wie auf diesem Gerät', () => {
    const current = createState()
    current.settings = { lock: true, reminderTime: '19:00', lastBackupAt: '2027-01-01', backupHintAt: null }
    const imported = decemberState()
    const result = withImported(current, imported)
    assert.deepEqual(result.settings, current.settings)
    assert.equal(result.entries.length, imported.entries.length)
  })
})

describe('Erinnerung an die Sicherung', () => {
  /** @param {Partial<ReturnType<typeof createState>['settings']>} settings */
  const state = (settings = {}) => {
    const s = decemberState()
    Object.assign(s.settings, settings)
    return s
  }

  it('erscheint nie ohne Einträge', () => {
    assert.equal(backupHintDue(createState(), '2027-06-01'), false)
  })

  it('erscheint 30 Tage nach dem ältesten Eintrag', () => {
    assert.equal(backupHintDue(state(), '2026-12-30'), false)
    assert.equal(backupHintDue(state(), '2026-12-31'), true)
  })

  it('zählt ab der letzten Sicherung', () => {
    assert.equal(backupHintDue(state({ lastBackupAt: '2027-01-01' }), '2027-01-30'), false)
    assert.equal(backupHintDue(state({ lastBackupAt: '2027-01-01' }), '2027-01-31'), true)
  })

  it('schweigt 30 Tage nach dem Wegklicken', () => {
    assert.equal(backupHintDue(state({ backupHintAt: '2027-01-05' }), '2027-02-03'), false)
    assert.equal(backupHintDue(state({ backupHintAt: '2027-01-05' }), '2027-02-04'), true)
  })
})
