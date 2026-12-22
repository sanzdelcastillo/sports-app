import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import { EmptyState } from '../components/EmptyState'
import { TeamCrest } from '../components/TeamCrest'
import { getTeam } from '../data/teams'
import { accessFor } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { findClashes } from '../lib/conflicts'
import { leagueShort, matchupOf } from '../lib/names'
import { dayLabel, formatKickoff } from '../lib/time'
import { t } from '../lib/words'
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
      <BackLink from={{ to: '/', name: t('My Week') }} />
      <h1 className="page-title">{t('Games that overlap')}</h1>
      <p className="disclaimer">{t('Games you follow that are on at the same time. We suggest one to watch live and the rest to catch up on.')}</p>
      {clashes.length === 0 ? (
        <EmptyState title={t('Nothing overlaps this week')} body={t('When two of your games are on at the same time, they show up here.')} />
      ) : (
        <div className="stack">
          {clashes.map(({ live, later, reason }) => (
            <article key={live.id} className="card clash">
              <p className="clash-when">
                {dayLabel(live.kickoffUtc)} · {t('{n} games at once', { n: later.length + 1 })}
              </p>
              <h2 className="clash-role">
                {t('Watch live')} <span className="badge ghost">{reason}</span>
              </h2>
              <ClashLine fixture={live} subscribed={subscribed} />
              <h2 className="clash-role">{t('Catch up later')}</h2>
              {later.slice(0, SHOWN).map((fixture) => (
                <ClashLine key={fixture.id} fixture={fixture} subscribed={subscribed} />
              ))}
              {later.length > SHOWN ? <p className="source-note">{t('And {n} more, all on My Week.', { n: later.length - SHOWN })}</p> : null}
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
        <h3>{matchupOf(home, away)}</h3>
        <p>
          {formatKickoff(fixture.kickoffUtc).time} · {leagueShort(fixture.leagueId)} · {access.label}
        </p>
      </div>
    </Link>
  )
}
