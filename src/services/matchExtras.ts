/**
 * Per-game detail from API-Football: lineups (with pitch positions), standings, events and stats.
 * Cached on device; live games refresh on a short cycle.
 */
import { getLeague, isHomeLeague } from '../data/leagues'
import { getTeam } from '../data/teams'
import type { Fixture, LeagueId } from '../domain/types'
import { matchupOf, termOf } from '../lib/names'
import { readJson, writeJson } from '../lib/storage'
import { capital, said, t } from '../lib/words'
import { AF, getJson, PLAYER_PHOTO, seasonGuess, seasonOf, teamFromProvider } from './apiFootball'

/* ---------- lineups ---------- */

export type LineupSlot = 'GK' | 'DEF' | 'MID' | 'FWD' | 'SUB'

export interface LineupPlayer {
  id: string
  name: string
  number: number | null
  slot: LineupSlot
  /** Pitch grid from the source: row 1 is the goalkeeper line, columns run left to right. */
  row?: number
  col?: number
  cutoutUrl?: string
}

export interface TeamLineup {
  starters: LineupPlayer[]
  bench: LineupPlayer[]
  /** Formation as published, e.g. "4-2-3-1". */
  shape: string | null
  coach?: string
}

export interface MatchLineup {
  home: TeamLineup
  away: TeamLineup
  fetchedAt: string
}

interface RawLineupPlayer {
  player: { id: number; name: string; number: number | null; pos: string | null; grid: string | null }
}

interface RawLineup {
  team: { id: number; name: string }
  coach?: { id: number | null; name: string | null }
  formation: string | null
  startXI: RawLineupPlayer[]
  substitutes: RawLineupPlayer[]
}

const LINEUP_TTL_MS = 10 * 60 * 1000
const LINEUP_PREMATCH_TTL_MS = 3 * 60 * 1000

function slotFor(pos: string | null | undefined): LineupSlot {
  const p = (pos ?? '').toUpperCase()
  if (p === 'G') return 'GK'
  if (p === 'D') return 'DEF'
  if (p === 'M') return 'MID'
  if (p === 'F') return 'FWD'
  return 'SUB'
}

const SLOT_ORDER: Record<LineupSlot, number> = { GK: 0, DEF: 1, MID: 2, FWD: 3, SUB: 4 }

function player(raw: RawLineupPlayer, bench: boolean): LineupPlayer {
  const [row, col] = (raw.player.grid ?? '').split(':').map((n) => Number(n))
  return {
    id: String(raw.player.id),
    name: raw.player.name,
    number: raw.player.number,
    slot: bench ? 'SUB' : slotFor(raw.player.pos),
    row: Number.isFinite(row) && row > 0 ? row : undefined,
    col: Number.isFinite(col) && col > 0 ? col : undefined,
    cutoutUrl: raw.player.id ? PLAYER_PHOTO(raw.player.id) : undefined,
  }
}

export function mapLineups(raw: RawLineup[], homeProviderId: string): { home: TeamLineup; away: TeamLineup } {
  const side = (isHome: boolean): TeamLineup => {
    const entry = raw.find((r) => (String(r.team.id) === homeProviderId) === isHome)
    if (!entry) return { starters: [], bench: [], shape: null }
    const starters = entry.startXI.map((p) => player(p, false)).sort((a, b) => SLOT_ORDER[a.slot] - SLOT_ORDER[b.slot] || (a.row ?? 0) - (b.row ?? 0) || (a.col ?? 0) - (b.col ?? 0))
    const bench = entry.substitutes.map((p) => player(p, true))
    return { starters, bench, shape: entry.formation, coach: entry.coach?.name ?? undefined }
  }
  return { home: side(true), away: side(false) }
}

/** Shape by counting rows, for a lineup that arrived without a formation string. */
export function shapeOf(starters: LineupPlayer[]): string | null {
  const rows = new Map<number, number>()
  for (const p of starters) if (p.row && p.row > 1) rows.set(p.row, (rows.get(p.row) ?? 0) + 1)
  if (rows.size === 0) return null
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([, n]) => n).join('-')
}

function fresh(fetchedAt: string, ttl: number): boolean {
  return Date.now() - new Date(fetchedAt).getTime() < ttl
}

export async function fetchLineup(fixture: Fixture): Promise<MatchLineup | null> {
  const key = `sfp.lineup.${fixture.id}`
  const cached = readJson<MatchLineup | null>(key, null)
  const ttl = fixture.status === 'final' ? 7 * 24 * 60 * 60 * 1000 : fixture.status === 'live' ? LINEUP_TTL_MS : LINEUP_PREMATCH_TTL_MS
  if (cached && (cached.home.starters.length > 0 || fixture.status === 'final') && fresh(cached.fetchedAt, ttl)) return cached
  const home = getTeam(fixture.homeTeamId)
  const raw = await getJson<RawLineup[]>(`${AF}/fixtures/lineups?fixture=${fixture.id}`)
  const mapped = mapLineups(raw, home?.providerId ?? '')
  const lineup: MatchLineup = { ...mapped, fetchedAt: new Date().toISOString() }
  writeJson(key, lineup)
  return lineup
}

/* ---------- standings ---------- */

export interface StandingRow {
  teamProviderId: string
  team: string
  rank: number
  played: number
  won: number
  drawn: number
  lost: number
  goalDiff: number
  points: number
  /** Most recent last, e.g. "WWDLW". */
  form: string
  note?: string
  badgeUrl?: string
  group?: string
}

export interface LeagueTable {
  leagueId: LeagueId
  season: string
  rows: StandingRow[]
  fetchedAt: string
}

interface RawStandingRow {
  rank: number
  team: { id: number; name: string; logo: string | null }
  points: number
  goalsDiff: number
  group?: string | null
  form?: string | null
  description?: string | null
  all: { played: number; win: number; draw: number; lose: number }
}

interface RawStandings {
  league: { id: number; season: number; standings: RawStandingRow[][] }
}

const TABLE_TTL_MS = 60 * 60 * 1000

export function mapStandings(raw: RawStandings[]): StandingRow[] {
  const groups = raw[0]?.league.standings ?? []
  const sectioned = groups.length > 1 // conferences, groups, league phases with splits
  return groups.flatMap((rows) =>
    rows.map<StandingRow>((r) => ({
      teamProviderId: String(r.team.id),
      team: r.team.name,
      rank: r.rank,
      played: r.all.played,
      won: r.all.win,
      drawn: r.all.draw,
      lost: r.all.lose,
      goalDiff: r.goalsDiff,
      points: r.points,
      // The source writes the newest result first. We read left to right, oldest to newest.
      form: [...(r.form ?? '').replace(/[^WDL]/g, '')].reverse().join(''),
      note: r.description?.trim() || undefined,
      badgeUrl: r.team.logo ?? undefined,
      group: sectioned && r.group ? r.group : undefined,
    })),
  )
}

export function seasonFor(leagueId: LeagueId, kickoffUtc: string): string {
  const league = getLeague(leagueId)
  return String(league.currentSeason ?? seasonGuess(new Date(kickoffUtc)))
}

/**
 * Standings for a competition. Empty rows mean the source has no table (knockout cups, or none yet). Without a season it
 * is the current one, or the one before while the new season has not kicked off.
 */
export async function fetchStandings(leagueId: LeagueId, season?: string): Promise<LeagueTable | null> {
  const league = getLeague(leagueId)
  if (!league.providerId) return null
  const now = season ? Number(season) : await seasonOf(league)
  const table = await tableFor(leagueId, league.providerId, now)
  if (season || table.rows.some((r) => r.played > 0)) return table
  const last = await tableFor(leagueId, league.providerId, now - 1).catch(() => null)
  return last?.rows.length ? last : table
}

async function tableFor(leagueId: LeagueId, providerId: string, season: number): Promise<LeagueTable> {
  const key = `sfp.table.${leagueId}.${season}.v3`
  const cached = readJson<LeagueTable | null>(key, null)
  if (cached && fresh(cached.fetchedAt, TABLE_TTL_MS)) return cached
  const raw = await getJson<RawStandings[]>(`${AF}/standings?league=${providerId}&season=${season}`)
  const rows = mapStandings(raw)
  const own: LeagueId = isHomeLeague(leagueId) ? leagueId : 'other'
  for (const row of rows) teamFromProvider({ id: Number(row.teamProviderId), name: row.team, logo: row.badgeUrl }, own)
  const table: LeagueTable = { leagueId, season: String(season), rows, fetchedAt: new Date().toISOString() }
  writeJson(key, table)
  return table
}

export async function fetchTable(fixture: Fixture): Promise<LeagueTable | null> {
  return fetchStandings(fixture.leagueId, fixture.season ?? seasonFor(fixture.leagueId, fixture.kickoffUtc))
}

export type PlaceKind = 'top' | 'second' | 'third' | 'playoff' | 'up' | 'risk' | 'down'

/**
 * What finishing in this place means, from the source's own label, in words a fan uses:
 * "Promotion - Champions League (League phase)" → Champions League; "Relegation - LaLiga2" → Relegation.
 */
export function placeOf(note: string | undefined): { kind: PlaceKind; label: string } | null {
  const n = (note ?? '').trim().toLowerCase()
  if (!n) return null
  if (/relegation group/.test(n)) return { kind: 'risk', label: t('Relegation group') }
  if (/relegation/.test(n) && /play-?offs?|\(relegation\)/.test(n)) return { kind: 'risk', label: t('Relegation playoff') }
  if (/^relegation/.test(n)) return { kind: 'down', label: t('Relegation') }
  if (/championship group/.test(n)) return { kind: 'up', label: t('Title group') }
  if (/sudamericana/.test(n)) return { kind: 'third', label: 'Copa Sudamericana' }
  // Knockout rounds of the competition itself: "(Play Offs: 1/8-finals)", "Quarter-finals", "Round of 32".
  if (/championship \(play offs/.test(n)) return { kind: 'playoff', label: t('Promotion playoffs') }
  if (/liga mx/.test(n) && /finals/.test(n)) return { kind: 'top', label: t('Playoffs|Mexico') }
  if (/nwsl/.test(n) && /finals/.test(n)) return { kind: 'top', label: t('Playoffs') }
  if (/mls/.test(n) && /finals/.test(n)) return /1\/16/.test(n) ? { kind: 'playoff', label: t('Wild card round') } : { kind: 'top', label: t('Playoffs') }
  // In the women's Champions League only the top four skip the extra round; in the men's competitions the top eight do.
  if (/1\/16-finals/.test(n) || (/women/.test(n) && /1\/8-finals/.test(n))) return { kind: 'playoff', label: t('Knockout playoffs') }
  if (/1\/8-finals/.test(n)) return { kind: 'top', label: t('Round of 16') }
  if (/quarter-finals/.test(n)) return { kind: 'top', label: t('Quarterfinals') }
  if (/semi-finals/.test(n)) return { kind: 'top', label: t('Semifinals') }
  const round = /round of (\d+)/.exec(n)
  if (round) return { kind: 'top', label: said(`Round of ${round[1]}`) }
  if (/knockout/.test(n)) return { kind: 'top', label: t('Knockout stage') }
  // Places in next season's continental cups.
  const early = /qualif|play-? ?offs?/.test(n)
  if (/libertadores|libc/.test(n)) return early ? { kind: 'second', label: t('{competition} qualifying', { competition: 'Copa Libertadores' }) } : { kind: 'top', label: 'Copa Libertadores' }
  if (/gulf club/.test(n)) return { kind: 'third', label: 'Gulf Club Champions League' }
  if (/afc champions league 2/.test(n)) return { kind: 'third', label: said('AFC Champions League Two') }
  if (/champions league|champions cup/.test(n)) {
    const name = /afc/.test(n) ? 'AFC Champions League' : /champions cup/.test(n) ? 'Champions Cup' : 'Champions League'
    return early ? { kind: 'second', label: t('{competition} qualifying', { competition: said(name) }) } : { kind: 'top', label: said(name) }
  }
  if (/europa league/.test(n)) return { kind: 'second', label: early ? t('{competition} qualifying', { competition: said('Europa League') }) : said('Europa League') }
  if (/conference league/.test(n)) return { kind: 'third', label: said('Conference League') }
  if (/promotion/.test(n)) return early ? { kind: 'playoff', label: t('Promotion playoff') } : { kind: 'up', label: t('Promotion') }
  if (/^qualifying$/.test(n)) return { kind: 'second', label: t('European qualifying') }
  if (/^play-?offs?$/.test(n)) return { kind: 'third', label: t('European playoff') }
  return null
}

/* ---------- highlights ---------- */

export interface Highlight {
  url: string
}

/** A search link is honest and always works; no provider gives us licensed highlight clips. */
export function highlightSearch(fixture: Fixture): Highlight {
  const q = t('{matchup} highlights {date}', { matchup: matchupOf(getTeam(fixture.homeTeamId), getTeam(fixture.awayTeamId)), date: fixture.kickoffUtc.slice(0, 10) })
  return { url: `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}` }
}

/* ---------- match events and stats ---------- */

export type EventKind = 'goal' | 'own-goal' | 'penalty' | 'missed-penalty' | 'yellow' | 'red' | 'sub' | 'var' | 'other'

export interface MatchEvent {
  minute: number
  extra?: number
  side: 'home' | 'away'
  kind: EventKind
  player: string
  /** Who made the pass, or whose place a substitute took. */
  other?: string
  /** What the source says about a card or a video review. */
  note?: string
}

export interface MatchStat {
  label: string
  home: number
  away: number
  percent?: boolean
}

export interface MatchReport {
  events: MatchEvent[]
  stats: MatchStat[]
  fetchedAt: string
  /** Shape of the saved copy: 2 = events in parts, for any language. An older copy is fetched again. */
  v?: number
}

const SHAPE = 2

interface RawEvent {
  time: { elapsed: number; extra: number | null }
  team: { id: number; name: string }
  player: { id: number | null; name: string | null }
  assist: { id: number | null; name: string | null }
  type: string
  detail: string
  comments?: string | null
}

interface RawStatBlock {
  team: { id: number; name: string }
  statistics: { type: string; value: number | string | null }[]
}

const LIVE_REPORT_TTL_MS = 30 * 1000
const FINAL_REPORT_TTL_MS = 24 * 60 * 60 * 1000

function kindOf(e: RawEvent): EventKind {
  const type = e.type.toLowerCase()
  const detail = e.detail.toLowerCase()
  if (type === 'goal') {
    if (detail.includes('missed')) return 'missed-penalty'
    if (detail.includes('own')) return 'own-goal'
    if (detail.includes('penalty')) return 'penalty'
    return 'goal'
  }
  if (type === 'card') return detail.includes('red') ? 'red' : 'yellow'
  if (type === 'subst') return 'sub'
  if (type === 'var') return 'var'
  return 'other'
}

export function mapEvents(raw: RawEvent[], homeProviderId: string): MatchEvent[] {
  return raw
    .filter((e) => e.player?.name || e.type.toLowerCase() === 'var')
    .map<MatchEvent>((e) => {
      const kind = kindOf(e)
      const note = kind === 'yellow' || kind === 'red' ? e.comments : kind === 'var' ? e.detail : ''
      return {
        minute: e.time.elapsed,
        extra: e.time.extra ?? undefined,
        side: String(e.team.id) === homeProviderId ? 'home' : 'away',
        kind,
        player: e.player?.name?.trim() || 'VAR',
        other: e.assist?.name?.trim() || undefined,
        note: note?.trim() || undefined,
      }
    })
    .sort((a, b) => a.minute - b.minute || (a.extra ?? 0) - (b.extra ?? 0))
}

/** The small print under a name: "assist Rice", "for Timber", "Foul". */
export function eventDetail(e: MatchEvent): string | undefined {
  if (e.kind === 'sub') return e.other ? t('for {player}', { player: e.other }) : undefined
  if (e.kind === 'goal' || e.kind === 'penalty') return e.other ? t('assist {player}', { player: e.other }) : e.kind === 'penalty' ? t('penalty') : undefined
  if (e.kind === 'missed-penalty') return t('penalty missed')
  if (e.kind === 'own-goal') return t('own goal')
  const why = termOf(e.note)
  return why && capital(why)
}

/** The source's labels, in the order we show them, with the words a fan would use. */
const STATS: [source: string, label: string][] = [
  ['Ball Possession', 'Possession'],
  ['expected_goals', 'Expected goals (xG)'],
  ['Total Shots', 'Shots'],
  ['Shots on Goal', 'Shots on target'],
  ['Shots off Goal', 'Shots off target'],
  ['Blocked Shots', 'Blocked shots'],
  ['Shots insidebox', 'Shots from inside the box'],
  ['Shots outsidebox', 'Shots from outside the box'],
  ['Corner Kicks', 'Corners'],
  ['Fouls', 'Fouls'],
  ['Offsides', 'Offsides'],
  ['Yellow Cards', 'Yellow cards'],
  ['Red Cards', 'Red cards'],
  ['Goalkeeper Saves', 'Saves'],
  ['goals_prevented', 'Goals prevented'],
  ['Total passes', 'Passes'],
  ['Passes accurate', 'Passes completed'],
  ['Passes %', 'Pass accuracy'],
  ['Free Kicks', 'Free kicks'],
]
const STAT_LABEL = new Map(STATS)
/** Anything new the source adds still reads like words: "duels_won" → "Duels won". */
const plainLabel = (type: string) => {
  const words = type.replace(/_/g, ' ').trim()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

export function mapStats(raw: RawStatBlock[], homeProviderId: string): MatchStat[] {
  const home = raw.find((b) => String(b.team.id) === homeProviderId) ?? raw[0]
  const away = raw.find((b) => b !== home)
  if (!home || !away) return []
  const val = (v: number | string | null) => (v === null ? 0 : Number(String(v).replace('%', '')) || 0)
  const rows = home.statistics
    .map<MatchStat | null>((s) => {
      const other = away.statistics.find((a) => a.type === s.type)
      if (!other) return null
      return { label: STAT_LABEL.get(s.type) ?? plainLabel(s.type), home: val(s.value), away: val(other.value), percent: s.type === 'Ball Possession' || s.type === 'Passes %' }
    })
    .filter((s): s is MatchStat => s !== null)
    .filter((s) => !(s.home === 0 && s.away === 0 && s.label.includes('xG')))
  const place = (label: string) => {
    const i = STATS.findIndex(([, l]) => l === label)
    return i === -1 ? STATS.length : i
  }
  return rows.sort((a, b) => place(a.label) - place(b.label))
}

/** Goals, cards, subs and the stat sheet for one game. Live games refresh every 30 seconds or so; finished ones are kept. */
export async function fetchMatchReport(fixture: Fixture): Promise<MatchReport | null> {
  const key = `sfp.report.${fixture.id}`
  const cached = readJson<MatchReport | null>(key, null)
  const ttl = fixture.status === 'final' ? FINAL_REPORT_TTL_MS : LIVE_REPORT_TTL_MS
  if (cached?.v === SHAPE && fresh(cached.fetchedAt, ttl)) return cached
  const homeId = getTeam(fixture.homeTeamId)?.providerId ?? ''
  const [events, stats] = await Promise.all([
    getJson<RawEvent[]>(`${AF}/fixtures/events?fixture=${fixture.id}`),
    getJson<RawStatBlock[]>(`${AF}/fixtures/statistics?fixture=${fixture.id}`),
  ])
  const report: MatchReport = { events: mapEvents(events, homeId), stats: mapStats(stats, homeId), fetchedAt: new Date().toISOString(), v: SHAPE }
  writeJson(key, report)
  return report
}
