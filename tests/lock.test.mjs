import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createLock } from '../src/core/lock.js'

function setup(on = true) {
  let time = 1_000_000
  let enabled = on
  const lock = createLock({ enabled: () => enabled, now: () => time })
  return {
    lock,
    /** @param {number} seconds */
    away(seconds) {
      lock.onPause()
      time += seconds * 1000
      lock.onResume()
    },
    /** @param {boolean} value */
    enable(value) { enabled = value },
  }
}

describe('App-Sperre', () => {
  it('sperrt beim Start, wenn eingeschaltet', () => {
    assert.equal(setup().lock.locked, true)
    assert.equal(setup(false).lock.locked, false)
  })

  it('sperrt erst nach 60 Sekunden im Hintergrund', () => {
    const { lock, away } = setup()
    lock.unlocked()
    away(59)
    assert.equal(lock.locked, false)
    away(60)
    assert.equal(lock.locked, true)
  })

  it('sperrt ausgeschaltet nie', () => {
    const { lock, away, enable } = setup(false)
    away(3600)
    assert.equal(lock.locked, false)
    enable(true)
    assert.equal(lock.locked, false, 'Einschalten sperrt nicht sofort')
    away(60)
    assert.equal(lock.locked, true)
  })

  it('zählt bei zweimal „Pause“ ab dem ersten Mal', () => {
    let time = 0
    const lock = createLock({ enabled: () => true, now: () => time })
    lock.unlocked()
    lock.onPause()
    time = 50_000
    lock.onPause()
    time = 70_000
    lock.onResume()
    assert.equal(lock.locked, true)
  })

  it('sperrt nicht erneut durch das eigene Entsperr-Fenster', () => {
    let time = 0
    const lock = createLock({ enabled: () => true, now: () => time })
    lock.onPause()
    time = 90_000
    lock.unlocked()
    lock.onResume()
    assert.equal(lock.locked, false)
  })
})
