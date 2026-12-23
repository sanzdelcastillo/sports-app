/** The table before a game, for the line that says why it matters (lib/stakes.ts). */
import { getLeague } from '../data/leagues'
import type { Fixture } from '../domain/types'
import { roundLine } from '../lib/stakes'
import { fetchWeek } from './apiFootball'
import { fetchTable, type StandingRow } from './matchExtras'

/** The source's table can trail a final whistle by a few hours. */
const SETTLES_MS = 6 * 60 * 60 * 1000

/**
 * The rows, or nothing where they would say little or could be wrong: in a knockout round, in a friendly, and while
 * the table is moving because others in the league are playing or have only just finished.
 */
export async function loadStakes(fixture: Fixture): Promise<StandingRow[] | null> {
  const league = getLeague(fixture.leagueId)
  if (fixture.status !== 'scheduled' || !league.providerId || roundLine(fixture.round) || /^friendl/i.test(fixture.leagueName)) return null
  const now = Date.now()
  const [table, lately] = await Promise.all([fetchTable(fixture), fetchWeek([], [league.providerId], new Date(now - SETTLES_MS), new Date(now))])
  const moving = lately.missing.length > 0 || lately.fixtures.some((f) => f.status !== 'postponed' && Date.parse(f.kickoffUtc) < now && Date.parse(f.kickoffUtc) > now - SETTLES_MS)
  return moving ? null : (table?.rows ?? null)
}
