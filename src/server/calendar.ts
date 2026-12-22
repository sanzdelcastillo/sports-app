/**
 * The parts of the app the server needs to write a fan's calendar: club names, channels and the calendar format are
 * the same code the phone runs. scripts/build-server.mjs packs this file into api/_app.js.
 */
import { isCountry, type Country } from '../data/rights'
import { setCountry } from '../data/watch'
import type { Fixture } from '../domain/types'
import { alertTime, alertWords, notificationId } from '../lib/alertText'
import { buildIcs } from '../lib/ics'
import { isWanted, mapFixture, type AfFixture } from '../services/apiFootball'
import { attachBroadcasts, listingsNeeded, type ListingEvent } from '../services/broadcasts'

export { isCountry }

const DAY_MS = 24 * 60 * 60 * 1000
/** Channels are published about ten days ahead; further out the competition's usual home is the best anyone knows. */
const LISTED_AHEAD_MS = 14 * DAY_MS
const LISTED_BEHIND_MS = 3 * DAY_MS

export interface CalendarPlan {
  games: number
  /** The league-days whose channel listings are wanted, as "eng.1|20261226". */
  listings: { slug: string; day: string }[]
  /** The finished calendar, given the listings that came in. */
  write: (listings: Record<string, ListingEvent[]>, site: string, everyHours: number) => string
}

/** One entry per game, in order of kickoff. Later rows win when a game appears twice. */
function gamesOf(rows: AfFixture[], clubs: string[]): Fixture[] {
  const mine = new Set(clubs)
  const byId = new Map<string, Fixture>()
  for (const row of rows) {
    const game = isWanted(row, mine) ? mapFixture(row) : null
    if (game) byId.set(game.id, game)
  }
  return [...byId.values()].sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || a.id.localeCompare(b.id))
}

/** Turn the source's rows into one fan's calendar. */
export function planCalendar(rows: AfFixture[], clubs: string[], country: Country, now = new Date()): CalendarPlan {
  setCountry(country)
  const games = gamesOf(rows, clubs)
  const near = games.filter((g) => {
    const away = new Date(g.kickoffUtc).getTime() - now.getTime()
    return away < LISTED_AHEAD_MS && away > -LISTED_BEHIND_MS
  })
  const wanted = country === 'us' ? listingsNeeded(near) : { days: [], read: () => ({}) }
  return {
    games: games.length,
    listings: wanted.days,
    write: (listings, site, everyHours) => {
      setCountry(country) // another fan's calendar may have been written while the listings were on their way
      return buildIcs(attachBroadcasts(games, wanted.read(listings)), [], 'Pitchside', now, { site, everyHours })
    },
  }
}

export interface KickoffAlert {
  id: string
  /** The number the phone files the alert under: the same one the app itself uses. */
  note: number
  /** When it rings. */
  at: string
  kickoff: string
  title: string
  body: string
  matchup: string
  /** True for a game that will not be played then: no alert, and drop the one that was set. */
  off: boolean
}

const ALERTS_AHEAD_MS = 14 * DAY_MS

/** The alerts a phone should hold for the next two weeks. */
export function planKickoffs(rows: AfFixture[], clubs: string[], country: Country, now = new Date()) {
  setCountry(country)
  const games = gamesOf(rows, clubs).filter((g) => {
    const away = new Date(g.kickoffUtc).getTime() - now.getTime()
    return away > 0 && away < ALERTS_AHEAD_MS && (g.status === 'scheduled' || g.status === 'postponed')
  })
  const wanted = country === 'us' ? listingsNeeded(games) : { days: [], read: () => ({}) }
  return {
    listings: wanted.days,
    write: (listings: Record<string, ListingEvent[]>): KickoffAlert[] => {
      setCountry(country)
      return attachBroadcasts(games, wanted.read(listings)).map((g) => ({
        id: g.id,
        note: notificationId(g.id),
        at: alertTime(g).toISOString(),
        kickoff: g.kickoffUtc,
        ...alertWords(g, []),
        // A day without an hour has nothing to ring for yet.
        off: g.status === 'postponed' || g.statusDetail === 'Time TBD',
      }))
    },
  }
}
