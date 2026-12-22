import { getLeague } from '../data/leagues'
import { getTeam } from '../data/teams'
import { accessFor } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { parseUtc } from './time'

export const ALERT_LEAD_MINUTES = 15

/** Stable positive number per game, so scheduling it again replaces the alert instead of adding a second one. */
export function notificationId(fixtureId: string): number {
  let h = 0
  for (const ch of fixtureId) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return (h % 2_000_000_000) + 1
}

/** When a game's alert rings. */
export function alertTime(fixture: Fixture): Date {
  return new Date(parseUtc(fixture.kickoffUtc).getTime() - ALERT_LEAD_MINUTES * 60_000)
}

/** What it says. Without the fan's apps (on the server, which must not know them) it names the game's channel. */
export function alertWords(fixture: Fixture, subscribed: DestinationId[]): { title: string; body: string; matchup: string } {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const access = accessFor(fixture, subscribed)
  const where = access.state === 'unknown' ? 'Check where to watch' : `On ${access.where}`
  return {
    title: `${home?.shortName ?? 'Home'} vs ${away?.shortName ?? 'Away'} in ${ALERT_LEAD_MINUTES} min`,
    body: `${getLeague(fixture.leagueId).name}. ${where}.`,
    matchup: `${home?.name ?? 'Home'} vs ${away?.name ?? 'Away'}`,
  }
}
