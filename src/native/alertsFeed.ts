import { Preferences } from '@capacitor/preferences'
import type { Country } from '../data/rights'
import { calendarLink } from '../lib/calendarLink'
import { SITE_URL } from '../lib/site'
import type { AlertChoice } from './alerts'
import { isNative, platform } from './platform'

/**
 * What the iPhone needs to keep kickoff alerts right while the app is closed: one address with the fan's next two
 * weeks of games. The native half, ios/App/App/KickoffRefresh.swift, reads it and leaves the time it last did.
 */
const FEED_KEY = 'sfp.alertsFeed.v1'
const CHECKED_KEY = 'sfp.alertsChecked.v1'

/** True where alerts follow moved games by themselves. Android does not yet. */
export const followsMoves = () => platform() === 'ios'

export async function setAlertsFeed({ kickoffs, evenings }: AlertChoice, follows: string[], country: Country, timeZone: string | null = null): Promise<void> {
  if (!isNative()) return
  const link = kickoffs || evenings ? calendarLink(follows, country, SITE_URL) : null
  if (link) await Preferences.set({ key: FEED_KEY, value: JSON.stringify({ url: `${SITE_URL}/api/kickoffs?${link.query}`, whole: link.left === 0, kickoffs, evenings, ...(timeZone ? { zone: timeZone } : {}) }) })
  else await Preferences.remove({ key: FEED_KEY })
}

/** When the phone last checked the kickoffs by itself. */
export async function lastChecked(): Promise<string | null> {
  if (!isNative()) return null
  try {
    const { value } = await Preferences.get({ key: CHECKED_KEY })
    return value ? (JSON.parse(value) as string) : null
  } catch {
    return null
  }
}
