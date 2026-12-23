import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { ClubStrip } from '../components/ClubStrip'
import { EmptyState } from '../components/EmptyState'
import { FeaturedGame, GameCardSkeleton, GameRow } from '../components/GameCard'
import { ClockIcon } from '../components/icons'
import { PlayerStrip } from '../components/PlayerStrip'
import { TonightCard } from '../components/TonightCard'
import { WorldCupCard } from '../components/WorldCupCard'
import { WorthIt } from '../components/WorthIt'
import { getTeam } from '../data/teams'
import { CUP_ENDS, CUP_SIDES, CUP_STARTS } from '../data/womensWorldCup'
import { accessFor, coverageFor, currentBook, placeName } from '../data/watch'
import type { DestinationId, Fixture, FixtureChange, LeagueId } from '../domain/types'
import { currentChanges } from '../lib/changes'
import { findClashes } from '../lib/conflicts'
import { leagueShort, matchupOf } from '../lib/names'
import { involvesTeam } from '../lib/status'
import { agoLabel, dayLabel, formatKickoff, RESULTS_DAYS, zoneName } from '../lib/time'
import { useNextGames } from '../lib/useNextGames'
import { count, t, tn } from '../lib/words'
import { fixtureById } from '../services/fixtures'
import { useAppState } from '../stores/AppState'

/** What stands between the fan and the games they can't watch yet, in one sentence. */
function gapsLine(c: ReturnType<typeof coverageFor>): string | null {
  const parts: string[] = []
  if (c.gaps.length) {
    parts.push(c.gaps.slice(0, 4).map((g) => (g.id === 'other-tv' ? t('{n} on {service}', { n: g.games, service: g.shortName }) : tn(g.games, '{n} needs {service}', '{n} need {service}', { service: g.shortName }))).join(', '))
  }
  if (c.pending) parts.push(currentBook().perGame ? t('{n} with the channel not set yet', { n: c.pending }) : t('{n} on one of two services', { n: c.pending }))
  if (c.unknown) parts.push(currentBook().perGame ? t('{n} with no U.S. listing yet', { n: c.unknown }) : t('{n} not listed for {place} yet', { n: c.unknown, place: placeName() }))
  return parts.length ? parts.join('. ') + '.' : null
}

function changeSentence(change: FixtureChange, fixtures: Fixture[]): string | null {
  const fixture = fixtureById(change.fixtureId, fixtures)
  const home = getTeam(change.homeTeamId ?? fixture?.homeTeamId ?? '')
  const away = getTeam(change.awayTeamId ?? fixture?.awayTeamId ?? '')
  if (!home || !away) return null
  const matchup = matchupOf(home, away)
  if (change.kind === 'postponed') return t('{matchup} is postponed', { matchup })
  if (change.from && change.to) {
    const was = formatKickoff(change.from)
    const now = formatKickoff(change.to)
    return was.dateKey === now.dateKey
      ? t('{matchup} moved to {time} (was {before})', { matchup, time: now.time, before: was.time })
      : t('{matchup} moved to {day} at {time} (was {before})', { matchup, day: now.day, time: now.time, before: was.day })
  }
  return t('{matchup} changed', { matchup })
}

/** Live games first by how much they matter to this fan: two of their clubs, one of their clubs, a followed competition. */
function byInterest(clubs: string[]) {
  const weight = (f: Fixture) => (f.mustWatch ? 2 : clubs.some((id) => involvesTeam(f, id)) ? 1 : 0)
  return (a: Fixture, b: Fixture) => weight(b) - weight(a) || a.kickoffUtc.localeCompare(b.kickoffUtc)
}

function groupByDay(fixtures: Fixture[]): [string, Fixture[]][] {
  const map = new Map<string, Fixture[]>()
  for (const fixture of fixtures) {
    const day = dayLabel(fixture.kickoffUtc)
    const group = map.get(day)
    if (group) group.push(fixture)
    else map.set(day, [fixture])
  }
  return [...map.entries()]
}

/** How long a finished game stays under This week; older ones are under Results. */
const RECENT_MS = 2 * 24 * 60 * 60 * 1000

/** Big cards at the top before the rest of the live games turn into rows. */
const BIG_CARDS = 2

export function MyWeek() {
  const {
    follows,
    week,
    loading,
    refresh,
    subscribed,
    hideScores,
    toggleHideScores,
    changes,
    dismissChanges,
    watchLater,
    markWatched,
  } = useAppState()

  // The Women's World Cup gets a line here in its last month of waiting, and a month earlier for a fan who follows it.
  const [cupSoon] = useState(() => {
    const cup = follows.includes('league:wwc') || follows.some((id) => [...CUP_SIDES.values()].some((side) => side.id && getTeam(id)?.providerId === String(side.id)))
    const now = Date.now()
    return now > Date.parse(CUP_STARTS) - (cup ? 60 : 30) * 86_400_000 && now < Date.parse(CUP_ENDS)
  })
  const [view, setView] = useState<'week' | 'results'>('week')
  const [leagueFilter, setLeagueFilter] = useState<LeagueId | 'all'>('all')

  // Competitions with something to show under the tab that is open, in order of first game.
  const leaguesThisWeek = useMemo(() => {
    const since = Date.now() - RECENT_MS
    const here = week.fixtures.filter((f) => f.status === 'final' ? view === 'results' || new Date(f.kickoffUtc).getTime() >= since : view !== 'results')
    return [...new Set(here.map((f) => f.leagueId))]
  }, [week.fixtures, view])
  const activeFilter = leagueFilter !== 'all' && leaguesThisWeek.includes(leagueFilter) ? leagueFilter : 'all'
  const focused = useMemo(
    () => (activeFilter === 'all' ? week.fixtures : week.fixtures.filter((f) => f.leagueId === activeFilter)),
    [week.fixtures, activeFilter],
  )
  const clubs = useMemo(() => follows.filter((id) => !id.startsWith('league:')), [follows])

  // The top of the screen: whatever is being played now, else the next game, whichever filter is on below.
  const { liveNow, nextUp } = useMemo(() => {
    const live = week.fixtures.filter((f) => f.status === 'live').sort(byInterest(clubs))
    const upcoming = week.fixtures.filter((f) => f.status === 'scheduled')
    return { liveNow: live, nextUp: live.length === 0 ? upcoming[0] : undefined }
  }, [week.fixtures, clubs])

  const { upcomingGroups, recentGroups, resultGroups } = useMemo(() => {
    // Under "All" the cards at the top are not repeated in the list. With a filter on, the list is complete.
    const onTop = new Set(activeFilter === 'all' ? [...liveNow, ...(nextUp ? [nextUp] : [])].map((f) => f.id) : [])
    const finals = focused.filter((f) => f.status === 'final')
    const since = Date.now() - RECENT_MS
    return {
      upcomingGroups: groupByDay(focused.filter((f) => f.status !== 'final' && !onTop.has(f.id))),
      recentGroups: groupByDay(finals.filter((f) => new Date(f.kickoffUtc).getTime() >= since)),
      resultGroups: groupByDay([...finals].sort((a, b) => b.kickoffUtc.localeCompare(a.kickoffUtc))),
    }
  }, [focused, activeFilter, liveNow, nextUp])

  const settled = !loading || week.fixtures.length > 0
  const later = useNextGames(follows, week.fixtures, settled)
  /** Nothing at all this week: the first game there is, from everything followed. */
  const comingUp = useMemo(
    () => Object.values(later).filter((f): f is Fixture => f !== null).sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc))[0],
    [later],
  )

  const coverage = useMemo(
    () => coverageFor(week.fixtures.filter((f) => f.status === 'scheduled' || f.status === 'live'), subscribed),
    [week.fixtures, subscribed],
  )

  const changeLines = useMemo(
    () => currentChanges(changes).map((c) => changeSentence(c, week.fixtures)).filter((line): line is string => Boolean(line)),
    [changes, week.fixtures],
  )

  // Games caught in an overlap: the same plan the overlaps page shows.
  const overlaps = useMemo(
    () =>
      findClashes(
        week.fixtures,
        (f) => {
          const { state } = accessFor(f, subscribed)
          return state === 'owned' || state === 'free'
        },
        (f) => clubs.some((id) => involvesTeam(f, id)),
      ).reduce((n, c) => n + 1 + c.later.length, 0),
    [week.fixtures, subscribed, clubs],
  )

  const laterFixtures = useMemo(
    () =>
      watchLater
        .map((id) => fixtureById(id, week.fixtures))
        .filter((f): f is Fixture => f?.status === 'live' || f?.status === 'final')
        .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc)),
    [watchLater, week.fixtures],
  )

  const howFresh =
    week.source === 'none'
      ? null
      : week.source === 'live'
        ? t('Updated {ago}', { ago: agoLabel(week.fetchedAt) })
        : week.source === 'mixed'
          ? t('Updated {ago}, except a few games', { ago: agoLabel(week.fetchedAt) })
          : t('Saved {ago}', { ago: agoLabel(week.fetchedAt) })
  const empty = week.fixtures.length === 0

  return (
    <div>
      <AppHeader />
      <div className="week-head">
        <div>
          <h1 className="week-title">{t('Your week in soccer')}</h1>
          <p className="week-sub mono-label">{t('Kickoffs in {zone}', { zone: zoneName() })}</p>
        </div>
        <button type="button" className={`pill-btn${hideScores ? ' on' : ''}`} onClick={toggleHideScores}>
          {hideScores ? t('Show scores') : t('Hide scores')}
        </button>
      </div>

      <div className="week-body">
        <div className="week-top">
          {liveNow.length > 0 ? (
            <section aria-label={t('Live now')}>
              <div className="date-head live-head">
                <span className="pulse-dot" aria-hidden="true" />
                {t('Live now')}
                {liveNow.length > 1 ? ` · ${liveNow.length}` : ''}
              </div>
              {liveNow.slice(0, BIG_CARDS).map((fixture) => (
                <FeaturedGame key={fixture.id} fixture={fixture} subscribed={subscribed} />
              ))}
              {liveNow.slice(BIG_CARDS).map((fixture) => (
                <GameRow key={fixture.id} fixture={fixture} subscribed={subscribed} />
              ))}
            </section>
          ) : nextUp ? (
            <section aria-label={t('Next up')}>
              <FeaturedGame fixture={nextUp} subscribed={subscribed} />
            </section>
          ) : follows.length > 0 && settled && !week.error ? (
            <section className="card quiet-week" aria-label={t('No games this week')}>
              <h2>{empty ? t('No games this week') : t('Nothing else this week')}</h2>
              <p>
                {comingUp
                  ? t('Next: {game}, {day}, {competition}.', {
                      game: matchupOf(getTeam(comingUp.homeTeamId), getTeam(comingUp.awayTeamId)),
                      day: formatKickoff(comingUp.kickoffUtc).day,
                      competition: leagueShort(comingUp.leagueId),
                    })
                  : t('Nothing you follow plays in the next seven days.')}
              </p>
            </section>
          ) : null}

          {changeLines.length > 0 ? (
            <section className="card changes-strip" aria-label={t('Since your last visit')}>
              <div className="changes-head">
                <strong>{t('Since your last visit')}</strong>
                <button type="button" className="text-btn tap" onClick={dismissChanges}>
                  {t('Got it')}
                </button>
              </div>
              <ul className="changes-list">
                {changeLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <TonightCard ready={settled} />
          {cupSoon ? <WorldCupCard from={{ to: '/', name: t('My Week') }} /> : null}
          <Link className="card tonight-card" to="/two-hours" aria-label={`${t('I have two hours')}. ${t('The best game for the time you have')}`}>
            <ClockIcon width={22} height={22} aria-hidden="true" />
            <span className="tonight-words">
              <strong>{t('I have two hours')}</strong>
              <span className="option-sub">{t('The best game for the time you have')}</span>
            </span>
            <span className="tonight-go" aria-hidden="true">
              ›
            </span>
          </Link>
        </div>

        <aside className="week-side">
          {follows.length > 0 ? (
            <section aria-label={t('What you follow')}>
              <div className="date-head">{t('You follow')}</div>
              <ClubStrip follows={follows} fixtures={week.fixtures} subscribed={subscribed} later={later} />
            </section>
          ) : null}
          <PlayerStrip />
        </aside>

        <div className="week-main">
          {coverage.total > 0 ? (
            <section className="hero" aria-label={t('Your week in numbers')}>
              <dl className="hero-stats">
                <div>
                  <dt>{t('Games')}</dt>
                  <dd>{coverage.total}</dd>
                </div>
                <div>
                  <dt>{t('In your apps')}</dt>
                  <dd>{coverage.owned + coverage.free}</dd>
                </div>
                <div>
                  <dt>{t('Overlapping')}</dt>
                  <dd>{overlaps > 0 ? <Link to="/conflicts">{overlaps}</Link> : 0}</dd>
                </div>
              </dl>
              {gapsLine(coverage) ? <p className="hero-gaps">{gapsLine(coverage)}</p> : null}
              <div className="hero-actions">
                <Link className="hero-link" to="/share">
                  {t('Share my week|button')}
                </Link>
                <Link className="hero-link" to="/calendar">
                  {t('Calendar')}
                </Link>
                <Link className="hero-link" to="/watch">
                  {t('My apps')}
                </Link>
              </div>
            </section>
          ) : null}

          {laterFixtures.length > 0 ? (
            <section aria-label={t('Catch up later')}>
              <div className="date-head">{t('Catch up later')}</div>
              {laterFixtures.map((fixture) => (
                <div key={`later-${fixture.id}`} className="later-item">
                  <GameRow fixture={fixture} subscribed={subscribed} />
                  <WorthIt fixture={fixture} />
                  <button type="button" className="cta later-done" onClick={() => markWatched(fixture.id)}>
                    {t('Watched it. Show the score')}
                  </button>
                </div>
              ))}
            </section>
          ) : null}

          {week.error ? <p className="source-note week-error">{week.error}</p> : null}

          {follows.length === 0 ? (
            <EmptyState title={t('Who do you follow?')} body={t('Pick your clubs, countries or whole competitions, and their games fill this page.')} actionTo="/clubs" actionLabel={t('Choose teams')} />
          ) : loading && empty ? (
            <div className="stack" aria-busy="true" aria-label={t('Loading the games…')}>
              <GameCardSkeleton />
              <GameCardSkeleton />
              <GameCardSkeleton />
            </div>
          ) : (
            <>
              <div className="view-toggle two" role="tablist" aria-label={t('This week or results')}>
                <button type="button" role="tab" aria-selected={view === 'week'} className={`view-tab${view === 'week' ? ' on' : ''}`} onClick={() => setView('week')}>
                  {t('This week')}
                </button>
                <button type="button" role="tab" aria-selected={view === 'results'} className={`view-tab${view === 'results' ? ' on' : ''}`} onClick={() => setView('results')}>
                  {t('Results')}
                </button>
              </div>

              {leaguesThisWeek.length > 1 ? (
                <div className="league-chips week-filter" role="tablist" aria-label={t('Filter by competition')}>
                  <button type="button" role="tab" aria-selected={activeFilter === 'all'} className={`league-chip${activeFilter === 'all' ? ' on' : ''}`} onClick={() => setLeagueFilter('all')}>
                    {t('All')}
                  </button>
                  {leaguesThisWeek.map((id) => (
                    <button key={id} type="button" role="tab" aria-selected={activeFilter === id} className={`league-chip${activeFilter === id ? ' on' : ''}`} onClick={() => setLeagueFilter(id)}>
                      {leagueShort(id)}
                    </button>
                  ))}
                </div>
              ) : null}

              {view === 'results' ? (
                <section aria-label={t('Results')}>
                  {resultGroups.length === 0 ? (
                    <p className="disclaimer">
                      {activeFilter === 'all'
                        ? t('No results in the last {n} days.', { n: RESULTS_DAYS })
                        : t('No {competition} results in the last {n} days.', { competition: leagueShort(activeFilter), n: RESULTS_DAYS })}
                    </p>
                  ) : null}
                  <DayList prefix="res" groups={resultGroups} subscribed={subscribed} />
                  {resultGroups.length > 0 ? <p className="source-note">{t('Results from the last {n} days.', { n: RESULTS_DAYS })}</p> : null}
                </section>
              ) : null}

              {view === 'week' ? (
                <>
                  {upcomingGroups.length === 0 && (activeFilter !== 'all' || (!nextUp && liveNow.length === 0 && recentGroups.length > 0)) ? (
                    <p className="disclaimer">
                      {activeFilter === 'all' ? t('No games in the next seven days.') : t('No {competition} games in the next seven days.', { competition: leagueShort(activeFilter) })}
                    </p>
                  ) : null}
                  <DayList prefix="up" groups={upcomingGroups} subscribed={subscribed} />
                  {recentGroups.length > 0 ? (
                    <>
                      <div className="date-head strong earlier">{t('Earlier this week')}</div>
                      <DayList prefix="re" groups={recentGroups} subscribed={subscribed} />
                    </>
                  ) : null}
                </>
              ) : null}
            </>
          )}
        </div>
      </div>

      {follows.length > 0 ? (
        <p className="week-foot mono-label">
          {[clubs.length ? count(clubs.length, 'team') : null, follows.length > clubs.length ? count(follows.length - clubs.length, 'competition') : null, howFresh].filter(Boolean).join(' · ')} <span aria-hidden="true">·</span>{' '}
          <button className="text-btn tap" type="button" disabled={loading} onClick={() => void refresh(true)}>
            {loading ? t('Refreshing…') : t('Refresh')}
          </button>
        </p>
      ) : null}
      <p className="lock-note">{t('Pitchside shows no video itself. Buttons open the app or channel.')}</p>
    </div>
  )
}

function DayList({ prefix, groups, subscribed }: { prefix: string; groups: [string, Fixture[]][]; subscribed: DestinationId[] }) {
  return groups.map(([day, fixtures]) => (
    <section key={`${prefix}-${day}`} className="day-group">
      <div className="date-head">{day}</div>
      {fixtures.map((fixture) => (
        <GameRow key={fixture.id} fixture={fixture} subscribed={subscribed} />
      ))}
    </section>
  ))
}
