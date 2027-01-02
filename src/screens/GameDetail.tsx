import { useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import { EmptyState } from '../components/EmptyState'
import { ChangeBadge, SaveLaterButton, Scoreboard, type CameFrom } from '../components/GameCard'
import { CalendarPlusIcon, ShareIcon } from '../components/icons'
import { LockScreenButton } from '../components/LockScreenButton'
import { HighlightLink, LineupsPanel, MatchPanel, TablePanel } from '../components/MatchExtras'
import { PastMeetings, WhoIsOut } from '../components/Preview'
import { AccessChip, AvailabilityBadge, OutletLink, RouteChips, WatchCta } from '../components/WatchCta'
import { WhyItMatters } from '../components/WhyItMatters'
import { getTeam } from '../data/teams'
import { accessFor, currentBook, destinationsForFixture, listingNote, placeName } from '../data/watch'
import { tabsFor, type GameTab } from '../lib/gameTabs'
import { downloadGames } from '../lib/ics'
import { leagueName, matchupOf } from '../lib/names'
import { formatKickoff, longDay } from '../lib/time'
import { useGame } from '../lib/useGame'
import { t } from '../lib/words'
import { Rich } from '../components/Rich'
import { Sign } from '../components/Sign'
import { SharePanel } from '../components/SharePanel'
import { useAppState } from '../stores/AppState'

export function GameDetail() {
  const { id = '' } = useParams()
  const { subscribed, onboarded } = useAppState()
  const from = (useLocation().state as { from?: CameFrom } | null)?.from ?? { to: '/', name: t('My Week') }
  const { fixture, state, retry } = useGame(id)
  const [tab, setTab] = useState<GameTab | null>(null)
  const [sharing, setSharing] = useState(false)
  const tabRow = useRef<HTMLDivElement>(null)

  const home = fixture ? getTeam(fixture.homeTeamId) : undefined
  const away = fixture ? getTeam(fixture.awayTeamId) : undefined
  const dests = fixture ? destinationsForFixture(fixture, subscribed) : []
  const primary = fixture ? accessFor(fixture, subscribed).destination : null
  const sureness = fixture ? listingNote(fixture) : ''

  const visibleTabs = fixture ? tabsFor(fixture) : []
  const defaultTab: GameTab = fixture && fixture.status !== 'scheduled' ? 'match' : 'watch'
  const chosenTab: GameTab = tab && visibleTabs.some((one) => one.id === tab) ? tab : defaultTab
  // Sharing takes the place of the open tab until the fan taps the icon again, or any tab.
  const activeTab = sharing ? null : chosenTab

  if (!fixture || !home || !away || !primary) {
    return (
      <div>
        <AppHeader />
        <BackLink from={{ to: '/', name: t('My Week') }} />
        {state === 'loading' ? (
          <p className="disclaimer">{t('Loading this game…')}</p>
        ) : state === 'error' ? (
          <div className="card empty">
            <h2>{t("This game didn't load")}</h2>
            <p>{t('Check your connection and try again.')}</p>
            <button type="button" className="cta" onClick={retry}>
              {t('Try again')}
            </button>
          </div>
        ) : (
          <EmptyState
            title={t('Game not found')}
            body={t("That link doesn't point at a game we can find.")}
            actionTo="/"
            actionLabel={t('Back to My Week')}
          />
        )}
      </div>
    )
  }

  return (
    <div>
      <AppHeader />
      {onboarded ? (
        <BackLink from={from} />
      ) : (
        <Link className="guest-banner" to="/welcome">
          <span>
            <strong>Pitchside</strong>: {t("your teams' games, in your time zone, with where to watch.")}
          </span>
          <span className="guest-cta">
            {t('Get started')} <Sign>→</Sign>
          </span>
        </Link>
      )}

      <article className="card card-featured">
        <h1 className="sr-only">{matchupOf(home, away)}</h1>
        <div className="match-head">
          {leagueName(fixture.leagueId)}
        </div>
        <button
          type="button"
          className="share-corner"
          aria-label={t('Share this game')}
          aria-pressed={sharing}
          title={t('Share this game')}
          onClick={() => {
            setSharing(!sharing)
            if (!sharing) tabRow.current?.scrollIntoView({ block: 'start' })
          }}
        >
          <ShareIcon width={22} height={22} aria-hidden="true" />
        </button>
        <Scoreboard fixture={fixture} size="lg" names="full" />
        <p className="venue">
          {fixture.venue ? `${fixture.venue} · ` : null}
          <span className="one-piece">{formatKickoff(fixture.kickoffUtc).day}</span>
        </p>
        <div className="row-gap">
          <WatchCta fixture={fixture} subscribed={subscribed} wide />
          <SaveLaterButton fixture={fixture} />
        </div>
        <LockScreenButton fixture={fixture} />
        <div className="badges" style={{ marginTop: 12 }}>
          {primary.availability === 'unknown' ? null : <AvailabilityBadge availability={primary.availability} />}
          <AccessChip fixture={fixture} subscribed={subscribed} />
          <ChangeBadge fixtureId={fixture.id} />
          {fixture.mustWatch ? <span className="badge must"><Sign>★</Sign> {t('Must-watch')}</span> : null}
        </div>
        <HighlightLink fixture={fixture} />
        <WhyItMatters fixture={fixture} />
      </article>

      <div ref={tabRow} className="tabs five" role="tablist" aria-label={t('Game details')}>
        {visibleTabs.map((one) => (
          <button
            key={one.id}
            type="button"
            className="tab"
            role="tab"
            aria-selected={activeTab === one.id}
            onClick={() => {
              setTab(one.id)
              setSharing(false)
            }}
          >
            {t(one.label)}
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
          <h2 className="display-head">{t('Where to watch')}</h2>
          <p className="disclaimer">
            {sureness ? `${sureness} ` : ''}
            {t('Pitchside shows no video itself. Buttons open the app or channel.')}
          </p>
          <div className="stack">
            {dests.map((dest) => (
              <div key={`${dest.id}-${dest.name}`} className={`card watch-panel${dest.owned && !dest.some ? ' mine' : ''}`}>
                <div className="badges">
                  {dest.availability === 'unknown' ? null : <AvailabilityBadge availability={dest.availability} />}
                  {dest.id === 'unknown' ? null : <RouteChips dest={dest} />}
                </div>
                <h3>{dest.name}</h3>
                <p className="watch-app">{dest.note}</p>
                <OutletLink fixture={fixture} dest={dest} />
              </div>
            ))}
          </div>
          <p className="source-note">
            <Rich
              text={t('Channels in {place}, last checked {day}. Add what you have on <a>My apps</a> and every game says whether you can watch it.', { place: placeName(), day: longDay(currentBook().reviewedOn) })}
              parts={{ a: (words) => <Link to="/watch" className="inline-link">{words}</Link> }}
            />
          </p>
        </section>
      ) : null}

      {activeTab === 'lineups' ? (
        <section>
          <h2 className="display-head">{t('Lineups')}</h2>
          <LineupsPanel fixture={fixture} />
        </section>
      ) : null}

      {activeTab === 'preview' ? (
        <section>
          <h2 className="display-head">{t('Who is out')}</h2>
          <WhoIsOut fixture={fixture} />
          <h2 className="display-head">{t('Table and form')}</h2>
          <TablePanel fixture={fixture} />
        </section>
      ) : null}

      {activeTab === 'history' ? (
        <section>
          <h2 className="display-head">{t('Past meetings')}</h2>
          <PastMeetings fixture={fixture} />
        </section>
      ) : null}

      {activeTab === 'table' ? (
        <section>
          <h2 className="display-head">{t('Table and form')}</h2>
          <TablePanel fixture={fixture} />
        </section>
      ) : null}

      {sharing ? <SharePanel fixture={fixture} /> : null}

      {activeTab === 'calendar' ? (
        <section className="card">
          <h2 className="display-head">{t('Add to your calendar')}</h2>
          <p className="disclaimer">
            {t('Adds this one game, in your time zone, with where to watch in the notes. If the time moves, add it again.')}
          </p>
          <button
            type="button"
            className="cta glass-pill wide"
            onClick={() => void downloadGames(`${away.shortName}-${home.shortName}`, [fixture], subscribed, matchupOf(home, away))}
          >
            <CalendarPlusIcon width={18} height={18} aria-hidden="true" />
            {t('Add this game')}
          </button>
          {onboarded ? (
            <p className="source-note">
              <Rich
                text={t('Or get <a>every game of your teams</a> in a calendar that keeps itself up to date.')}
                parts={{ a: (words) => <Link to="/calendar" className="inline-link">{words}</Link> }}
              />
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}
