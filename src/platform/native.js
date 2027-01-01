/** Anbindung an Android über die Capacitor-Plugins. */
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth'
import { App } from '@capacitor/app'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { LocalNotifications } from '@capacitor/local-notifications'
import { PrivacyScreen } from '@capacitor/privacy-screen'
import { Share } from '@capacitor/share'

const EXPORT_DIR = 'export'

/** @param {typeof Filesystem} fs @returns {import('./types.js').FileStore} */
export function nativeFiles(fs) {
  const directory = Directory.Data
  return {
    async read(name) {
      try {
        const { data } = await fs.readFile({ path: name, directory, encoding: Encoding.UTF8 })
        return /** @type {string} */ (data)
      } catch (error) {
        // Nur „Datei fehlt“ darf null ergeben, sonst gälte ein Lesefehler als leere App.
        const { files } = await fs.readdir({ path: '', directory })
        if (files.some((file) => file.name === name)) throw error
        return null
      }
    },
    async write(name, text) {
      await fs.writeFile({ path: name, data: text, directory, encoding: Encoding.UTF8 })
    },
    async remove(name) {
      try {
        await fs.deleteFile({ path: name, directory })
      } catch (error) {
        const { files } = await fs.readdir({ path: '', directory })
        if (files.some((file) => file.name === name)) throw error
      }
    },
  }
}

const REMINDER_ID = 1

/** @returns {import('./types.js').Platform} */
export function createNativePlatform() {
  return {
    native: true,
    files: nativeFiles(Filesystem),

    async shareFile({ name, base64 }) {
      const path = `${EXPORT_DIR}/${name}`
      await Filesystem.writeFile({ path, data: base64, directory: Directory.Cache, recursive: true })
      const { uri } = await Filesystem.getUri({ path, directory: Directory.Cache })
      try {
        await Share.share({ files: [uri] })
        return 'shared'
      } catch (error) {
        if (error instanceof Error && /cancel/i.test(error.message)) return 'cancelled'
        throw error
      }
    },

    async cleanExports() {
      try {
        await Filesystem.rmdir({ path: EXPORT_DIR, directory: Directory.Cache, recursive: true })
      } catch {
        // Es gab nichts zu löschen.
      }
    },

    async lockAvailability() {
      const { deviceIsSecure } = await BiometricAuth.checkBiometry()
      return deviceIsSecure ? 'ok' : 'no-device-lock'
    },

    async unlock() {
      const { deviceIsSecure } = await BiometricAuth.checkBiometry()
      if (!deviceIsSecure) return 'no-device-lock'
      try {
        await BiometricAuth.authenticate({ reason: 'Tagebuch entsperren', allowDeviceCredential: true })
        return 'ok'
      } catch {
        return 'failed'
      }
    },

    async setPreviewHidden(on) {
      if (!on) {
        await PrivacyScreen.disable()
        return
      }
      await PrivacyScreen.enable({ android: { preventScreenshots: false, dimBackground: false, privacyModeOnActivityHidden: 'splash' } })
    },

    async setReminder(time) {
      await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] })
      if (time === null) return 'ok'
      let { display } = await LocalNotifications.checkPermissions()
      if (display !== 'granted') ({ display } = await LocalNotifications.requestPermissions())
      if (display !== 'granted') return 'denied'
      const [hour, minute] = time.split(':').map(Number)
      await LocalNotifications.schedule({
        notifications: [{
          id: REMINDER_ID,
          title: 'Tagebuch',
          body: 'Magst du kurz vorbeischauen?',
          schedule: { on: { hour: hour ?? 19, minute: minute ?? 0 } },
          // Ungenau genügt; genau hieße eine Sonderberechtigung.
          isExactNotification: false,
        }],
      })
      return 'ok'
    },

    onLifecycle({ pause, resume, back }) {
      void App.addListener('pause', pause)
      void App.addListener('resume', resume)
      void App.addListener('backButton', back)
    },

    leaveApp() {
      void App.minimizeApp()
    },
  }
}
