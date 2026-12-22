/** Who scores and who sets up the goals in a competition: the source's own top twenty. */
import { getLeague } from '../data/leagues'
import type { LeagueId } from '../domain/types'
import { readJson, writeJson } from '../lib/storage'
import { AF, getJson, PLAYER_PHOTO, seasonOf } from './apiFootball'

export type LeadersOf = 'goals' | 'assists'

export interface Leader {
  /** Players level on the number share a place. */
  place: number
  playerId: string
  name: string
  photo: string
  teamProviderId: string
  team: string
  total: number
  games: number
  /** Of the goals, from the penalty spot. */
  penalties: number
}

export interface Leaders {
  season: string
  rows: Leader[]
}

export interface RawLeader {
  player: { id: number; name: string; photo?: string | null }
  statistics: {
    team: { id: number; name: string }
    games: { appearences: number | null }
    goals: { total: number | null; assists: number | null }
    penalty?: { scored: number | null }
  }[]
}

export function mapLeaders(raw: RawLeader[], of: LeadersOf): Leader[] {
  const rows = raw.flatMap<Leader>(({ player, statistics }) => {
    if (!player?.id || !statistics.length) return []
    // Someone who changed clubs inside the league has a line for each. The last one is where he plays now.
    const sum = (read: (s: RawLeader['statistics'][number]) => number | null | undefined) => statistics.reduce((n, s) => n + (read(s) ?? 0), 0)
    const { team } = statistics[statistics.length - 1]
    return [
      {
        place: 0,
        playerId: String(player.id),
        name: player.name.replace(/\s+/g, ' '),
        photo: player.photo ?? PLAYER_PHOTO(player.id),
        teamProviderId: String(team.id),
        team: team.name,
        total: sum((s) => (of === 'goals' ? s.goals.total : s.goals.assists)),
        games: sum((s) => s.games.appearences),
        penalties: sum((s) => s.penalty?.scored),
      },
    ]
  })
  const ranked = rows.filter((r) => r.total > 0).sort((a, b) => b.total - a.total)
  return ranked.map((r) => ({ ...r, place: 1 + ranked.filter((other) => other.total > r.total).length }))
}

const TTL_MS = 60 * 60 * 1000

async function leadersIn(providerId: string, season: number, of: LeadersOf): Promise<Leaders> {
  const key = `sfp.leaders.${of}.${providerId}.${season}`
  const cached = readJson<(Leaders & { at: string }) | null>(key, null)
  if (cached && Date.now() - new Date(cached.at).getTime() < TTL_MS) return cached
  const raw = await getJson<RawLeader[]>(`${AF}/players/${of === 'goals' ? 'topscorers' : 'topassists'}?league=${providerId}&season=${season}`)
  const found: Leaders = { season: String(season), rows: mapLeaders(raw, of) }
  writeJson(key, { ...found, at: new Date().toISOString() })
  return found
}

/** This season's, or last season's while nobody has scored yet. Empty rows mean the source keeps no list for it. */
export async function fetchLeaders(leagueId: LeagueId, of: LeadersOf): Promise<Leaders | null> {
  const league = getLeague(leagueId)
  if (!league.providerId) return null
  const season = await seasonOf(league)
  const now = await leadersIn(league.providerId, season, of)
  if (now.rows.length) return now
  const last = await leadersIn(league.providerId, season - 1, of).catch(() => null)
  return last?.rows.length ? last : now
}
