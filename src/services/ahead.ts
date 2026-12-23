/** A fan's games for the months ahead, with the channels of the next two weeks, for "My soccer bill". */
import { getLeague, leagueIdFromFollow } from '../data/leagues'
import { getTeam } from '../data/teams'
import { currentBook } from '../data/watch'
import type { Fixture } from '../domain/types'
import { fetchAhead } from './apiFootball'
import { attachBroadcasts, loadBroadcasts } from './broadcasts'

/** The server looks up at most this many clubs and competitions for one fan. */
const MOST = 60
const LISTED_AHEAD_MS = 14 * 86_400_000
const FRESH_MS = 15 * 60 * 1000

let kept: { key: string; at: number; fixtures: Fixture[] } | null = null

export async function loadAhead(follows: string[], { fresh = false } = {}): Promise<Fixture[]> {
  const key = `${currentBook().country}|${follows.join()}`
  if (!fresh && kept?.key === key && Date.now() - kept.at < FRESH_MS) return kept.fixtures
  const teams: string[] = []
  const leagues: string[] = []
  for (const id of follows.slice(0, MOST)) {
    const league = leagueIdFromFollow(id)
    const number = league ? getLeague(league).providerId : getTeam(id)?.providerId
    if (number) (league ? leagues : teams).push(number)
  }
  if (!teams.length && !leagues.length) return []
  const all = await fetchAhead(teams, leagues)
  const near = all.filter((f) => Date.parse(f.kickoffUtc) < Date.now() + LISTED_AHEAD_MS)
  const fixtures = attachBroadcasts(all, await loadBroadcasts(near, { keep: false }))
  kept = { key, at: Date.now(), fixtures }
  return fixtures
}
