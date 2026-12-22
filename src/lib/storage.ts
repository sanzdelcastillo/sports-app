import { Preferences } from '@capacitor/preferences'
import { isNative } from '../native/platform'

/**
 * Synchronous JSON storage on top of localStorage.
 * iPhones sometimes clear a web view's storage, so in the phone app everything the fan chose is also written to
 * Capacitor Preferences, and hydrate() copies it back before the first render.
 */
const PREFIX = 'sfp.'

/**
 * What the fan chose or built up, as opposed to schedules, tables and pictures that can simply be fetched again.
 * Only these are worth a second copy: the phone's preference store is meant for small things.
 */
const CHOICES = new Set([
  'sfp.follows.v1',
  'sfp.customTeams.v1',
  'sfp.customLeagues.v1',
  'sfp.subscriptions.v1',
  'sfp.country.v1',
  'sfp.voice.v1',
  'sfp.timeZone.v1',
  'sfp.language.v1',
  'sfp.calendar.v1',
  'sfp.players.v1',
  'sfp.predictions.v1',
  'sfp.watchLater.v1',
  'sfp.hideScores.v1',
  'sfp.showCrests.v1',
  'sfp.theme.v1',
  'sfp.kickoffAlerts.v1',
  'sfp.onboarded.v1',
  'sfp.seen.v1',
  'sfp.changes.v1',
  'sfp.lastGoodWeek.v1',
  'sfp.provider.v2',
])

/** Off when the second copy could not be read back: writing then could replace good choices with empty ones. */
let secondCopy = true

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJson<T>(key: string, value: T): void {
  const raw = JSON.stringify(value)
  try {
    localStorage.setItem(key, raw)
  } catch {
    // Full or blocked. The phone's second copy below still gets the fan's choices.
  }
  if (isNative() && secondCopy && CHOICES.has(key)) {
    void Preferences.set({ key, value: raw }).catch(() => undefined)
  }
}

/** Phone app only: put back anything localStorage has lost. Must finish before anything is written. */
export async function hydrate(): Promise<void> {
  if (!isNative()) return
  try {
    const { keys } = await Preferences.keys()
    for (const key of keys) {
      if (!key.startsWith(PREFIX) || localStorage.getItem(key) !== null) continue
      const { value } = await Preferences.get({ key })
      if (value !== null) localStorage.setItem(key, value)
    }
  } catch {
    secondCopy = false
  }
}

const PROVIDER_FLAG = 'sfp.provider.v2'

/**
 * One-time reset from when the data provider changed (ids are not compatible). Keeps the fan's apps and viewing
 * preferences; clears follows and every cache so the welcome flow runs again cleanly. The "done" mark is one of the
 * fan's own settings: without it in the second copy, a phone that lost its storage would be wiped again on restore.
 */
export function migrateProvider(): void {
  try {
    if (localStorage.getItem(PROVIDER_FLAG)) return
    const keep = new Set(['sfp.subscriptions.v1', 'sfp.hideScores.v1', 'sfp.showCrests.v1', 'sfp.kickoffAlerts.v1', 'sfp.theme.v1', 'sfp.language.v1', 'sfp.news.v1'])
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(PREFIX) && !keep.has(key)) localStorage.removeItem(key)
    }
    writeJson(PROVIDER_FLAG, 1)
  } catch {
    /* ignore */
  }
}

/** Erase everything Pitchside keeps on this phone: the working copy and the second one. */
export async function forgetEverything(): Promise<void> {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
  if (!isNative()) return
  secondCopy = false // nothing may write itself back while the page is closing
  try {
    const { keys } = await Preferences.keys()
    await Promise.all(keys.filter((key) => key.startsWith(PREFIX)).map((key) => Preferences.remove({ key })))
  } catch {
    /* best effort */
  }
}
