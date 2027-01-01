/**
 * Der laufende Stand samt „Rückgängig“ für diese Sitzung. Gespeichert wird
 * nach jedem Schritt; scheitert das, bleibt der Stand im Speicher.
 */

/** @typedef {import('./model.js').State} State */
/** @typedef {import('./store.js').Store} Store */
/** @typedef {{ label: string, group?: string, undoable?: boolean }} CommitOptions */

/**
 * @typedef {object} Session
 * @property {State} state
 * @property {import('./store.js').Status} status
 * @property {boolean} saveFailed
 * @property {(state: State) => Promise<void>} recover
 * @property {(next: State, options: CommitOptions) => Promise<void>} commit
 * @property {() => Promise<string|null>} undo
 * @property {() => string[]} labels neueste zuerst
 * @property {() => number} lastStep Nummer des neuesten Schritts, 0 ohne
 * @property {() => void} endGroup
 * @property {() => Promise<void>} flush wartet auf das Speichern, versucht es bei Bedarf erneut
 * @property {() => Promise<void>} wipe
 * @property {(cb: () => void) => () => void} onChange
 * @property {(cb: () => void) => () => void} onSaveError
 */

const MAX_STEPS = 20

/** @param {Store} store @returns {Session} */
export function createSession(store) {
  let state = store.state
  /** @type {{ id: number, label: string, group: string|null, before: State }[]} */
  let steps = []
  let counter = 0
  /** @type {string | null} */
  let openGroup = null
  let saveFailed = false
  /** @type {Set<() => void>} */
  const changes = new Set()
  /** @type {Set<() => void>} */
  const errors = new Set()

  /** @param {Set<() => void>} listeners */
  const emit = (listeners) => {
    for (const listener of [...listeners]) listener()
  }

  const persist = () =>
    store.save(state).then(
      () => {
        if (!saveFailed) return
        saveFailed = false
        emit(changes)
      },
      () => {
        saveFailed = true
        emit(errors)
      },
    )

  const forget = () => {
    steps = []
    openGroup = null
    saveFailed = false
  }

  /** @param {Set<() => void>} listeners @param {() => void} cb */
  const listen = (listeners, cb) => {
    listeners.add(cb)
    return () => void listeners.delete(cb)
  }

  return {
    get state() { return state },
    get status() { return store.status },
    get saveFailed() { return saveFailed },

    commit(next, { label, group, undoable = true }) {
      if (next === state) return Promise.resolve()
      if (undoable) {
        const top = steps.at(-1)
        const joins = group !== undefined && openGroup === group && top?.group === group
        if (!joins) steps = [...steps, { id: ++counter, label, group: group ?? null, before: state }].slice(-MAX_STEPS)
        openGroup = group ?? null
      }
      state = next
      const saved = persist()
      emit(changes)
      return saved
    },

    async undo() {
      const step = steps.pop()
      if (!step) return null
      openGroup = null
      // Sperre und Erinnerung bleiben, wie sie auf diesem Gerät eingestellt sind.
      state = { ...step.before, settings: state.settings }
      const saved = persist()
      emit(changes)
      await saved
      return step.label
    },

    labels: () => steps.map((s) => s.label).reverse(),
    lastStep: () => steps.at(-1)?.id ?? 0,
    endGroup() {
      openGroup = null
    },

    async flush() {
      if (saveFailed) await persist()
      else await store.flush().catch(() => {})
    },

    async recover(next) {
      await store.recover(next)
      state = next
      forget()
      emit(changes)
    },

    async wipe() {
      state = await store.wipe()
      forget()
      emit(changes)
    },

    onChange: (cb) => listen(changes, cb),
    onSaveError: (cb) => listen(errors, cb),
  }
}
