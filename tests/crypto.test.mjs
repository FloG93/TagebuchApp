import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { decryptJson, encryptJson, sha256Hex, WrongPasswordError } from '../src/core/crypto.js'

describe('Verschlüsselung', () => {
  it('verschlüsselt und entschlüsselt Umlaute und Emojis', async () => {
    const box = await encryptJson({ note: 'Tür geprüft 🌱' }, 'geheim-123', 1000)
    assert.equal(JSON.stringify(box).includes('Tür'), false)
    assert.equal(box.format, 'tagebuch-sicherung')
    assert.deepEqual(await decryptJson(box, 'geheim-123'), { note: 'Tür geprüft 🌱' })
  })

  it('meldet ein falsches Passwort', async () => {
    const box = await encryptJson({ a: 1 }, 'geheim-123', 1000)
    await assert.rejects(decryptJson(box, 'falsch-123'), WrongPasswordError)
  })

  it('bildet SHA-256 als Hex', async () => {
    assert.equal(await sha256Hex(new TextEncoder().encode('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad')
  })
})
