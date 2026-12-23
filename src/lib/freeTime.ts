/** "I have two hours": the best of a fan's games for the time they have, on what they already pay for. */
import type { Fixture } from '../domain/types'
import { fameOf } from '../services/tonight'
import { derbyOf, roundLine } from './stakes'
import { involvesTeam } from './status'
import { parseUtc } from './time'

const MIN = 60_000
/** Kickoff to final whistle, with half-time and what the referee adds. */
export const GAME_MIN = 115
/** Less than this is not worth sitting down for. */
const LEAST_MIN = 30
/** Coming in three minutes late, or missing the last six, is still the whole game. */
const LATE_MIN = 3
const EARLY_MIN = 6

/** The whole game; what is left of one that has begun; or its first part, because the time runs out. */
export type Fit = 'whole' | 'rest' | 'first'

export interface TimePick {
  fixture: Fixture
  fit: Fit
  /** A game kept for later: it can start whenever the fan does. */
  saved: boolean
  /** Minutes of it inside the fan's time, half-time included. */
  minutes: number
  /** On the game's own clock: where the fan comes in, or has to leave. Null when that is at half-time. */
  minute: number | null
  /** When it is over, about. */
  ends: number
  score: number
}

/** What the referee's clock says so many minutes after kickoff. Null during half-time. */
export function matchMinute(since: number): number | null {
  return since <= 47 ? Math.min(45, since) : since < 62 ? null : Math.min(90, since - 17)
}

/** When a game in play will be over, about, from its own clock. */
export function endOf(fixture: Fixture, now = Date.now()): number {
  const kickoff = parseUtc(fixture.kickoffUtc).getTime()
  const planned = kickoff + GAME_MIN * MIN
  if (fixture.status !== 'live' || fixture.liveMinute === undefined) return planned
  const m = fixture.liveMinute
  const left = fixture.livePeriod === 'HT' ? 65 : fixture.livePeriod === '1H' ? 45 - Math.min(m, 45) + 68 : fixture.livePeriod === '2H' ? 95 - Math.min(m, 90) : null
  return left === null ? Math.max(planned, now + 15 * MIN) : now + left * MIN
}

/** How much this fan would want to see it, whatever the hour. */
function interestOf(f: Fixture, follows: string[]): number {
  const clubs = follows.filter((id) => !id.startsWith('league:') && involvesTeam(f, id)).length
  const own = clubs > 1 || f.mustWatch ? 100 : clubs === 1 ? 80 : follows.some((id) => involvesTeam(f, id)) ? 45 : 0
  const fame = Math.max(0, 40 - fameOf(f) / 8)
  return Math.max(own, fame) + (derbyOf(f) ? 8 : 0) + (roundLine(f.round) ? 6 : 0)
}

/**
 * The games that fit between now (or later) and the end of the fan's time, best first. `games` are those on what the fan
 * has; `kept` are the ones saved for later that are ready to watch.
 */
export function picksFor(games: Fixture[], kept: Fixture[], follows: string[], from: number, hours: number, now = Date.now()): TimePick[] {
  const to = from + hours * 60 * MIN
  const size = (minutes: number, whole: boolean) => 40 * Math.min(1, minutes / GAME_MIN) + (whole ? 12 : 0)
  const later = kept.map<TimePick>((fixture) => {
    const whole = hours * 60 + EARLY_MIN >= GAME_MIN
    const minutes = whole ? GAME_MIN : hours * 60
    return { fixture, fit: whole ? 'whole' : 'first', saved: true, minutes, minute: matchMinute(minutes), ends: from + minutes * MIN, score: Math.max(85, interestOf(fixture, follows)) + size(minutes, whole) }
  })
  const keptIds = new Set(kept.map((f) => f.id))
  const live = games.flatMap<TimePick>((fixture) => {
    if (keptIds.has(fixture.id) || (fixture.status !== 'scheduled' && fixture.status !== 'live')) return []
    const starts = parseUtc(fixture.kickoffUtc).getTime()
    const ends = endOf(fixture, now)
    const minutes = Math.round((Math.min(to, ends) - Math.max(from, starts)) / MIN)
    if (minutes < LEAST_MIN) return []
    const late = starts < from - LATE_MIN * MIN
    const whole = !late && ends <= to + EARLY_MIN * MIN
    const wait = Math.max(0, starts - from) / MIN
    // Its own clock knows best while it is being played; before that, count from the kickoff.
    const begun = fixture.status === 'live' && from <= now + LATE_MIN * MIN && fixture.liveMinute !== undefined
    const minute = begun && late ? (fixture.livePeriod === 'HT' ? null : fixture.liveMinute!) : matchMinute(Math.round(((late ? from : to) - starts) / MIN))
    return [{ fixture, fit: whole ? 'whole' : late ? 'rest' : 'first', saved: false, minutes, minute, ends, score: interestOf(fixture, follows) + size(minutes, whole) - wait * 0.15 }]
  })
  return [...later, ...live].sort((a, b) => b.score - a.score || a.fixture.kickoffUtc.localeCompare(b.fixture.kickoffUtc))
}

/** To the nearest five minutes, the way people say it. */
export const aboutFive = (minutes: number) => Math.max(5, Math.round(minutes / 5) * 5)
export const aboutWhen = (at: number) => new Date(Math.round(at / (5 * MIN)) * 5 * MIN).toISOString()
