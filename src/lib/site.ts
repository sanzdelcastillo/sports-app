import { isNative } from '../native/platform'

/** Where the live app and its server are. The phone apps ask here unless they are built with another address. */
const LIVE_SITE = 'https://pitchside-multibrands1.vercel.app'

const chosen = ((import.meta.env?.VITE_API_BASE as string | undefined) ?? '').replace(/\/$/, '')

/** Our server's address. Empty on the web, where the app and the server share one. */
export const API_ORIGIN = chosen || (isNative() ? LIVE_SITE : '')

/** The address for links a fan shares. */
export const SITE_URL = chosen || (isNative() ? LIVE_SITE : typeof window !== 'undefined' ? window.location.origin : '')
