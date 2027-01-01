/** FileStore im Arbeitsspeicher, der Schreibfehler und halbe Schreibvorgänge nachstellt. */
export function memoryFiles() {
  /** @type {Map<string, string>} */
  const data = new Map()
  /** @type {string[]} */
  const writes = []
  let failNext = 0
  let cutNext = false
  return {
    data,
    writes,
    /** Die nächsten n Schreibvorgänge scheitern, ohne etwas zu ändern. */
    fail(n = 1) { failNext = n },
    /** Der nächste Schreibvorgang bricht mitten in der Datei ab. */
    cut() { cutNext = true },
    /** @param {string} name */
    async read(name) { return data.get(name) ?? null },
    /** @param {string} name @param {string} text */
    async write(name, text) {
      await new Promise((resolve) => setTimeout(resolve, 1))
      writes.push(name)
      if (failNext > 0) {
        failNext -= 1
        throw new Error('Speicher voll')
      }
      if (cutNext) {
        cutNext = false
        data.set(name, text.slice(0, text.length / 2))
        throw new Error('abgebrochen')
      }
      data.set(name, text)
    },
    /** @param {string} name */
    async remove(name) { data.delete(name) },
  }
}
