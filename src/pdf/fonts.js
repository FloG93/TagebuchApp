/** Lädt die Schriften der App für das PDF als Base64. */
import { bytesToBase64 } from '../core/crypto.js'
import boldUrl from '../fonts/NotoSans-Bold.ttf?url'
import regularUrl from '../fonts/NotoSans-Regular.ttf?url'

/** @param {string} url */
const load = async (url) => bytesToBase64(new Uint8Array(await (await fetch(url)).arrayBuffer()))

export const loadFonts = async () => ({ regular: await load(regularUrl), bold: await load(boldUrl) })
