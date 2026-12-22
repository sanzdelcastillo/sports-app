/** Before a game: how these two did against each other, and who cannot play. */
import { getTeam } from '../data/teams'
import type { Fixture } from '../domain/types'
import { injuryName } from '../lib/names'
import { readJson, writeJson } from '../lib/storage'
import { AF, getJson, mapFixture, type AfFixture } from './apiFootball'

const fresh = (at: string, ttl: number) => Date.now() - new Date(at).getTime() < ttl

/* ---------- past meetings ---------- */

export interface Meeting {
  game: Fixture
  /** Who went through on penalties, when it came to that. */
  onPens?: 'home' | 'away'
}

/** The newest ten finished games between these clubs, newest first, without the game itself. */
export function mapMeetings(rows: AfFixture[], before: Pick<Fixture, 'id' | 'kickoffUtc'>): Meeting[] {
  return rows
    .flatMap<Meeting>((row) => {
      const game = mapFixture(row)
      if (!game || game.id === before.id || game.status !== 'final' || game.homeScore === null || game.awayScore === null || game.kickoffUtc >= before.kickoffUtc) return []
      const onPens = game.statusDetail === 'Pens' ? (row.teams.home.winner ? 'home' : row.teams.away.winner ? 'away' : undefined) : undefined
      return [{ game, ...(onPens ? { onPens } : {}) } as Meeting]
    })
    .sort((a, b) => b.game.kickoffUtc.localeCompare(a.game.kickoffUtc))
}

/** How often each side won, by goals: a shootout counts as a draw, the way the record books do it. */
export function tally(meetings: Meeting[], homeTeamId: string): { home: number; draws: number; away: number } {
  const out = { home: 0, draws: 0, away: 0 }
  for (const { game } of meetings) {
    const diff = (game.homeScore ?? 0) - (game.awayScore ?? 0)
    if (diff === 0) out.draws += 1
    else if (diff > 0 === (game.homeTeamId === homeTeamId)) out.home += 1
    else out.away += 1
  }
  return out
}

const MEETINGS_TTL_MS = 12 * 60 * 60 * 1000

export async function fetchMeetings(fixture: Fixture): Promise<Meeting[] | null> {
  const ids = [fixture.homeTeamId, fixture.awayTeamId].map((id) => getTeam(id)?.providerId)
  if (!ids[0] || !ids[1]) return null
  // The lower number first: the same question whoever is at home.
  const pair = ids.map(Number).sort((a, b) => a - b).join('-')
  const key = `sfp.meetings.${pair}`
  const cached = readJson<{ rows: AfFixture[]; at: string } | null>(key, null)
  if (cached && fresh(cached.at, MEETINGS_TTL_MS)) return mapMeetings(cached.rows, fixture)
  const rows = await getJson<AfFixture[]>(`${AF}/fixtures/headtohead?h2h=${pair}&last=10`)
  writeJson(key, { rows, at: new Date().toISOString() })
  return mapMeetings(rows, fixture)
}

/* ---------- who is out ---------- */

export interface Absentee {
  id: string
  name: string
  photo?: string
  /** "thigh injury", or nothing when the source gives no reason. */
  reason: string
  doubtful: boolean
}

export interface SideOut {
  /** Named in the list for this very game. */
  listed: Absentee[]
  /** Missed their club's last game and not named for this one, for the days before the list fills up. */
  missedLast: Absentee[]
}

export interface Absences {
  home: SideOut
  away: SideOut
}

export interface RawAbsence {
  player: { id: number; name: string; photo?: string | null; type: string | null; reason: string | null }
  team: { id: number }
}

/** One club's part of a list. The source sometimes names a player twice. */
export function absentees(rows: RawAbsence[], providerId: string): Absentee[] {
  const out = new Map<string, Absentee>()
  for (const { player, team } of rows) {
    if (String(team.id) !== providerId || out.has(String(player.id))) continue
    // "Injury" alone says no more than the heading does.
    const reason = /^(injury|unknown|)$/i.test((player.reason ?? '').trim()) ? '' : injuryName(player.reason)
    out.set(String(player.id), { id: String(player.id), name: player.name.replace(/\s+/g, ' '), photo: player.photo ?? undefined, reason, doubtful: /question/i.test(player.type ?? '') })
  }
  return [...out.values()].sort((a, b) => Number(a.doubtful) - Number(b.doubtful))
}

const OUT_TTL_MS = 60 * 60 * 1000

async function listOf(fixtureId: string, done: boolean): Promise<RawAbsence[]> {
  const key = `sfp.out.${fixtureId}`
  const cached = readJson<{ rows: RawAbsence[]; at: string } | null>(key, null)
  if (cached && (done || fresh(cached.at, OUT_TTL_MS))) return cached.rows
  const rows = (await getJson<RawAbsence[]>(`${AF}/injuries?fixture=${fixtureId}`)).map(({ player, team }) => ({
    player: { id: player.id, name: player.name, photo: player.photo, type: player.type, reason: player.reason },
    team: { id: team.id },
  }))
  writeJson(key, { rows, at: new Date().toISOString() })
  return rows
}

/** Who missed a club's last game. Nothing, rather than an error, when the source has no list. */
async function missedLast(providerId: string): Promise<Absentee[]> {
  try {
    const [last] = await getJson<AfFixture[]>(`${AF}/fixtures?team=${providerId}&last=1`)
    return last ? absentees(await listOf(String(last.fixture.id), true), providerId).filter((p) => !p.doubtful) : []
  } catch {
    return []
  }
}

export async function fetchAbsences(fixture: Fixture): Promise<Absences | null> {
  const ids = [fixture.homeTeamId, fixture.awayTeamId].map((id) => getTeam(id)?.providerId ?? '')
  const rows = await listOf(fixture.id, fixture.status === 'final')
  const ahead = fixture.status === 'scheduled'
  const [home, away] = await Promise.all(
    ids.map(async (id): Promise<SideOut> => {
      const listed = absentees(rows, id)
      const before = ahead && id ? await missedLast(id) : []
      return { listed, missedLast: before.filter((p) => !listed.some((q) => q.id === p.id)) }
    }),
  )
  return { home, away }
}
