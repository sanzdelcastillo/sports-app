import { getTeam } from '../data/teams'
import type { Fixture } from '../domain/types'
import { leagueName, matchupOf, teamName } from './names'
import { dayLabel, formatKickoff } from './time'
import { said, t } from './words'

/**
 * A game in one breath, for a fan who listens to the page: who plays, the score or the kickoff, the competition, and
 * where to watch. A covered score is said to be covered.
 */
export function spokenGame(fixture: Fixture, { masked, where, now }: { masked: boolean; where?: string; now?: Date }): string {
  const [home, away] = [getTeam(fixture.homeTeamId), getTeam(fixture.awayTeamId)]
  const score = `${teamName(home) || t('Home')} ${fixture.homeScore ?? 0}, ${teamName(away) || t('Away')} ${fixture.awayScore ?? 0}`
  const state =
    fixture.status === 'live'
      ? [t('Live now'), masked ? t('Score hidden') : score]
      : fixture.status === 'final'
        ? [masked ? t('Played') : t('Final'), masked ? t('Score hidden') : score]
        : fixture.status === 'postponed'
          ? [said(fixture.statusDetail ?? 'Postponed')]
          : [dayLabel(fixture.kickoffUtc, now), formatKickoff(fixture.kickoffUtc).clock]
  // "In your apps · Peacock" is written with a dot that would be read out.
  return [matchupOf(home, away), ...state, leagueName(fixture.leagueId), where?.replace(/ · /g, ', ')].filter(Boolean).join(', ')
}
