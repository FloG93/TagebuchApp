/**
 * Ausfallsichere Ablage: abwechselnd zwei Dateien mit Revisionsnummer und
 * Prüfsumme. Beim Start gilt die neueste gültige; bricht ein Schreibvorgang
 * ab, bleibt die andere Datei heil.
 */
import { sha256Hex } from './crypto.js'
import { createState, NewerVersionError, parseState } from './model.js'

/** @typedef {import('./model.js').State} State */
/** @typedef {{ read(name: string): Promise<string|null>, write(name: string, text: string): Promise<void>, remove(name: string): Promise<void> }} FileStore */
/** @typedef {'empty'|'ok'|'corrupt'|'newer'} Status */
/** @typedef {{ readonly status: Status, readonly state: State, save(state: State): Promise<void>, flush(): Promise<void>, recover(state: State): Promise<void>, wipe(): Promise<State> }} Store */

const FORMAT = 'tagebuch-daten'
const FILES = ['tagebuch-a.json', 'tagebuch-b.json']
const DEFECT = ['tagebuch-defekt-a.json', 'tagebuch-defekt-b.json']

/** Ungerade Revisionen liegen in A, gerade in B. @param {number} revision */
const fileFor = (revision) => /** @type {string} */ (FILES[(revision - 1) % 2])

/** @param {string} text */
const checksumOf = (text) => sha256Hex(new TextEncoder().encode(text))

/** @param {string} text @returns {Promise<{ revision: number, state: State } | 'newer' | null>} */
async function readHull(text) {
  try {
    const hull = JSON.parse(text)
    if (hull.format !== FORMAT || !Number.isInteger(hull.revision) || hull.revision < 1) return null
    if (typeof hull.state !== 'string' || (await checksumOf(hull.state)) !== hull.checksum) return null
    return { revision: hull.revision, state: parseState(JSON.parse(hull.state)) }
  } catch (error) {
    return error instanceof NewerVersionError ? 'newer' : null
  }
}

/** @param {FileStore} files @returns {Promise<Store>} */
export async function openStore(files) {
  const texts = await Promise.all(FILES.map((name) => files.read(name)))
  const hulls = await Promise.all(texts.map((text) => (text === null ? null : readHull(text))))

  /** @type {Status} */
  let status = 'empty'
  let revision = 0
  let state = createState()
  if (hulls.includes('newer')) {
    status = 'newer'
  } else {
    for (const hull of hulls) {
      if (hull && hull !== 'newer' && hull.revision > revision) {
        revision = hull.revision
        state = hull.state
        status = 'ok'
      }
    }
    if (status === 'empty' && texts.some((text) => text !== null)) status = 'corrupt'
  }

  /** Schreibt die nächste Revision; erst nach Erfolg zählt sie. @param {State} next */
  async function write(next) {
    const text = JSON.stringify(next)
    const hull = { format: FORMAT, revision: revision + 1, checksum: await checksumOf(text), state: text }
    await files.write(fileFor(revision + 1), JSON.stringify(hull))
    revision += 1
  }

  /** Höchstens ein laufender und ein wartender Stand. */
  /** @type {{ state: State, done: Promise<void>, resolve: () => void, reject: (error: unknown) => void } | null} */
  let waiting = null
  /** @type {Promise<void> | null} */
  let running = null
  /** Versprechen des zuletzt angenommenen Standes. */
  let last = Promise.resolve()

  async function drain() {
    while (waiting) {
      const job = waiting
      waiting = null
      try {
        await write(job.state)
        job.resolve()
      } catch (error) {
        job.reject(error)
      }
    }
    running = null
  }

  /** @param {State} next */
  function enqueue(next) {
    state = next
    if (waiting) {
      waiting.state = next
      return waiting.done
    }
    /** @type {() => void} */
    let resolve = () => {}
    /** @type {(error: unknown) => void} */
    let reject = () => {}
    /** @type {Promise<void>} */
    const done = new Promise((res, rej) => {
      resolve = res
      reject = rej
    })
    waiting = { state: next, done, resolve, reject }
    last = done
    if (!running) running = drain()
    return done
  }

  const idle = async () => {
    while (running) await running
  }

  return {
    get status() { return status },
    get state() { return state },

    save(next) {
      if (status === 'corrupt' || status === 'newer') return Promise.reject(new Error('Die Daten dürfen nicht überschrieben werden.'))
      status = 'ok'
      return enqueue(next)
    },

    async flush() {
      await idle()
      await last
    },

    async recover(next) {
      if (status === 'newer') throw new Error('Die Daten stammen aus einer neueren Version der App.')
      for (const [i, name] of DEFECT.entries()) {
        const text = texts[i]
        if (status === 'corrupt' && text !== null && text !== undefined) await files.write(name, text)
      }
      const before = status
      status = 'ok'
      try {
        await enqueue(next)
      } catch (error) {
        status = before
        throw error
      }
    },

    async wipe() {
      await idle()
      const empty = createState()
      const task = (async () => {
        await write(empty)
        await write(empty)
        for (const name of DEFECT) await files.remove(name)
      })()
      running = task.catch(() => {}).then(() => {
        running = null
        if (waiting) running = drain()
      })
      await task
      status = 'ok'
      state = empty
      last = Promise.resolve()
      return empty
    },
  }
}
