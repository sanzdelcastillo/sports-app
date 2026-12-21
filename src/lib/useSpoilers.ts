import { useMemo } from 'react'
import { getTeam } from '../data/teams'
import type { Fixture, LeagueId } from '../domain/types'
import { useAppState } from '../stores/AppState'

/**
 * What has to stay covered right now. With scores hidden, that is anything a result could be read from: tables and
 * headlines as well as scores. Otherwise it is only what touches a game the fan saved to watch later.
 */
export function useSpoilers() {
  const { hideScores, isRevealed, watchLater, week } = useAppState()
  return useMemo(() => {
    const saved = week.fixtures.filter((f) => watchLater.includes(f.id) && f.status !== 'scheduled' && f.status !== 'postponed')
    return {
      hideScores,
      /** Games saved for later that have kicked off. */
      saved,
      /** Is this game's score, story and table to stay covered? */
      game: (fixture: Fixture) => (hideScores && !isRevealed(fixture.id)) || watchLater.includes(fixture.id),
      /** Would this competition's table give something away? */
      league: (id: LeagueId) => hideScores || saved.some((f) => f.leagueId === id),
      /** Clubs whose news could give a saved game away. */
      clubs: [...new Set(saved.flatMap((f) => [f.homeTeamId, f.awayTeamId]))].map(getTeam).filter((t) => t !== undefined),
    }
  }, [hideScores, isRevealed, watchLater, week.fixtures])
}
