import { getLeague, isHomeLeague, leagueIdFromFollow } from '../data/leagues'
import { getTeam } from '../data/teams'
import type { LeagueId, Team } from '../domain/types'
import { searchLeagues, type DirectoryEntry } from '../services/leagues'
import { searchLocal } from './teamSearch'

/** Tables on offer before anyone types, after the fan's own. Order is display order. */
export const POPULAR_TABLES: LeagueId[] = [
  'epl', 'mls', 'ligamx', 'laliga', 'ucl', 'nwsl', 'seriea', 'bundesliga', 'ligue1', 'championship', 'uel',
  'brasileirao', 'argprimera', 'canpl', 'uwcl', 'wsl', 'eredivisie', 'primeira',
]

const hasTable = (id: LeagueId) => id !== 'other' && Boolean(getLeague(id).providerId)

/** The leagues of the clubs you follow and the competitions you follow, in the order you added them. */
export function yourTables(follows: string[]): LeagueId[] {
  const ids = follows.map((f) => leagueIdFromFollow(f) ?? getTeam(f)?.leagueId).filter((id): id is LeagueId => id !== undefined && hasTable(id))
  return [...new Set(ids)]
}

/** The row of buttons: yours, then the ones you looked up lately, then the popular ones. Never the same one twice. */
export function tableButtons(follows: string[], recent: LeagueId[]): { yours: LeagueId[]; others: LeagueId[] } {
  const yours = yourTables(follows)
  return { yours, others: [...new Set([...recent.filter(hasTable), ...POPULAR_TABLES])].filter((id) => !yours.includes(id)) }
}

/** Competitions that match what was typed and have a table to show, the best known first. */
export function searchTables(directory: DirectoryEntry[], query: string, limit = 12): DirectoryEntry[] {
  return searchLeagues(directory.filter((e) => e.table !== false), query, limit)
}

/** Clubs that match what was typed, as long as we know whose table they are in. */
export function searchClubTables(teams: Team[], query: string, limit = 6): Team[] {
  return searchLocal(teams.filter((t) => isHomeLeague(t.leagueId) && hasTable(t.leagueId)), query, limit)
}
