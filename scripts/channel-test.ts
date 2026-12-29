/**
 * The weekly test of our channels. It reads once more what the broadcasters publish about their own games, asks the live
 * app about the same games the way a fan's phone does, and counts how often the two say the same.
 *   npx tsx scripts/channel-test.ts [folder]      writes score.json there and keeps the weeks it already had
 * .github/workflows/channels.yml runs it every Monday. The app shows the last score on "Where this comes from", and the
 * morning check (scripts/daily-check.mjs) tells the owner about a wrong channel.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getLeague } from '../src/data/leagues'
import type { Country } from '../src/data/rights'
import { destinationsForFixture, setCountry } from '../src/data/watch'
import type { DestinationId, Fixture, FixtureBroadcast, LeagueId } from '../src/domain/types'
import { mapFixture, type AfFixture } from '../src/services/apiFootball'
import { attachBroadcasts, broadcastsFromNames, listingsNeeded, matchListings, type ListingEvent } from '../src/services/broadcasts'
// @ts-expect-error plain JS module
import { compact } from '../api/_tv.js'
// @ts-expect-error plain JS module
import { readAll } from './read-schedules.mjs'

const SITE = process.env.PITCHSIDE_SITE || 'https://pitchside-multibrands1.vercel.app'
const FEED = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
const DAYS = 14
const DAY_MS = 86_400_000
const KEEP_WEEKS = 30

/** The broadcasters' names for a competition → ours. */
const LEAGUES: Record<string, LeagueId> = { 'eng.1': 'epl', 'por.1': 'primeira', 'fra.1': 'ligue1', 'tur.1': 'superlig', 'esp.1': 'laliga', 'usa.1': 'mls', 'usa.nwsl': 'nwsl', 'can.nsl': 'nsl', 'can.cpl': 'canpl' }

export interface Said {
  league: string
  day: string
  at: string
  home: string
  away: string
  names: string[]
}
export interface Source {
  by: string
  country: Country
  family?: string[]
  games: Said[]
}
export interface Row {
  by: string
  country: Country
  league: LeagueId
  asked: number
  right: number
}
export interface Week {
  at: string
  site: string
  /** Games in the days ahead for which the broadcaster names a channel. */
  asked: number
  right: number
  /** The app says "not set yet" although the broadcaster has said. */
  waiting: number
  wrong: number
  /** Not in our schedule at that hour: the kickoff has moved, or a club goes by another name. */
  absent: number
  by: Row[]
  /** The listings feed by itself against the broadcaster, last week's games included: two sources that do not know each other. */
  feed?: { asked: number; same: number }
  notes: string[]
}

const names = (list: { id: DestinationId; name?: string }[]) => new Set(list.map((b) => `${b.id}${b.name ? `:${b.name}` : ''}`))
/** NBC's games are on Peacock too, whether or not the list says so. */
const whole = (set: Set<string>, league: string) => (league === 'eng.1' && set.has('nbc') ? new Set([...set, 'peacock']) : set)
const same = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x))

/** What the app says about one game, against what its broadcaster says. The broadcaster speaks for its own channels only. */
export function judge(game: Said, fixture: Fixture | undefined, family: string[] = []): { verdict: 'right' | 'waiting' | 'wrong' | 'absent'; told: string[] } {
  if (!fixture) return { verdict: 'absent', told: [] }
  const theirs = whole(names(broadcastsFromNames(game.names)), game.league)
  const own = new Set([...theirs, ...names(broadcastsFromNames(family))])
  const listed = destinationsForFixture(fixture, []).filter((d) => d.listed)
  const told = listed.map((d) => d.name)
  if (!listed.length) return { verdict: 'waiting', told }
  const ours = whole(names((fixture.broadcasts ?? []).filter((b) => own.has(b.id) || own.has(`${b.id}:${b.name}`) || b.id === 'tsn')), game.league)
  return { verdict: same(theirs, ours) ? 'right' : 'wrong', told }
}

async function get<T>(url: string): Promise<T> {
  let trouble = ''
  for (let tries = 1; tries <= 3; tries += 1) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { 'user-agent': 'Pitchside channel test' } })
      if (r.ok) return (await r.json()) as T
      trouble = `answered ${r.status}`
    } catch (error) {
      trouble = error instanceof Error ? error.message : 'did not answer'
    }
    await new Promise((go) => setTimeout(go, tries * 4000))
  }
  throw new Error(`${new URL(url).pathname} ${trouble}`)
}

const ymd = (at: number) => new Date(at).toISOString().slice(0, 10)

/** Our own schedule for the days ahead, with the channels the live app gives a phone in that country. */
async function asAPhone(country: Country, leagues: LeagueId[], now: number): Promise<Fixture[]> {
  setCountry(country)
  const ids = leagues.map((id) => getLeague(id).providerId).filter(Boolean)
  const week = await get<{ response: AfFixture[] }>(`${SITE}/api/week?from=${ymd(now)}&to=${ymd(now + (DAYS + 1) * DAY_MS)}&leagues=${ids.join(',')}`)
  const fixtures = week.response.map(mapFixture).filter((f): f is Fixture => f !== null)
  const { days, read } = listingsNeeded(fixtures)
  const found: Record<string, ListingEvent[]> = {}
  for (const day of [...new Set(days.map((d) => d.day))]) {
    const slugs = days.filter((d) => d.day === day).map((d) => d.slug)
    const answer = await get<{ leagues: Record<string, ListingEvent[]> }>(`${SITE}/api/broadcasts?leagues=${[...new Set(slugs)].sort().join(',')}&date=${day}${country === 'us' ? '' : `&country=${country}`}`)
    for (const [slug, events] of Object.entries(answer.leagues)) found[`${slug}|${day}`] = events
  }
  return attachBroadcasts(fixtures, read(found) as Record<string, FixtureBroadcast[]>)
}

/** Does the feed, left to itself, say the same as the broadcaster? Only games for which it names one of its channels. */
async function feedAgainst(source: Source, games: Said[]): Promise<{ asked: number; same: number }> {
  const score = { asked: 0, same: 0 }
  const family = names(broadcastsFromNames(source.family ?? []))
  for (const day of [...new Set(games.map((g) => g.day))]) {
    for (const league of [...new Set(games.filter((g) => g.day === day).map((g) => g.league))]) {
      const events = compact(await get(`${FEED}/${league}/scoreboard?dates=${day}`)) as ListingEvent[]
      for (const game of games.filter((g) => g.day === day && g.league === league)) {
        const event = events.find((e) => Math.abs(Date.parse(e.date) - Date.parse(game.at)) < 20 * 60_000 && matchOne(game, e))
        const theirs = whole(new Set([...names(broadcastsFromNames(event?.names ?? []))].filter((n) => family.has(n))), league)
        if (!theirs.size) continue
        score.asked += 1
        if (same(theirs, whole(names(broadcastsFromNames(game.names)), league))) score.same += 1
      }
    }
  }
  return score
}

const alike = (a: string, b: string) => {
  const words = (s: string) => new Set(s.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase().match(/[a-z]{3,}/g))
  const [x, y] = [words(a), words(b)]
  return [...x].some((w) => y.has(w))
}
const matchOne = (g: Said, e: ListingEvent) => alike(g.home, e.home) && alike(g.away, e.away)

/** `before` is what the robot read earlier: it still knows where last week's games were, which the pages no longer say. */
export async function test(before: Source[] = [], now = Date.now()): Promise<Week> {
  const { sources, trouble } = (await readAll({ before, now: new Date(now) })) as { sources: Source[]; trouble: string[] }
  const notes = [...trouble]
  const week: Week = { at: new Date(now).toISOString(), site: SITE, asked: 0, right: 0, waiting: 0, wrong: 0, absent: 0, by: [], notes }
  for (const source of sources) {
    const soon = source.games.filter((g) => Date.parse(g.at) > now && Date.parse(g.at) < now + DAYS * DAY_MS && LEAGUES[g.league])
    const leagues = [...new Set(soon.map((g) => LEAGUES[g.league]))]
    if (!leagues.length) continue
    const fixtures = await asAPhone(source.country, leagues, now)
    for (const league of leagues) {
      const games = soon.filter((g) => LEAGUES[g.league] === league)
      const ours = fixtures.filter((f) => f.leagueId === league)
      const found = matchListings(ours, games.map((g) => ({ date: g.at, home: g.home, away: g.away, names: g.names })))
      const of = new Map([...found].map(([id, e]) => [`${e.date}|${e.home}|${e.away}`, ours.find((f) => f.id === id)!]))
      const row: Row = { by: source.by, country: source.country, league, asked: games.length, right: 0 }
      for (const game of games) {
        const { verdict, told } = judge(game, of.get(`${game.at}|${game.home}|${game.away}`), source.family)
        week[verdict] += 1
        if (verdict === 'right') row.right += 1
        else notes.push(`${game.day} ${game.home} v ${game.away}: ${source.by} says ${game.names.join(' and ')}, the app ${verdict === 'waiting' ? 'says "not set yet"' : verdict === 'absent' ? 'has no such game at that hour' : `says ${told.join(' and ')}`}`)
      }
      week.asked += games.length
      week.by.push(row)
    }
    if (source.country === 'us') {
      const score = await feedAgainst(source, source.games.filter((g) => Date.parse(g.at) < now + 7 * DAY_MS))
      week.feed = { asked: (week.feed?.asked ?? 0) + score.asked, same: (week.feed?.same ?? 0) + score.same }
    }
  }
  return week
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2] || '.'
  const file = path.join(folder, 'score.json')
  const before = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { weeks: Week[] }).weeks : []
  const read = path.join(folder, 'schedules.json')
  const week = await test(existsSync(read) ? (JSON.parse(readFileSync(read, 'utf8')) as { sources: Source[] }).sources : [])
  // A second run on the same day replaces the first.
  const weeks = [week, ...before.filter((w) => w.at.slice(0, 10) !== week.at.slice(0, 10))].slice(0, KEEP_WEEKS)
  mkdirSync(folder, { recursive: true })
  writeFileSync(file, `${JSON.stringify({ about: 'Made by scripts/channel-test.ts: the channels in the app against what the broadcasters publish themselves. Newest first.', weeks }, null, 1)}\n`)
  const lines = [
    `${week.right} of ${week.asked} games in the next ${DAYS} days are right. Not set yet: ${week.waiting}. Wrong: ${week.wrong}. Not found: ${week.absent}.`,
    ...week.by.map((r) => `- ${getLeague(r.league).name} (${r.country.toUpperCase()}), against ${r.by}: ${r.right} of ${r.asked}`),
    ...(week.feed ? [`- The listings feed by itself against the broadcaster: the same for ${week.feed.same} of ${week.feed.asked}`] : []),
    ...week.notes.map((n) => `- ${n}`),
  ].join('\n')
  console.log(lines)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines}\n`)
}
