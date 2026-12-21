import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { EmptyState } from '../components/EmptyState'
import { TeamCrest } from '../components/TeamCrest'
import { getLeague } from '../data/leagues'
import { getTeam } from '../data/teams'
import { accessFor } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { findClashes } from '../lib/conflicts'
import { dayLabel, formatKickoff } from '../lib/time'
import { useAppState } from '../stores/AppState'

/** Beyond this many a card says how many more there are. */
const SHOWN = 6

export function Conflicts() {
  const { week, subscribed } = useAppState()
  const clashes = useMemo(
    () =>
      findClashes(week.fixtures, (f) => {
        const { state } = accessFor(f, subscribed)
        return state === 'owned' || state === 'free'
      }),
    [week.fixtures, subscribed],
  )

  return (
    <div>
      <AppHeader />
      <Link className="back" to="/">
        ← My Week
      </Link>
      <h1 className="page-title">Games that overlap</h1>
      <p className="disclaimer">Games you follow that are on at the same time. We suggest one to watch live and the rest to catch up on.</p>
      {clashes.length === 0 ? (
        <EmptyState title="Nothing overlaps this week" body="When two of your games are on at the same time, they show up here." />
      ) : (
        <div className="stack">
          {clashes.map(({ live, later, reason }) => (
            <article key={live.id} className="card clash">
              <p className="clash-when">
                {dayLabel(live.kickoffUtc)} · {later.length + 1} games at once
              </p>
              <h2 className="clash-role">
                Watch live <span className="badge ghost">{reason}</span>
              </h2>
              <ClashLine fixture={live} subscribed={subscribed} />
              <h2 className="clash-role">Catch up later</h2>
              {later.slice(0, SHOWN).map((fixture) => (
                <ClashLine key={fixture.id} fixture={fixture} subscribed={subscribed} />
              ))}
              {later.length > SHOWN ? <p className="source-note">And {later.length - SHOWN} more, all on My Week.</p> : null}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function ClashLine({ fixture, subscribed }: { fixture: Fixture; subscribed: DestinationId[] }) {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const access = accessFor(fixture, subscribed)
  return (
    <Link to={`/game/${fixture.id}`} className="conflict-row">
      <TeamCrest team={home} size="sm" />
      <TeamCrest team={away} size="sm" />
      <div className="meta">
        <h3>
          {home?.name} vs {away?.name}
        </h3>
        <p>
          {formatKickoff(fixture.kickoffUtc).time} · {getLeague(fixture.leagueId).shortName} · {access.label}
        </p>
      </div>
    </Link>
  )
}
