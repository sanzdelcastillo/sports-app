import { getLeague, isDynamicLeagueId, leagueIdFromFollow, registerLeagues, restoreLeagues } from '../data/leagues'
import { getTeam, registerTeams, restoreRegistry, teamByProviderId } from '../data/teams'
import type { League, LeagueId, Team } from '../domain/types'
import { sourceWords } from '../lib/names'
import { readJson, writeJson } from '../lib/storage'
import { fetchLeagueTeams, fetchNationalTeams, fetchTeamsByIds, searchTeams as providerSearch } from './apiFootball'

const CATALOGUE_TTL_MS = 7 * 24 * 60 * 60 * 1000
const CUSTOM_KEY = 'sfp.customTeams.v1'
const CUSTOM_LEAGUES_KEY = 'sfp.customLeagues.v1'

interface Catalogue {
  teams: Team[]
  fetchedAt: string
}

/** Leagues whose clubs are one tap away. Anything else is reachable through All leagues. */
export const BROWSABLE_LEAGUES: LeagueId[] = ['epl', 'mls', 'ligamx', 'laliga', 'nwsl', 'seriea', 'bundesliga', 'ligue1', 'championship', 'eredivisie', 'primeira', 'wsl', 'canpl']

/** Every club in a league, from the device cache when fresh, otherwise the provider. */
export async function loadLeagueClubs(leagueId: LeagueId): Promise<Team[]> {
  const league = getLeague(leagueId)
  if (!league.providerId) return []
  const key = `sfp.clubs.${leagueId}.v3`
  const cached = readJson<Catalogue | null>(key, null)
  if (cached && Date.now() - new Date(cached.fetchedAt).getTime() < CATALOGUE_TTL_MS) {
    registerTeams(cached.teams)
    return cached.teams
  }
  const teams = await fetchLeagueTeams(league)
  if (teams.length === 0) return cached?.teams ?? []
  // The feed says who is in the league this season: built-in clubs that were hidden (newly promoted
  // sides such as Coventry or Ipswich) become followable the first time the list loads, not the second.
  registerTeams(teams)
  writeJson<Catalogue>(key, { teams, fetchedAt: new Date().toISOString() })
  return teams
}

/** National teams (about a hundred of each), from the device cache when fresh, otherwise the provider. */
export async function loadNationalTeams(women = false): Promise<Team[]> {
  const key = women ? 'sfp.clubs.nationalWomen.v1' : 'sfp.clubs.national.v1'
  const cached = readJson<Catalogue | null>(key, null)
  if (cached && cached.teams.length && Date.now() - new Date(cached.fetchedAt).getTime() < CATALOGUE_TTL_MS) {
    registerTeams(cached.teams)
    return cached.teams
  }
  const teams = await fetchNationalTeams(women)
  if (teams.length === 0) return cached?.teams ?? []
  registerTeams(teams)
  writeJson<Catalogue>(key, { teams, fetchedAt: new Date().toISOString() })
  return teams
}

/** Search clubs anywhere in the world by name (three letters minimum). */
export async function searchClubs(query: string): Promise<Team[]> {
  return providerSearch(sourceWords(query))
}

/**
 * Followed clubs and leagues the app has no built-in record of, kept with the fan's own settings (and in the phone's
 * second copy) so they still have a name and games if the browser clears its storage.
 */
export function rememberFollowed(follows: string[]): void {
  const teams = follows.map((id) => (id.startsWith('t') ? teamByProviderId(id.slice(1)) : undefined)).filter((t): t is Team => Boolean(t) && /^t\d+$/.test(t!.id))
  const leagues = follows
    .map(leagueIdFromFollow)
    .filter((id): id is LeagueId => id !== null && isDynamicLeagueId(id))
    .map(getLeague)
    .filter((l) => l.providerId && l.name !== 'Soccer')
  writeJson(CUSTOM_KEY, teams)
  writeJson(CUSTOM_LEAGUES_KEY, leagues)
}

/** Look up followed clubs we know only by id. Resolves to how many now have a name. */
export async function learnUnknownClubs(follows: string[]): Promise<number> {
  const unknown = follows.filter((id) => /^t\d+$/.test(id) && !getTeam(id)).map((id) => id.slice(1))
  if (!unknown.length) return 0
  const found = await fetchTeamsByIds(unknown)
  if (found.length) rememberFollowed(follows)
  return found.length
}

/** Call once on boot. */
export function bootTeams(): void {
  registerLeagues(readJson<League[]>(CUSTOM_LEAGUES_KEY, []))
  registerTeams(readJson<Team[]>(CUSTOM_KEY, []))
  restoreLeagues()
  restoreRegistry()
}
