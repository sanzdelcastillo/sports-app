/**
 * API-Football (api-sports.io v3) adapter. Everything match-related comes from here:
 * fixtures, live scores and clocks, lineups, events, statistics, standings, clubs, leagues.
 * All calls go through our own server (/api) so the key stays there.
 */
import { getLeague, isHomeLeague, leagueFromProvider } from '../data/leagues'
import { friendlyName, initials, registerTeams, teamByProviderId } from '../data/teams'
import { CUP_CITIES, CUP_SEASON, cupGameOf } from '../data/womensWorldCup'
import type { Fixture, FixtureStatus, League, LeagueId, Team } from '../domain/types'
import { readJson, writeJson } from '../lib/storage'
import { countryName, searchWords } from '../lib/text'
import { API_ORIGIN } from '../lib/site'

export { API_ORIGIN }
export const AF = `${API_ORIGIN}/api/football`
export const PLAYER_PHOTO = (id: number | string) => `https://media.api-sports.io/football/players/${id}.png`

/* ---------- transport ---------- */

export class RateLimited extends Error {
  constructor() {
    super('The data source is busy')
    this.name = 'RateLimited'
  }
}
export class NoDataKey extends Error {
  constructor() {
    super('Football data key not configured')
    this.name = 'NoDataKey'
  }
}

interface Envelope<T> {
  errors?: Record<string, string> | unknown[]
  results?: number
  missing?: string[]
  response?: T
}

/** A few questions at a time: quick on wifi, and never a burst the server would refuse. */
const AT_ONCE = 4
let running = 0
const line: (() => void)[] = []

async function takeTurn<T>(job: () => Promise<T>): Promise<T> {
  if (running >= AT_ONCE) await new Promise<void>((go) => line.push(go))
  running += 1
  try {
    return await job()
  } finally {
    running -= 1
    line.shift()?.()
  }
}

async function ask<T>(url: string, retry: boolean): Promise<Envelope<T>> {
  const res = await fetch(url, { headers: { accept: 'application/json' } })
  if (res.status === 429) {
    if (!retry) throw new RateLimited()
    await new Promise((r) => setTimeout(r, 1500))
    return ask<T>(url, false)
  }
  if (res.status === 503) throw new NoDataKey()
  if (!res.ok) throw new Error(`Football data ${res.status}`)
  const data = (await res.json()) as Envelope<T>
  const errs = data.errors
  if (errs && !Array.isArray(errs) && Object.keys(errs).length) {
    const msg = Object.values(errs)[0]
    if (/limit|rate/i.test(String(msg))) throw new RateLimited()
    throw new Error(String(msg))
  }
  return data
}

export function getJson<T>(url: string): Promise<T> {
  return takeTurn(async () => ((await ask<T>(url, true)).response ?? ([] as unknown)) as T)
}

/* ---------- raw shapes (only the fields we read) ---------- */

export interface AfFixture {
  fixture: {
    id: number
    date: string
    timestamp?: number
    periods?: { first: number | null; second: number | null }
    venue?: { id: number | null; name: string | null; city: string | null }
    status: { long: string; short: string; elapsed: number | null; extra?: number | null }
  }
  league: { id: number; name: string; country: string; logo?: string; season: number; round?: string }
  teams: { home: AfTeamRef; away: AfTeamRef }
  goals: { home: number | null; away: number | null }
  score?: { penalty?: { home: number | null; away: number | null } }
}

export interface AfTeamRef {
  id: number
  name: string
  logo?: string
  winner?: boolean | null
}

export interface AfTeamEntry {
  team: { id: number; name: string; code: string | null; country: string | null; logo: string | null }
  venue?: { name: string | null }
}

export interface AfLeagueEntry {
  league: { id: number; name: string; type: string; logo?: string }
  country: { name: string; code: string | null }
  seasons: { year: number; current: boolean; coverage?: { standings?: boolean } }[]
}

/* ---------- status mapping ---------- */

const LIVE = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'INT', 'LIVE', 'SUSP'])
const FINAL = new Set(['FT', 'AET', 'PEN'])
const SCHEDULED = new Set(['TBD', 'NS'])
const OFF = new Set(['PST', 'CANC', 'ABD', 'AWD', 'WO'])

export function statusOf(short: string): FixtureStatus {
  if (LIVE.has(short)) return 'live'
  if (FINAL.has(short)) return 'final'
  if (OFF.has(short)) return 'postponed'
  return SCHEDULED.has(short) ? 'scheduled' : 'scheduled'
}

function detailOf(short: string, elapsed: number | null, extra?: number | null): string | undefined {
  if (short === 'HT') return 'HT'
  if (short === 'FT') return 'FT'
  if (short === 'AET') return 'AET'
  if (short === 'PEN') return 'Pens'
  if (short === 'PST') return 'Postponed'
  if (short === 'CANC') return 'Cancelled'
  if (short === 'ABD') return 'Abandoned'
  if (short === 'TBD') return 'Time TBD'
  if (LIVE.has(short) && elapsed !== null) return extra ? `${elapsed}+${extra}'` : `${elapsed}'`
  return undefined
}

/* ---------- teams ---------- */

function shortCode(name: string, code: string | null | undefined): string {
  const given = (code ?? '').trim().toUpperCase()
  return given ? given.slice(0, 4) : initials(name)
}

/**
 * A club record from any provider object with an id/name/logo; existing core clubs keep their identity.
 * `leagueId` is the league the club plays in all season, when this source tells us; pass nothing for a cup game.
 */
export function teamFromProvider(ref: { id: number; name: string; code?: string | null; logo?: string | null; country?: string | null; venue?: string | null }, leagueId: LeagueId = 'other'): Team {
  const providerId = String(ref.id)
  const existing = teamByProviderId(providerId)
  const learned = existing && leagueId !== 'other' && existing.leagueId !== leagueId
  if (existing && !learned && (existing.country || !ref.country)) return existing
  const mexican = leagueId === 'femenil' || ref.country === 'Mexico'
  const { name, women } = friendlyName(providerId, ref.name, mexican)
  registerTeams([
    {
      id: existing?.id ?? `t${providerId}`,
      name,
      shortName: shortCode(name, ref.code),
      leagueId,
      country: ref.country ?? '',
      stadium: ref.venue ?? '',
      badgeUrl: ref.logo ?? `https://media.api-sports.io/football/teams/${providerId}.png`,
      providerId,
      color: '#17643F',
      colorSecondary: '#FBF8F0',
      followable: true,
      women,
    },
  ])
  return teamByProviderId(providerId)!
}

/* ---------- fixtures ---------- */

export function mapFixture(f: AfFixture): Fixture | null {
  if (!f?.fixture?.id || !f.teams?.home?.id || !f.teams?.away?.id) return null
  // The source labels league rounds "Regular Season - 17"; cups name theirs ("Round of 16", "League Stage - 5").
  const league = leagueFromProvider(String(f.league.id), f.league.name, countryName(f.league.country), undefined, /^regular season/i.test(f.league.round ?? '') ? 'League' : undefined)
  const leagueId = league.id
  // Only a league game says which league a club belongs to; a cup game says nothing about it.
  const own: LeagueId = isHomeLeague(leagueId) ? leagueId : 'other'
  const home = teamFromProvider(f.teams.home, own)
  const away = teamFromProvider(f.teams.away, own)
  const short = f.fixture.status.short
  const status = statusOf(short)
  // Until a game of the Women's World Cup names its stadium, the source gives all of them the same stand-in hour.
  const cup = String(f.league.id) === '8' && f.league.season === CUP_SEASON && !f.fixture.venue?.name && status === 'scheduled' ? cupGameOf(f.teams.home.id, f.teams.away.id) : undefined
  const kickoffUtc = cup?.kickoffUtc ?? new Date(f.fixture.date).toISOString()
  return {
    id: String(f.fixture.id),
    leagueId,
    leagueName: getLeague(leagueId).name,
    kickoffUtc,
    venue: f.fixture.venue?.name ?? (cup ? `${CUP_CITIES[cup.city].stadium}, ${CUP_CITIES[cup.city].city}` : ''),
    homeTeamId: home.id,
    awayTeamId: away.id,
    homeScore: f.goals.home,
    awayScore: f.goals.away,
    status,
    statusDetail: detailOf(short, f.fixture.status.elapsed, f.fixture.status.extra),
    liveMinute: status === 'live' && f.fixture.status.elapsed !== null ? f.fixture.status.elapsed : undefined,
    liveMinuteAt: status === 'live' ? new Date().toISOString() : undefined,
    livePeriod: status === 'live' ? short : undefined,
    season: String(f.league.season),
    round: f.league.round ?? undefined,
  }
}

/** A club's next games and a few recent results. No season needed, so it works in every league's calendar. */
export async function fetchTeamFixtures(providerId: string): Promise<Fixture[]> {
  const [next, last] = await Promise.all([
    getJson<AfFixture[]>(`${AF}/fixtures?team=${providerId}&next=15`),
    getJson<AfFixture[]>(`${AF}/fixtures?team=${providerId}&last=8`),
  ])
  return [...last, ...next].map(mapFixture).filter((f): f is Fixture => f !== null)
}

function ymd(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** Following a cup means the cup proper; nobody wants 80 qualifying ties between non-league sides. */
const EARLY_ROUND = /qualif|prelim|extra preliminary/i

/** A game worth showing: one of the fan's clubs, or a competition they follow past its qualifying rounds. */
export function isWanted(row: AfFixture, clubs: Set<string>): boolean {
  return clubs.has(String(row.teams.home.id)) || clubs.has(String(row.teams.away.id)) || !EARLY_ROUND.test(row.league.round ?? '')
}

/** Every game in a competition inside a date window. */
export async function fetchLeagueFixtures(league: League, from: Date, to: Date): Promise<Fixture[]> {
  if (!league.providerId) return []
  const season = await seasonOf(league)
  const rows = await getJson<AfFixture[]>(`${AF}/fixtures?league=${league.providerId}&season=${season}&from=${ymd(from)}&to=${ymd(to)}`)
  return rows
    .filter((r) => !EARLY_ROUND.test(r.league.round ?? ''))
    .map(mapFixture)
    .filter((f): f is Fixture => f !== null)
}

export interface WeekOfGames {
  fixtures: Fixture[]
  /** Days (UTC, YYYY-MM-DD) the source did not answer for. */
  missing: string[]
}

/**
 * Every game of these clubs and competitions inside a date window, in one request. The server cuts it out of daily
 * lists that all fans share, so a fan with twenty clubs costs no more than a fan with one.
 */
export async function fetchWeek(teamIds: string[], leagueIds: string[], from: Date, to: Date): Promise<WeekOfGames> {
  const params = new URLSearchParams({ from: ymd(from), to: ymd(to) })
  // Sorted, so the same follows always make the same address.
  if (teamIds.length) params.set('teams', [...new Set(teamIds)].sort((a, b) => Number(a) - Number(b)).join(','))
  if (leagueIds.length) params.set('leagues', [...new Set(leagueIds)].sort((a, b) => Number(a) - Number(b)).join(','))
  const data = await takeTurn(() => ask<AfFixture[]>(`${API_ORIGIN}/api/week?${params}`, true))
  if (!Array.isArray(data.response)) throw new Error('The week did not arrive')
  const mine = new Set(teamIds)
  const fixtures = data.response
    .filter((r) => isWanted(r, mine))
    .map(mapFixture)
    .filter((f): f is Fixture => f !== null)
  return { fixtures, missing: data.missing ?? [] }
}

/** Everything these clubs and competitions have ahead, as far as the schedules go. For "My soccer bill". */
export async function fetchAhead(teamIds: string[], leagueIds: string[]): Promise<Fixture[]> {
  const sorted = (ids: string[]) => [...new Set(ids)].sort((a, b) => Number(a) - Number(b)).join(',')
  const params = new URLSearchParams()
  if (teamIds.length) params.set('teams', sorted(teamIds))
  if (leagueIds.length) params.set('leagues', sorted(leagueIds))
  const data = await takeTurn(() => ask<AfFixture[]>(`${API_ORIGIN}/api/ahead?${params}`, true))
  if (!Array.isArray(data.response)) throw new Error('The season ahead did not arrive')
  const mine = new Set(teamIds)
  return data.response
    .filter((r) => isWanted(r, mine))
    .map(mapFixture)
    .filter((f): f is Fixture => f !== null)
}

const NEXT_TTL_MS = 12 * 60 * 60 * 1000

async function nextGame(key: string, question: string): Promise<Fixture | null> {
  const cached = readJson<{ fixture: Fixture | null; fetchedAt: string } | null>(key, null)
  const passed = cached?.fixture && new Date(cached.fixture.kickoffUtc).getTime() < Date.now()
  if (cached && !passed && Date.now() - new Date(cached.fetchedAt).getTime() < NEXT_TTL_MS) return cached.fixture
  const rows = await getJson<AfFixture[]>(`${AF}/fixtures?${question}&next=1`)
  const fixture = rows.map(mapFixture).find((f): f is Fixture => f !== null) ?? null
  writeJson(key, { fixture, fetchedAt: new Date().toISOString() })
  return fixture
}

/** The next scheduled game in a competition, for "Next Oct 13" between matchdays. Kept half a day. */
export async function fetchNextLeagueFixture(league: League): Promise<Fixture | null> {
  return league.providerId ? nextGame(`sfp.nextGame.${league.id}`, `league=${league.providerId}`) : null
}

/** A club's next game when it has none this week. Kept half a day. */
export async function fetchNextTeamFixture(team: Team): Promise<Fixture | null> {
  return team.providerId ? nextGame(`sfp.nextGame.team.${team.providerId}`, `team=${team.providerId}`) : null
}

/** European-style seasons are named by their starting year; a July cut-over is right for most of the world. */
export function seasonGuess(d = new Date()): number {
  return d.getUTCMonth() >= 6 ? d.getUTCFullYear() : d.getUTCFullYear() - 1
}

const SEASONS_KEY = 'sfp.seasons.v1'
const SEASONS_TTL_MS = 24 * 60 * 60 * 1000

interface Seasons {
  /** Provider league id → the year that names its current season. */
  seasons: Record<string, number>
  /** Leagues whose season runs across two calendar years (2026-27). */
  twoYears: string[]
  fetchedAt: string
}

let seasonsJob: Promise<Seasons | null> | null = null

/** Which season every competition is in, from the data source. Kept a day; an older copy beats none. */
export function loadSeasons(): Promise<Seasons | null> {
  const cached = readJson<Seasons | null>(SEASONS_KEY, null)
  if (cached && Date.now() - new Date(cached.fetchedAt).getTime() < SEASONS_TTL_MS) return Promise.resolve(cached)
  seasonsJob ??= (async () => {
    try {
      const res = await fetch(`${API_ORIGIN}/api/seasons`, { headers: { accept: 'application/json' } })
      const data = res.ok ? ((await res.json()) as Partial<Seasons>) : null
      if (!data?.seasons || Object.keys(data.seasons).length === 0) return cached
      const fresh: Seasons = { seasons: data.seasons, twoYears: data.twoYears ?? [], fetchedAt: new Date().toISOString() }
      writeJson(SEASONS_KEY, fresh)
      return fresh
    } catch {
      return cached
    } finally {
      seasonsJob = null
    }
  })()
  return seasonsJob
}

/** The season a competition is in now. Years typed into the app go stale; the source knows. */
export async function seasonOf(league: Pick<League, 'providerId' | 'currentSeason'>): Promise<number> {
  const known = league.providerId ? (await loadSeasons())?.seasons[league.providerId] : undefined
  return known ?? league.currentSeason ?? seasonGuess()
}

/** "2026-27" for leagues that run across the new year, "2026" for the rest. */
export function seasonLabel(league: Pick<League, 'providerId'>, season: string | number): string {
  const year = Number(season)
  const across = readJson<Seasons | null>(SEASONS_KEY, null)?.twoYears.includes(league.providerId ?? '')
  return across ? `${year}-${String((year + 1) % 100).padStart(2, '0')}` : String(year)
}

/** One game by id, for shared links opened by someone who doesn't follow either club. */
export async function fetchFixtureById(id: string): Promise<Fixture | null> {
  if (!/^\d+$/.test(id)) return null
  const rows = await getJson<AfFixture[]>(`${AF}/fixtures?id=${id}`)
  return rows.map(mapFixture).find((f): f is Fixture => f !== null) ?? null
}

/** Several games by id in one request (the provider takes up to 20 dash-separated ids). */
export async function fetchFixturesByIds(ids: string[]): Promise<Fixture[]> {
  const clean = [...new Set(ids.filter((id) => /^\d+$/.test(id)))]
  const out: Fixture[] = []
  for (let i = 0; i < clean.length; i += 20) {
    const rows = await getJson<AfFixture[]>(`${AF}/fixtures?ids=${clean.slice(i, i + 20).join('-')}`)
    out.push(...rows.map(mapFixture).filter((f): f is Fixture => f !== null))
  }
  return out
}

/** Everything in play right now, one request for the whole world. */
export async function fetchLiveFixtures(): Promise<Fixture[]> {
  const rows = await getJson<AfFixture[]>(`${AF}/fixtures?live=all`)
  return rows.map(mapFixture).filter((f): f is Fixture => f !== null)
}

/* ---------- clubs and leagues ---------- */

export async function fetchLeagueTeams(league: League): Promise<Team[]> {
  if (!league.providerId) return []
  const season = await seasonOf(league)
  const own: LeagueId = isHomeLeague(league.id) ? league.id : 'other'
  const list = async (year: number) => getJson<AfTeamEntry[]>(`${AF}/teams?league=${league.providerId}&season=${year}`)
  let rows = await list(season)
  // A brand-new season can be announced before its clubs are entered; last season's list is better than none.
  if (rows.length === 0) rows = await list(season - 1)
  return rows.map((r) => teamFromProvider({ ...r.team, venue: r.venue?.name ?? null }, own))
}

/** Tournaments whose entry lists together name every national team a fan would look for. */
const NATIONAL_LISTS = ['league=1&season=2026', 'league=5&season=2026', 'league=9&season=2024', 'league=22&season=2025']
const WOMENS_NATIONAL_LISTS = ['league=8&season=2027', 'league=927&season=2026', 'league=880&season=2027', 'league=1206&season=2025']

/** National teams, men's or women's, de-duplicated, A to Z. */
export async function fetchNationalTeams(women = false): Promise<Team[]> {
  const lists = await Promise.all(
    (women ? WOMENS_NATIONAL_LISTS : NATIONAL_LISTS).map((s) => getJson<(AfTeamEntry & { team: { national?: boolean } })[]>(`${AF}/teams?${s}`).catch(() => [])),
  )
  const seen = new Set<number>()
  const out: Team[] = []
  for (const r of lists.flat()) {
    if (!r?.team?.id || r.team.national === false || seen.has(r.team.id)) continue
    seen.add(r.team.id)
    out.push(teamFromProvider({ ...r.team, venue: r.venue?.name ?? null }, 'national'))
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

/** Academy and reserve sides are never what a fan is looking for. */
const RESERVES = /\bU-?\d\d\b|\s(II|III|B|C)$|\b(Reserves?|Youth|Academy)\b/i

/** Clubs and national teams by name, anywhere in the world. The source takes letters, digits and spaces only. */
export async function searchTeams(query: string): Promise<Team[]> {
  const q = searchWords(query)
  if (q.length < 3) return []
  const find = (text: string) => getJson<AfTeamEntry[]>(`${AF}/teams?search=${encodeURIComponent(text)}`)
  let rows = await find(q)
  // "al nassr" finds nothing there because the club is filed as "Al-Nassr": try its longest word and check the rest here.
  if (rows.length === 0 && q.includes(' ')) {
    const words = q.split(' ')
    const longest = [...words].sort((a, b) => b.length - a.length)[0]
    if (longest.length >= 3) rows = (await find(longest)).filter((r) => words.every((w) => searchWords(r.team.name).includes(w)))
  }
  return rows
    .filter((r) => !RESERVES.test(r.team.name))
    .slice(0, 40)
    .map((r) => teamFromProvider({ ...r.team, venue: r.venue?.name ?? null }))
}

/** Clubs by the source's own ids: for a setup code from an older version, which carried ids and nothing else. */
export async function fetchTeamsByIds(providerIds: string[]): Promise<Team[]> {
  const lists = await Promise.all(providerIds.slice(0, 40).map((id) => getJson<AfTeamEntry[]>(`${AF}/teams?id=${id}`).catch(() => [])))
  return lists.flat().map((r) => teamFromProvider({ ...r.team, venue: r.venue?.name ?? null }))
}

export interface LeagueDirectoryEntry {
  id: string
  name: string
  country: string
  type: 'League' | 'Cup'
  season: number | null
  /** The source keeps a table for this season, or for the last one when this one has not started. */
  table: boolean
}

export async function fetchLeagueDirectory(): Promise<LeagueDirectoryEntry[]> {
  const rows = await getJson<AfLeagueEntry[]>(`${AF}/leagues`)
  return rows.map((r) => {
    const current = r.seasons.find((s) => s.current) ?? r.seasons[r.seasons.length - 1]
    // The table screen falls back one season, so a tournament from years ago does not count.
    const before = r.seasons.find((s) => s.year === (current?.year ?? 0) - 1)
    return {
      id: String(r.league.id),
      name: r.league.name,
      country: countryName(r.country.name),
      type: r.league.type === 'Cup' ? 'Cup' : 'League',
      season: current?.year ?? null,
      table: Boolean(current?.coverage?.standings || before?.coverage?.standings),
    }
  })
}
