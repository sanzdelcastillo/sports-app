import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { EmptyState } from '../components/EmptyState'
import { ChangeBadge, SaveLaterButton, Scoreboard, type CameFrom } from '../components/GameCard'
import { CalendarPlusIcon } from '../components/icons'
import { HighlightLink, LineupsPanel, MatchPanel, TablePanel } from '../components/MatchExtras'
import { AccessChip, AvailabilityBadge, RouteChips, WatchCta } from '../components/WatchCta'
import { getLeague } from '../data/leagues'
import { getTeam } from '../data/teams'
import type { Fixture } from '../domain/types'
import { accessFor, currentBook, destinationsForFixture, listingNote, openTarget } from '../data/watch'
import { buildIcs, downloadIcs } from '../lib/ics'
import { formatVenueDate, longDay } from '../lib/time'
import { useGame } from '../lib/useGame'
import { openExternal } from '../native/external'
import { SharePanel } from '../components/SharePanel'
import { useAppState } from '../stores/AppState'

type Tab = 'match' | 'watch' | 'lineups' | 'table' | 'share' | 'calendar'

const TABS: { id: Tab; label: string; when?: (f: Fixture) => boolean }[] = [
  { id: 'match', label: 'Match', when: (f) => f.status !== 'scheduled' },
  { id: 'watch', label: 'Watch' },
  { id: 'lineups', label: 'Lineups' },
  { id: 'table', label: 'Table' },
  { id: 'share', label: 'Share' },
  { id: 'calendar', label: 'Calendar', when: (f) => f.status === 'scheduled' },
]

export function GameDetail() {
  const { id = '' } = useParams()
  const { subscribed, onboarded } = useAppState()
  const from = (useLocation().state as { from?: CameFrom } | null)?.from ?? { to: '/', name: 'My Week' }
  const { fixture, state, retry } = useGame(id)
  const [tab, setTab] = useState<Tab | null>(null)

  const home = fixture ? getTeam(fixture.homeTeamId) : undefined
  const away = fixture ? getTeam(fixture.awayTeamId) : undefined
  const league = fixture ? getLeague(fixture.leagueId) : null
  const dests = fixture ? destinationsForFixture(fixture, subscribed) : []
  const primary = fixture ? accessFor(fixture, subscribed).destination : null
  const sureness = fixture ? listingNote(fixture) : ''

  const visibleTabs = fixture ? TABS.filter((t) => !t.when || t.when(fixture)) : TABS
  const defaultTab: Tab = fixture && fixture.status !== 'scheduled' ? 'match' : 'watch'
  const activeTab: Tab = tab && visibleTabs.some((t) => t.id === tab) ? tab : defaultTab

  if (!fixture || !home || !away || !league || !primary) {
    return (
      <div>
        <AppHeader />
        <Link className="back" to="/">
          ← My Week
        </Link>
        {state === 'loading' ? (
          <p className="disclaimer">Loading this game…</p>
        ) : state === 'error' ? (
          <div className="card empty">
            <h2>This game didn't load</h2>
            <p>Check your connection and try again.</p>
            <button type="button" className="cta" onClick={retry}>
              Try again
            </button>
          </div>
        ) : (
          <EmptyState
            title="Game not found"
            body="That link doesn't point at a game we can find."
            actionTo="/"
            actionLabel="Back to My Week"
          />
        )}
      </div>
    )
  }

  return (
    <div>
      <AppHeader />
      {onboarded ? (
        <Link className="back" to={from.to}>
          ← {from.name}
        </Link>
      ) : (
        <Link className="guest-banner" to="/welcome">
          <span>
            <strong>Pitchside</strong>: your teams' games, in your time zone, with where to watch.
          </span>
          <span className="guest-cta">Get started →</span>
        </Link>
      )}

      <article className="card card-featured">
        <div className="match-head">
          {league.name}
        </div>
        <Scoreboard fixture={fixture} size="lg" names="full" />
        <p className="venue">{[fixture.venue, formatVenueDate(fixture.kickoffUtc)].filter(Boolean).join(' · ')}</p>
        <div className="row-gap">
          <WatchCta fixture={fixture} subscribed={subscribed} wide />
          <SaveLaterButton fixtureId={fixture.id} />
        </div>
        <div className="badges" style={{ marginTop: 12 }}>
          {primary.availability === 'unknown' ? null : <AvailabilityBadge availability={primary.availability} />}
          <AccessChip fixture={fixture} subscribed={subscribed} />
          <ChangeBadge fixtureId={fixture.id} />
          {fixture.mustWatch ? <span className="badge must">★ Must-watch</span> : null}
        </div>
        <HighlightLink fixture={fixture} />
      </article>

      <div className={`tabs ${visibleTabs.length >= 6 ? 'six' : visibleTabs.length === 5 ? 'five' : 'four'}`} role="tablist" aria-label="Game details">
        {visibleTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className="tab"
            role="tab"
            aria-selected={activeTab === t.id}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'match' ? (
        <section>
          <MatchPanel fixture={fixture} />
        </section>
      ) : null}

      {activeTab === 'watch' ? (
        <section>
          <h2 className="display-head">Where to watch</h2>
          <p className="disclaimer">
            {sureness ? `${sureness} ` : ''}Pitchside shows no video itself; the buttons open the app or channel.
          </p>
          <div className="stack">
            {dests.map((dest) => {
              const open = openTarget(dest)
              return (
                <div key={`${dest.id}-${dest.name}`} className={`card watch-panel${dest.owned && !dest.some ? ' mine' : ''}`}>
                  <div className="badges">
                    {dest.availability === 'unknown' ? null : <AvailabilityBadge availability={dest.availability} />}
                    {dest.id === 'unknown' ? null : <RouteChips dest={dest} />}
                  </div>
                  <h3>{dest.name}</h3>
                  <p className="watch-app">{dest.note}</p>
                  <a
                    className="deep-link"
                    href={open.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(event) => {
                      event.preventDefault()
                      void openExternal(open.url)
                    }}
                  >
                    {dest.id === 'unknown' ? 'Search for it ↗' : `Open ${open.shortName} ↗`}
                  </a>
                </div>
              )
            })}
          </div>
          <p className="source-note">
            Channels in {currentBook().place}, last checked {longDay(currentBook().reviewedOn)}. Add what you have on{' '}
            <Link to="/watch" style={{ textDecoration: 'underline' }}>
              My apps
            </Link>{' '}
            and every game says whether you can watch it.
          </p>
        </section>
      ) : null}

      {activeTab === 'lineups' ? (
        <section>
          <h2 className="display-head">Lineups</h2>
          <LineupsPanel fixture={fixture} />
        </section>
      ) : null}

      {activeTab === 'table' ? (
        <section>
          <h2 className="display-head">Table and form</h2>
          <TablePanel fixture={fixture} />
        </section>
      ) : null}

      {activeTab === 'share' ? <SharePanel fixture={fixture} /> : null}

      {activeTab === 'calendar' ? (
        <section className="card">
          <h2 className="display-head">Add to your calendar</h2>
          <p className="disclaimer">
            Adds this one game, in your time zone, with where to watch in the notes. If the time moves, add it again.
          </p>
          <button
            type="button"
            className="cta glass-pill wide"
            onClick={() => downloadIcs(`${away.shortName}-${home.shortName}`, buildIcs([fixture], subscribed, `${home.name} vs ${away.name}`))}
          >
            <CalendarPlusIcon width={18} height={18} aria-hidden="true" />
            Add this game
          </button>
          {onboarded ? (
            <p className="source-note">
              Or get{' '}
              <Link to="/calendar" className="inline-link">
                every game of your teams
              </Link>{' '}
              in a calendar that keeps itself up to date.
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
