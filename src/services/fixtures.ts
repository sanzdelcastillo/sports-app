import { getLeague, leagueIdFromFollow } from '../data/leagues'
import { getTeam } from '../data/teams'
import type { DataSource, Fixture } from '../domain/types'
import { NoAnswer } from '../lib/ask'
import { involvesTeam, isMustWatch, withInferredStatus } from '../lib/status'
import { readJson, writeJson } from '../lib/storage'
import { isInWindow, parseUtc, weekWindow } from '../lib/time'
import { t } from '../lib/words'
import { fetchFixturesByIds, fetchLeagueFixtures, fetchTeamFixtures, fetchWeek } from './apiFootball'

const CACHE_KEY = 'sfp.lastGoodWeek.v1'
const CACHE_KEEP_DAYS = 21

interface LastGood {
  fixtures: Fixture[]
  fetchedAt: string
}

/** The last week that arrived in full, kept so a hiccup never empties the app. */
export function readLastGood(): LastGood | null {
  return readJson<LastGood | null>(CACHE_KEY, null)
}

/** Save the week (also used after live results settle). */
export function rememberWeek(fixtures: Fixture[], fetchedAt: string, now = new Date()): void {
  const cutoff = now.getTime() - CACHE_KEEP_DAYS * 24 * 60 * 60 * 1000
  const kept = fixtures.filter((f) => parseUtc(f.kickoffUtc).getTime() >= cutoff)
  writeJson<LastGood>(CACHE_KEY, { fixtures: kept, fetchedAt })
}

export interface WeekResult {
  fixtures: Fixture[]
  /** Games of yours that were in this week and have been moved out of it. */
  movedAway?: Fixture[]
  source: DataSource
  fetchedAt: string
  /** Set only when something went wrong, in words a fan can use. An empty week is not an error. */
  error?: string
}

/** One entry per game. When two answers disagree, the one further along wins: final, then live, then scheduled. */
function furthestAlong(fixtures: Fixture[]): Map<string, Fixture> {
  const rank = (f: Fixture) => (f.status === 'final' ? 3 : f.status === 'live' ? 2 : f.homeScore !== null || f.awayScore !== null ? 1 : 0)
  const map = new Map<string, Fixture>()
  for (const f of fixtures) {
    const have = map.get(f.id)
    if (!have || rank(f) >= rank(have)) map.set(f.id, f)
  }
  return map
}

/**
 * The week on screen: every game of what you follow inside the window. A fresh answer about a game always beats
 * the copy saved on the phone; saved copies only fill in for games the fresh answer does not cover.
 */
export function buildWeek(fresh: Fixture[], follows: string[], start: Date, end: Date, saved: Fixture[] = []): { fixtures: Fixture[]; usedSaved: boolean } {
  const followed = new Set(follows)
  const savedById = furthestAlong(saved)
  const freshById = furthestAlong(fresh)
  // The shared daily list can trail the final whistle by a few minutes. A result we already have is not un-finished by it.
  for (const [id, f] of freshById) {
    const have = savedById.get(id)
    const justEnded = have?.status === 'final' && f.status === 'live' && have.kickoffUtc === f.kickoffUtc && Date.now() - parseUtc(f.kickoffUtc).getTime() < 6 * 60 * 60 * 1000
    if (have && justEnded) freshById.set(id, have)
  }
  const all = new Map([...savedById, ...freshById])
  const fixtures = [...all.values()]
    .filter((f) => isInWindow(f.kickoffUtc, start, end) && follows.some((id) => involvesTeam(f, id)))
    .map((f) => {
      const now = withInferredStatus(f)
      return { ...now, mustWatch: isMustWatch(now, followed) }
    })
    .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || a.id.localeCompare(b.id))
  return { fixtures, usedSaved: fixtures.some((f) => !freshById.has(f.id)) }
}

const META_KEY = 'sfp.fetchMeta.v1'
export const AUTO_REFRESH_MS = 10 * 60 * 1000

/** Clubs and competitions whose games are missing or older than the auto-refresh window. */
export function staleTeams(follows: string[], now = new Date()): string[] {
  const meta = readJson<Record<string, string>>(META_KEY, {})
  return follows.filter((id) => {
    const at = meta[id]
    return !at || now.getTime() - new Date(at).getTime() > AUTO_REFRESH_MS
  })
}

function markFetched(ids: string[], at: string): void {
  const meta = readJson<Record<string, string>>(META_KEY, {})
  for (const id of ids) meta[id] = at
  writeJson(META_KEY, meta)
}

interface Target {
  id: string
  providerId: string
  kind: 'league' | 'team'
}

function targetFor(id: string): Target | null {
  const league = leagueIdFromFollow(id)
  const providerId = league ? getLeague(league).providerId : getTeam(id)?.providerId
  return providerId ? { id, providerId, kind: league ? 'league' : 'team' } : null
}

const utcDay = (iso: string) => new Date(iso).toISOString().slice(0, 10)

/**
 * Saved games the fresh week no longer has: moved to another week, or withdrawn. Ask what became of them, so a moved
 * game is reported as moved instead of lingering at its old time.
 */
async function followUp(saved: Fixture[], fresh: Fixture[], missingDays: string[], isMine: (f: Fixture) => boolean, start: Date, end: Date) {
  const have = new Set(fresh.map((f) => f.id))
  const lost = saved.filter((f) => f.status !== 'final' && isMine(f) && isInWindow(f.kickoffUtc, start, end) && !have.has(f.id) && !missingDays.includes(utcDay(f.kickoffUtc)))
  if (!lost.length) return { kept: saved, found: [] as Fixture[] }
  try {
    const found = await fetchFixturesByIds(lost.map((f) => f.id))
    const gone = new Set(lost.map((f) => f.id))
    return { kept: saved.filter((f) => !gone.has(f.id)), found }
  } catch {
    return { kept: saved, found: [] as Fixture[] } // no answer: keep what we had
  }
}

/** The older way, one question per club, for when the shared week is unavailable. */
async function oneByOne(targets: Target[], start: Date, end: Date): Promise<{ fixtures: Fixture[]; answered: string[] }> {
  const answers = await Promise.allSettled(
    targets.map((t) => (t.kind === 'league' ? fetchLeagueFixtures(getLeague(leagueIdFromFollow(t.id)!), start, end) : fetchTeamFixtures(t.providerId))),
  )
  return {
    fixtures: answers.flatMap((a) => (a.status === 'fulfilled' ? a.value : [])),
    answered: targets.filter((_, i) => answers[i].status === 'fulfilled').map((t) => t.id),
  }
}

/** Load the week for everything the fan follows. Nothing in `toFetch` means what is on the phone is recent enough. */
export async function loadFollowedWeek(follows: string[], toFetch: string[] = follows): Promise<WeekResult> {
  const { start, end } = weekWindow()
  const fetchedAt = new Date().toISOString()
  const lastGood = readLastGood()
  const saved = lastGood?.fixtures ?? []
  if (follows.length === 0) return { fixtures: [], source: 'none', fetchedAt }

  const fromPhone = (source: DataSource, error?: string): WeekResult => ({
    fixtures: buildWeek([], follows, start, end, saved).fixtures,
    source,
    fetchedAt: lastGood?.fetchedAt ?? fetchedAt,
    error,
  })
  if (toFetch.length === 0 && lastGood) return fromPhone('live')

  const targets = follows.map(targetFor).filter((t): t is Target => t !== null)
  let fresh: Fixture[]
  let missingDays: string[] = []
  let answered: string[]
  try {
    const week = await fetchWeek(targets.filter((t) => t.kind === 'team').map((t) => t.providerId), targets.filter((t) => t.kind === 'league').map((t) => t.providerId), start, end)
    fresh = week.fixtures
    missingDays = week.missing
    answered = missingDays.length ? [] : follows
  } catch (error) {
    const wanted = new Set(toFetch.length ? toFetch : follows)
    // The older way helps when our server says no. When nothing answers at all, ten more questions only make a fan wait.
    const got = error instanceof NoAnswer ? { fixtures: [], answered: [] } : await oneByOne(targets.filter((t) => wanted.has(t.id)), start, end)
    // Only when nothing answered at all is something wrong. No games is a perfectly good answer.
    if (got.answered.length === 0) {
      return fromPhone(saved.length ? 'cached' : 'none', saved.length ? t("Can't reach the schedule right now. This is your week as you last saw it.") : t("Can't load your games right now. Check your connection, then tap Refresh."))
    }
    fresh = got.fixtures
    answered = got.answered
  }
  markFetched(answered, fetchedAt)

  const isMine = (f: Fixture) => answered.length === follows.length || answered.length === 0 ? follows.some((id) => involvesTeam(f, id)) : answered.some((id) => involvesTeam(f, id))
  const { kept, found } = await followUp(saved, fresh, missingDays, isMine, start, end)
  const everything = [...fresh, ...found]
  rememberWeek([...new Map([...kept, ...everything].map((f) => [f.id, f])).values()], fetchedAt)

  const { fixtures } = buildWeek(everything, follows, start, end, kept)
  const complete = missingDays.length === 0 && follows.every((id) => answered.includes(id))
  return {
    fixtures,
    movedAway: found.filter((f) => !isInWindow(f.kickoffUtc, start, end)),
    source: complete ? 'live' : 'mixed',
    fetchedAt,
  }
}

export function fixtureById(id: string, pool: Fixture[]): Fixture | undefined {
  return pool.find((f) => f.id === id)
}

/** First paint, before anything is fetched: the week as last saved. */
export function savedWeek(follows: string[]): Fixture[] {
  const { start, end } = weekWindow()
  return buildWeek([], follows, start, end, readLastGood()?.fixtures ?? []).fixtures
}
