/**
 * Alles, was die App vom Gerät braucht. `native.js` spricht mit Android,
 * `web.js` ist der Ersatz für Entwicklung und Tests.
 */

/** @typedef {import('../core/store.js').FileStore} FileStore */

/**
 * @typedef {object} Platform
 * @property {boolean} native
 * @property {FileStore} files
 * @property {(f: { name: string, mime: string, base64: string }) => Promise<'shared'|'cancelled'>} shareFile
 * @property {() => Promise<void>} cleanExports
 * @property {() => Promise<'ok'|'no-device-lock'>} lockAvailability
 * @property {() => Promise<'ok'|'failed'|'no-device-lock'>} unlock
 * @property {(on: boolean) => Promise<void>} setPreviewHidden
 * @property {(time: string|null) => Promise<'ok'|'denied'>} setReminder
 * @property {(h: { pause(): void, resume(): void, back(): void }) => void} onLifecycle
 * @property {() => void} leaveApp
 */

export {}
