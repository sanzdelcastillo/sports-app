import { useEffect, useState } from 'react'
import { getLeague, leagueIdFromFollow } from '../data/leagues'
import { getTeam } from '../data/teams'
import type { Fixture } from '../domain/types'
import { fetchNextLeagueFixture, fetchNextTeamFixture } from '../services/apiFootball'
import { involvesTeam } from './status'

/**
 * For everything followed that has no game coming up this week: the next one it does have, or null when the source has
 * none scheduled. Looked up once and kept on the phone for half a day.
 */
export function useNextGames(follows: string[], fixtures: Fixture[], ready: boolean): Record<string, Fixture | null> {
  const [next, setNext] = useState<Record<string, Fixture | null>>({})
  const idle = follows.filter((id) => !fixtures.some((f) => f.status !== 'final' && f.status !== 'postponed' && involvesTeam(f, id)))
  const key = idle.join(',')

  useEffect(() => {
    if (!ready || !key) return
    let cancelled = false
    for (const id of key.split(',')) {
      const league = leagueIdFromFollow(id)
      const team = league ? undefined : getTeam(id)
      const job = league ? fetchNextLeagueFixture(getLeague(league)) : team ? fetchNextTeamFixture(team) : Promise.resolve(null)
      job
        .then((fixture) => {
          if (!cancelled) setNext((prev) => (id in prev && prev[id]?.id === fixture?.id ? prev : { ...prev, [id]: fixture }))
        })
        .catch(() => undefined)
    }
    return () => {
      cancelled = true
    }
  }, [key, ready])

  return next
}
