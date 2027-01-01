import { Capacitor } from '@capacitor/core'
import { createNativePlatform } from './native.js'
import { createWebPlatform } from './web.js'

/** @type {import('./types.js').Platform} */
export const platform = Capacitor.isNativePlatform() ? createNativePlatform() : createWebPlatform()
