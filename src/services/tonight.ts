/**
 * Everything on one day that a fan can watch with what they already have, whoever is playing.
 * The day's games come from the same shared daily lists as the fan's own week, so a full evening costs the data plan
 * nothing extra.
 */
import { FAMOUS } from '../data/famous'
import { getLeague } from '../data/leagues'
import { getTeam } from '../data/teams'
import { accessFor, currentBook, destinationsForFixture, providers } from '../data/watch'
import type { DestinationId, Fixture, LeagueId, WatchDestination } from '../domain/types'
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
export function fameOf(f: Fixture): number {
  const of = (teamId: string) => fame.get(getTeam(teamId)?.providerId ?? '') ?? 999
  return Math.min(of(f.homeTeamId), of(f.awayTeamId)) + 0.5 * Math.max(of(f.homeTeamId), of(f.awayTeamId))
}

const kept = new Map<string, { at: number; fixtures: Fixture[] }>()
/** A day begins and ends by the fan's clock, so the same date elsewhere is another set of games. */
const keyOf = (day: string) => `${currentBook().country}|${currentZone()}|${day}`
const FRESH_MS = 3 * 60 * 1000

interface Span {
  key: string
  start: number
  end: number
  /** Where to begin asking: a late game from the evening before is still "tonight" while it is being played. */
  from: number
}

function spanOf(day: string): Span {
  const start = startOfDay(day).getTime()
  const end = startOfDay(new Date(Date.parse(`${day}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10)).getTime()
  return { key: keyOf(day), start, end, from: day === dayFromNow(0) ? start - 3 * 60 * 60 * 1000 : start }
}

/** The games of these days with their channels, best-known first within each kickoff. Kept a few minutes, day by day. */
export async function loadDays(days: string[], { fresh = false } = {}): Promise<Fixture[]> {
  const spans = days.map(spanOf)
  const wanted = spans.filter(({ key }) => fresh || Date.now() - (kept.get(key)?.at ?? 0) >= FRESH_MS)
  if (wanted.length) {
    const from = Math.min(...wanted.map((s) => s.from))
    const end = Math.max(...wanted.map((s) => s.end))
    const { fixtures: all, missing } = await fetchWeek([], competitionsHere(), new Date(from), new Date(end - 1))
    let games = all.map((f) => withInferredStatus(f)).filter((f) => f.status !== 'postponed')
    if (currentBook().perGame) games = attachBroadcasts(games, await loadBroadcasts(games, { keep: false }))
    games = [...games].sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || fameOf(a) - fameOf(b))
    for (const s of wanted) {
      const fixtures = games.filter((f) => {
        const at = new Date(f.kickoffUtc).getTime()
        return at < s.end && (at >= s.start || (at >= s.from && f.status === 'live'))
      })
      // With a day missing from the answer, show what came and ask again next time.
      kept.set(s.key, { at: missing.length ? 0 : Date.now(), fixtures })
    }
  }
  return spans.flatMap(({ key }) => kept.get(key)?.fixtures ?? [])
}

/** What `loadDays` already knows, for the first paint. Nothing when a day is still missing. */
export function knownDays(days: string[]): Fixture[] | null {
  const known = days.map((day) => kept.get(keyOf(day))?.fixtures)
  return known.every((day) => day !== undefined) ? known.flat() : null
}

/** How many days the lists reach ahead, today included. */
export const DAYS_AHEAD = 7

export const daysAhead = (now = new Date()): string[] => Array.from({ length: DAYS_AHEAD }, (_, i) => dayFromNow(i, now))

/** The next Friday to Sunday. What is left of it once it has begun. */
export function weekendDays(now = new Date()): string[] {
  const days = daysAhead(now)
  const weekday = (day: string) => new Date(`${day}T12:00:00Z`).getUTCDay()
  const sunday = days.findIndex((day) => weekday(day) === 0)
  return days.slice(0, sunday + 1).filter((day) => [5, 6, 0].includes(weekday(day)))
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
    Number(b.status === 'live') - Number(a.status === 'live') || a.kickoffUtc.localeCompare(b.kickoffUtc) || Number(mine(b)) - Number(mine(a)) || fameOf(a) - fameOf(b)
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

export interface OnService {
  /** Games this service has for certain. */
  sure: Fixture[]
  /** Games it may get: the broadcaster still has to choose between it and another. */
  maybe: Fixture[]
}

/** Everything one app, TV package or channel shows out of a list of games, whatever else the fan has. */
export function shownOn(fixtures: Fixture[], id: DestinationId): OnService {
  const out: OnService = { sure: [], maybe: [] }
  for (const f of fixtures) {
    if (f.status === 'final') continue
    const a = accessFor(f, [id])
    if (a.state === 'owned') out.sure.push(f)
    else if (a.state === 'pending' && a.destination.owned) out.maybe.push(f)
  }
  return out
}

/** Where a game can be watched for nothing: a free app first, then broadcast TV with an antenna. */
export function freeOn(f: Fixture): WatchDestination | null {
  if (f.status === 'final' || accessFor(f, []).state === 'pending') return null
  const sure = destinationsForFixture(f, []).filter((d) => !d.some)
  return sure.find((d) => d.kind === 'free') ?? sure.find((d) => d.antenna) ?? null
}

/** True where the list knows of anything free at all. */
export function anythingFree(): boolean {
  return providers().some((p) => p.kind === 'free' || p.antenna)
}

/** The one service a fan would open for this game: the app, or the TV package that carries the channel. */
export function serviceOf(f: Fixture, subscribed: DestinationId[]): { id: DestinationId; name: string; free: boolean } {
  const a = accessFor(f, subscribed)
  return { id: a.destination.id, name: a.openName, free: a.state === 'free' }
}
