import { getLeague, leagueIdFromFollow } from '../data/leagues'
import type { Country } from '../data/rights'
import { getTeam } from '../data/teams'
import { pickedVoice, voiceNow } from '../data/watch'
import { readJson, writeJson } from './storage'
import { SITE_URL } from './site'
import { language } from './words'

/** The server takes this many clubs and competitions in one calendar. */
export const MAX_IN_CALENDAR = 60
const KEY = 'sfp.calendar.v1'

export interface CalendarLink {
  /** The address calendar apps ask again every few hours. */
  https: string
  /** The same, in the form that makes an iPhone or a Mac offer to subscribe. */
  webcal: string
  google: string
  /** Changes when who the fan follows, or where they watch, changes. */
  key: string
  /** The question itself: the same, the language to answer in when that is not English, and the commentary the fan picked. */
  query: string
  /** Followed, but beyond what one calendar holds. */
  left: number
}

/** The fan's own calendar address: the clubs and competitions they follow, whose channels to name, which first, and in what language. Nothing else. */
export function calendarLink(follows: string[], country: Country, site = SITE_URL): CalendarLink | null {
  const teams: string[] = []
  const leagues: string[] = []
  for (const id of follows) {
    const league = leagueIdFromFollow(id)
    const providerId = league ? getLeague(league).providerId : getTeam(id)?.providerId
    if (providerId) (league ? leagues : teams).push(providerId)
  }
  const total = new Set(teams).size + new Set(leagues).size
  if (!total) return null
  const numeric = (list: string[]) => [...new Set(list)].sort((a, b) => Number(a) - Number(b))
  // Competitions first: one of them is worth hundreds of games.
  const keptLeagues = numeric(leagues).slice(0, MAX_IN_CALENDAR)
  const keptTeams = numeric(teams).slice(0, MAX_IN_CALENDAR - keptLeagues.length)
  const key = [keptTeams.length ? `teams=${keptTeams.join(',')}` : '', keptLeagues.length ? `leagues=${keptLeagues.join(',')}` : '', `country=${country}`].filter(Boolean).join('&')
  const voice = pickedVoice() === voiceNow() ? pickedVoice() : null
  const query = [key, language() === 'en' ? '' : `lang=${language()}`, voice ? `voice=${voice}` : ''].filter(Boolean).join('&')
  const https = `${site}/calendar.ics?${query}`
  const webcal = https.replace(/^https?:/, 'webcal:')
  return {
    https,
    webcal,
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
    key,
    query,
    left: total - keptTeams.length - keptLeagues.length,
  }
}

/** The calendar this phone last added, so the app can say when it no longer matches who the fan follows. */
export function addedCalendar(): string | null {
  return readJson<{ key?: string } | null>(KEY, null)?.key ?? null
}

export function rememberCalendar(key: string): void {
  writeJson(KEY, { key, at: new Date().toISOString() })
}
