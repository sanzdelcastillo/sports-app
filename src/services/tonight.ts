/**
 * Everything on one day that a fan can watch with what they already have, whoever is playing.
 * The day's games come from the same shared daily lists as the fan's own week, so a full evening costs the data plan
 * nothing extra.
 */
import { FAMOUS } from '../data/famous'
import { getLeague } from '../data/leagues'
import { getTeam } from '../data/teams'
import { accessFor, currentBook } from '../data/watch'
import type { DestinationId, Fixture, LeagueId } from '../domain/types'
import { involvesTeam, withInferredStatus } from '../lib/status'
import { currentZone, formatKickoff, startOfDay, weekdayOf } from '../lib/time'
import { language, t } from '../lib/words'
import { fetchWeek } from './apiFootball'
import { attachBroadcasts, listedCompetitions, loadBroadcasts } from './broadcasts'
import { applyLive, fetchLiveSoccer } from './livescores'

const DAY_MS = 24 * 60 * 60 * 1000

/** A calendar day in the fan's own time zone, YYYY-MM-DD, some days from now. */
export function dayFromNow(offset: number, now = new Date(), timeZone = currentZone()): string {
  const today = Date.parse(`${formatKickoff(now.toISOString(), timeZone).dateKey}T00:00:00Z`)
  return new Date(today + offset * DAY_MS).toISOString().slice(0, 10)
}

const isEvening = (now: Date) => Number(formatKickoff(now.toISOString()).time24.slice(0, 2)) >= 16

/** "Tonight" once the afternoon is well under way, "Today" before that, then "Tomorrow" and "Saturday". */
export function dayWord(offset: number, now = new Date()): string {
  if (offset === 0) return isEvening(now) ? t('Tonight') : t('Today')
  return offset === 1 ? t('Tomorrow') : weekdayOf(dayFromNow(offset, now), 'long')
}

/** The same for a small button: "Sat 26". */
export function dayChip(offset: number, now = new Date()): string {
  const day = dayFromNow(offset, now)
  return offset < 2 ? dayWord(offset, now) : `${weekdayOf(day, 'short')} ${Number(day.slice(8))}`
}

/** For the middle of a sentence: "tonight", "today", "tomorrow", "on Saturday". */
export function whenWord(offset: number, now = new Date()): string {
  if (offset === 0) return isEvening(now) ? t('tonight') : t('today')
  return offset === 1 ? t('tomorrow') : t('on {weekday}', { weekday: dayName(offset, now) })
}

/** The day alone, as it is written inside a sentence: "Saturday", "sábado". */
export function dayName(offset: number, now = new Date()): string {
  const day = weekdayOf(dayFromNow(offset, now), 'long')
  return language() === 'es' ? day.toLowerCase() : day
}

/** Every competition somebody shows in the fan's country, by the data source's number. */
export function competitionsHere(): string[] {
  const book = currentBook()
  const ids = new Set<LeagueId>([...Object.keys(book.map), ...book.alsoShown, ...(book.perGame ? listedCompetitions() : [])])
  return [...ids].flatMap((id) => (book.map[id]?.length === 0 ? [] : (getLeague(id).providerId ?? [])))
}

const fame = new Map(FAMOUS.map((f) => [f.id, f.rank]))
/** Lower is a better-known pairing. Clubs nobody has heard of come last. */
function rankOf(f: Fixture): number {
  const of = (teamId: string) => fame.get(getTeam(teamId)?.providerId ?? '') ?? 999
  return Math.min(of(f.homeTeamId), of(f.awayTeamId)) + 0.5 * Math.max(of(f.homeTeamId), of(f.awayTeamId))
}

const kept = new Map<string, { at: number; fixtures: Fixture[] }>()
/** A day begins and ends by the fan's clock, so the same date elsewhere is another set of games. */
const keyOf = (day: string) => `${currentBook().country}|${currentZone()}|${day}`
const FRESH_MS = 3 * 60 * 1000

/** The day's games with their channels, best-known first within each kickoff. Kept a few minutes. */
export async function loadDay(day: string, { fresh = false } = {}): Promise<Fixture[]> {
  const key = keyOf(day)
  const have = kept.get(key)
  if (have && !fresh && Date.now() - have.at < FRESH_MS) return have.fixtures
  const start = startOfDay(day)
  const end = startOfDay(new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10))
  const isToday = day === dayFromNow(0)
  // A late game from the evening before is still "tonight" while it is being played.
  const from = isToday ? new Date(start.getTime() - 3 * 60 * 60 * 1000) : start
  const { fixtures: all } = await fetchWeek([], competitionsHere(), from, new Date(end.getTime() - 1))
  let games = all
    .map((f) => withInferredStatus(f))
    .filter((f) => {
      const at = new Date(f.kickoffUtc).getTime()
      return f.status !== 'postponed' && at < end.getTime() && (at >= start.getTime() || f.status === 'live')
    })
  if (currentBook().perGame) games = attachBroadcasts(games, await loadBroadcasts(games, { keep: false }))
  games.sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || rankOf(a) - rankOf(b))
  kept.set(key, { at: Date.now(), fixtures: games })
  return games
}

/** What `loadDay` already knows, for the first paint. */
export function knownDay(day: string): Fixture[] | null {
  return kept.get(keyOf(day))?.fixtures ?? null
}

/** Running scores for a day's games. */
export async function withLiveScores(fixtures: Fixture[]): Promise<Fixture[]> {
  return applyLive(fixtures, await fetchLiveSoccer())
}

export interface Evening {
  /** Games on now, or still to come, that the fan can watch. Live first, then by kickoff. */
  yours: Fixture[]
  /** The rest that somebody shows here. */
  elsewhere: Fixture[]
  /** The services behind `yours`, busiest first. */
  services: { id: DestinationId; name: string; games: number; free: boolean }[]
  /** Already over today. */
  finished: number
}

/** Sort a day's games into "you can watch this" and "somebody else has it". */
export function evening(fixtures: Fixture[], subscribed: DestinationId[], follows: string[] = []): Evening {
  const open = fixtures.filter((f) => f.status !== 'final')
  const mine = (f: Fixture) => follows.some((id) => involvesTeam(f, id))
  const order = (a: Fixture, b: Fixture) =>
    Number(b.status === 'live') - Number(a.status === 'live') || a.kickoffUtc.localeCompare(b.kickoffUtc) || Number(mine(b)) - Number(mine(a)) || rankOf(a) - rankOf(b)
  const yours: Fixture[] = []
  const elsewhere: Fixture[] = []
  const services = new Map<string, Evening['services'][number]>()
  for (const f of open) {
    const a = accessFor(f, subscribed)
    if (a.state === 'owned' || a.state === 'free') {
      yours.push(f)
      const s = serviceOf(f, subscribed)
      const row = services.get(s.name) ?? { ...s, games: 0 }
      row.games += 1
      services.set(s.name, row)
    } else if (a.state !== 'unknown') elsewhere.push(f)
  }
  return {
    yours: yours.sort(order),
    elsewhere: elsewhere.sort(order),
    services: [...services.values()].sort((a, b) => b.games - a.games || a.name.localeCompare(b.name)),
    finished: fixtures.length - open.length,
  }
}

/** The one service a fan would open for this game: the app, or the TV package that carries the channel. */
export function serviceOf(f: Fixture, subscribed: DestinationId[]): { id: DestinationId; name: string; free: boolean } {
  const a = accessFor(f, subscribed)
  return { id: a.destination.id, name: a.openName, free: a.state === 'free' }
}
