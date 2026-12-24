/**
 * The parts of the app the server needs to write a fan's calendar: club names, channels and the calendar format are
 * the same code the phone runs.
 */
import { isCountry, isVoice, type Country, type VoiceChoice } from '../data/rights'
import { setCountry, setVoice } from '../data/watch'
import type { Fixture } from '../domain/types'
import { alertTime, alertWords, eveningWords, notificationId, type EveningWords } from '../lib/alertText'
import { buildIcs } from '../lib/ics'
import { widgetGame, type WidgetGame } from '../lib/widgetPlan'
import { isLanguage, languageOf, locale, speak, t, type Language, type Speech } from '../lib/words'
import { isWanted, mapFixture, type AfFixture } from '../services/apiFootball'
import { attachBroadcasts, listingsNeeded, type ListingEvent } from '../services/broadcasts'
import { SPANISH } from '../words/es'
import { FRENCH } from '../words/fr'

export { isCountry, isLanguage, isVoice, languageOf }
/** Every country the app knows the channels of. */
export { COUNTRIES as COUNTRY_LIST } from '../data/rights'

const DAY_MS = 24 * 60 * 60 * 1000
/** Channels are published about ten days ahead; further out the competition's usual home is the best anyone knows. */
const LISTED_AHEAD_MS = 14 * DAY_MS
const LISTED_BEHIND_MS = 3 * DAY_MS

/** Whose channels to name, in what language, and which commentary first. */
export interface Fan {
  country: Country
  language?: Language
  voice?: VoiceChoice | null
}

const WORDS: Record<Language, Speech | null> = { en: null, es: SPANISH, fr: FRENCH }

/** Set again before writing: another fan's games may have been written in between. */
export function setFan({ country, language = 'en', voice = null }: Fan): void {
  setCountry(country)
  setVoice(voice)
  speak(language, WORDS[language])
}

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
export function planCalendar(rows: AfFixture[], clubs: string[], fan: Fan, now = new Date()): CalendarPlan {
  setFan(fan)
  const games = gamesOf(rows, clubs)
  const near = games.filter((g) => {
    const away = new Date(g.kickoffUtc).getTime() - now.getTime()
    return away < LISTED_AHEAD_MS && away > -LISTED_BEHIND_MS
  })
  const wanted = listingsNeeded(near)
  return {
    games: games.length,
    listings: wanted.days,
    write: (listings, site, everyHours) => {
      setFan(fan)
      return buildIcs(attachBroadcasts(games, wanted.read(listings)), null, 'Pitchside', now, { site, everyHours })
    },
  }
}

/** One game for the phone to keep right by itself: its alert, and how the widget shows it. */
export interface KickoffAlert extends WidgetGame {
  /** The number the phone files the alert under: the same one the app itself uses. */
  note: number
  /** When it rings. */
  at: string
  title: string
  body: string
  matchup: string
  /** "On Peacock": for the note the evening before an early game. */
  where: string
  /** True for a game that will not be played then: no alert, and drop the one that was set. */
  off: boolean
}

/** How the phone tells a fan that a game has moved. It fills in {matchup}, {now} and {was} itself, on the fan's own clock. */
export interface MovedWords {
  title: string
  body: string
  /** For the dates: "es-MX". */
  locale: string
}

const ALERTS_AHEAD_MS = 14 * DAY_MS

/** The alerts a phone should hold for the next two weeks. */
export function planKickoffs(rows: AfFixture[], clubs: string[], fan: Fan, now = new Date()) {
  setFan(fan)
  const games = gamesOf(rows, clubs).filter((g) => {
    const away = new Date(g.kickoffUtc).getTime() - now.getTime()
    return away > 0 && away < ALERTS_AHEAD_MS && (g.status === 'scheduled' || g.status === 'postponed')
  })
  const wanted = listingsNeeded(games)
  return {
    listings: wanted.days,
    write: (listings: Record<string, ListingEvent[]>): { games: KickoffAlert[]; moved: MovedWords; evening: EveningWords } => {
      setFan(fan)
      const alerts = attachBroadcasts(games, wanted.read(listings)).map((g) => ({
        ...widgetGame(g, []),
        note: notificationId(g.id),
        at: alertTime(g).toISOString(),
        ...alertWords(g, []),
        // A day without an hour has nothing to ring for yet.
        off: g.status === 'postponed' || g.statusDetail === 'Time TBD',
      }))
      return { games: alerts, moved: { title: t('Kickoff moved'), body: t('{matchup} is now {now}. It was {was}.'), locale: locale() }, evening: eveningWords() }
    },
  }
}
