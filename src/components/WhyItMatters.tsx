import type { Fixture } from '../domain/types'
import { derbyOf, roundLine, tableLine } from '../lib/stakes'
import { loadNothing, useLoad } from '../lib/useLoad'
import { useSpoilers } from '../lib/useSpoilers'
import { loadStakes } from '../services/stakes'
import { useAppState } from '../stores/AppState'

/** Why a game matters, before it starts. Nothing of the table while results are covered, and nothing at all when there is nothing to say. */
export function WhyItMatters({ fixture }: { fixture: Fixture }) {
  const { follows } = useAppState()
  const spoilers = useSpoilers()
  const before = fixture.status === 'scheduled'
  const [load] = useLoad(fixture, before && !spoilers.league(fixture.leagueId) ? loadStakes : loadNothing)
  if (!before) return null
  const rows = load.state === 'ready' ? load.data : null
  const derby = derbyOf(fixture)
  const line = roundLine(fixture.round) ?? (rows ? tableLine(fixture, rows, new Set(follows)) : null)
  if (!derby && !line) return null
  return (
    <p className="stakes">
      {derby ? <strong>{derby}. </strong> : null}
      {line}
    </p>
  )
}
