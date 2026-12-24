import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import type { CameFrom } from '../components/GameCard'
import { Covered } from '../components/Covered'
import { EmptyState } from '../components/EmptyState'
import { GameRow } from '../components/GameCard'
import { HeadlineRow } from '../components/HeadlineRow'
import { Rich } from '../components/Rich'
import { PlayerFace } from '../components/PlayerFace'
import { getLeague } from '../data/leagues'
import { teamByProviderId } from '../data/teams'
import { shows } from '../lib/edition'
import { countryLabel, positionName, sideName, sourceLeague, teamName } from '../lib/names'
import { wikiDay } from '../lib/time'
import { useSpoilers } from '../lib/useSpoilers'
import { count, decimal, labelled, number, t } from '../lib/words'
import { fetchHeadlines, isForYou, mentionsClub, playerWords, type Headline } from '../services/news'
import {
  ageFrom,
  currentSeasonFor,
  fetchCareer,
  fetchCareerTotals,
  fetchPlayerInjuries,
  fetchPlayerSeason,
  fetchWikiCareer,
  injuryLine,
  isCountrySide,
  MAX_PLAYERS,
  totals,
  type Career,
  type CareerTotals,
  type PlayerInjury,
  type PlayerSeason,
  type WikiCareer,
} from '../services/players'
import { seasonLabel } from '../services/apiFootball'
import { useAppState } from '../stores/AppState'

function CareerBlock({ label, side, keeper, caps = false }: { label: string; side: { apps: number; goals: number }; keeper: boolean; caps?: boolean }) {
  const perGame = side.apps > 0 ? decimal(side.goals / side.apps, 2) : '—'
  return (
    <div className="career-block">
      <div className="career-block-label mono-label">{label}</div>
      <dl className="career-totals three">
        <div>
          <dt>{caps ? t('Caps') : t('Games')}</dt>
          <dd>{number(side.apps)}</dd>
        </div>
        <div>
          <dt>{t('Goals')}</dt>
          <dd>{number(side.goals)}</dd>
        </div>
        {!keeper ? (
          <div>
            <dt>{t('Per game')}</dt>
            <dd>{perGame}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  )
}

export function Player() {
  const { id } = useParams<{ id: string }>()
  const from = (useLocation().state as { from?: CameFrom } | null)?.from
  const { players, week, subscribed, isPlayerFollowed, followPlayer, unfollowPlayer, hideScores } = useAppState()
  const known = players.find((p) => p.id === id)
  const [season, setSeason] = useState<PlayerSeason | null>(null)
  /** The season the player's club is in, and the one the fan picked instead. */
  const [now, setNow] = useState<number | null>(null)
  const [picked, setPicked] = useState<number | null>(null)
  const seasonYear = picked ?? now
  const [loaded, setLoaded] = useState(false)
  const [career, setCareer] = useState<Career | null>(null)
  const [careerTotals, setCareerTotals] = useState<CareerTotals | null>(null)
  const [wiki, setWiki] = useState<WikiCareer | null | undefined>(undefined)
  const [injuries, setInjuries] = useState<PlayerInjury[]>([])
  const [news, setNews] = useState<Headline[] | null>(null)
  const [error, setError] = useState(false)

  const knownTeam = season?.player.teamProviderId ?? known?.teamProviderId
  useEffect(() => {
    let cancelled = false
    void currentSeasonFor(knownTeam).then((year) => {
      if (!cancelled) setNow(year)
    })
    return () => {
      cancelled = true
    }
  }, [id, knownTeam])

  useEffect(() => {
    if (!id || seasonYear === null) return
    let cancelled = false
    setError(false)
    fetchPlayerSeason(id, seasonYear)
      .then((s) => {
        if (cancelled) return
        setSeason(s)
        setLoaded(true)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [id, seasonYear])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    fetchCareer(id)
      .then((c) => {
        if (cancelled) return
        setCareer(c)
        return fetchCareerTotals(id, c.seasons).then((sum) => {
          if (!cancelled) setCareerTotals(sum)
        })
      })
      .catch(() => undefined)
    if (shows.news) {
      fetchHeadlines()
        .then((d) => {
          if (!cancelled) setNews(d.items)
        })
        .catch(() => undefined)
    }
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    if (!id || now === null) return
    let cancelled = false
    fetchPlayerInjuries(id, now)
      .then((list) => {
        if (!cancelled) setInjuries(list)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [id, now])

  const player = season?.player ?? known
  const isKeeper = /goalkeeper/i.test(player?.position ?? '')

  // Career totals as fans know them: Wikipedia's career-statistics tables (every competition, updated after each game).
  useEffect(() => {
    if (!id || wiki !== undefined) return
    const p = season?.player
    if (!p) return
    let cancelled = false
    fetchWikiCareer({ id, name: p.name, fullName: p.fullName, birthDate: p.birthDate, teamName: p.teamName })
      .then((w) => {
        if (!cancelled) setWiki(w)
      })
      .catch(() => {
        if (!cancelled) setWiki(null)
      })
    return () => {
      cancelled = true
    }
  }, [id, season, wiki])
  const spoilers = useSpoilers()
  const [showNews, setShowNews] = useState(false)
  const about = useMemo(() => (player ? (news ?? []).filter((h) => isForYou(h, [{ words: playerWords(player) }])).slice(0, 8) : []), [news, player])
  const newsCovered = !showNews && about.length > 0 && (hideScores || about.some((h) => mentionsClub(h, spoilers.clubs)))
  const clubTeam = player?.teamProviderId ? teamByProviderId(player.teamProviderId) : undefined
  const clubGames = useMemo(
    () => (clubTeam ? week.fixtures.filter((f) => (f.homeTeamId === clubTeam.id || f.awayTeamId === clubTeam.id) && f.status !== 'final').slice(0, 3) : []),
    [week.fixtures, clubTeam],
  )
  const recentInjury = injuries.find((i) => Date.now() - new Date(i.date).getTime() < 21 * 24 * 60 * 60 * 1000)

  if (!id || (!player && (error || loaded))) {
    return (
      <div>
        <AppHeader />
        {error ? (
          <div className="card empty">
            <h2>{t("This player didn't load")}</h2>
            <p>{t('Check your connection and try again.')}</p>
            <button type="button" className="cta" onClick={() => window.location.reload()}>
              {t('Try again')}
            </button>
          </div>
        ) : (
          <EmptyState title={t('Player not found')} body={t("That link doesn't point at a player we can find.")} actionTo="/clubs" actionLabel={t('Back to Following')} />
        )}
      </div>
    )
  }

  const followed = isPlayerFollowed(id)
  const full = !followed && players.length >= MAX_PLAYERS
  const club = season ? totals(season.rows, true) : null
  const all = season ? totals(season.rows) : null
  const age = ageFrom(season?.player.birthDate) ?? player?.age
  const sum = (key: 'shots' | 'shotsOn' | 'keyPasses' | 'dribbles' | 'yellow' | 'red') => (season?.rows ?? []).reduce((n, r) => n + r[key], 0)

  const nationality = player?.nationality
  const spells = (career?.clubs ?? []).map((c) => ({ ...c, seasons: c.seasons.filter((y) => now === null || y <= now) })).filter((c) => c.seasons.length > 0)
  const clubSpells = spells.filter((c) => !isCountrySide(c.team, nationality))
  const countrySpells = spells.filter((c) => isCountrySide(c.team, nationality))
  const seasons = (career?.seasons ?? []).filter((y) => now === null || y <= now)
  /** "2026-27", or "2026" where the season fits in one year, going by the club the player had then. */
  const yearLabel = (y: number) => {
    const then = clubSpells.find((c) => c.seasons.includes(y))
    const league = teamByProviderId(then?.teamProviderId ?? player?.teamProviderId ?? '')?.leagueId
    return league && getLeague(league).providerId ? seasonLabel(getLeague(league), y) : `${y}-${String((y + 1) % 100).padStart(2, '0')}`
  }
  const spell = (list: number[]) => {
    const [last, first] = [Math.max(...list), Math.min(...list)]
    if (last === now) return t('{year} to now', { year: first })
    return first === last ? yearLabel(first) : t('{first} to {last}', { first, last: last + 1 })
  }

  return (
    <div>
      <AppHeader />
      <BackLink from={from ?? { to: '/', name: t('My Week') }} />

      <article className="card card-featured player-hero">
        <div className="player-hero-top">
          {player ? <PlayerFace player={player} size="lg" /> : null}
          <div className="player-hero-meta">
            <h1 className="player-hero-name">{player?.name ?? t('Loading…')}</h1>
            <div className="mono-label light">
              {[
                positionName(player?.position),
                player?.number ? `#${player.number}` : null,
                player?.teamName ? sideName(player.teamName) : null,
                player?.nationality ? countryLabel(player.nationality) : null,
                age ? t('age {n}', { n: age }) : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
          <button
            type="button"
            className={`toggle${followed ? ' on' : ''}`}
            aria-pressed={followed}
            // Nobody to add yet, or no room. A button that only looks alive leaves a fan pressing it.
            disabled={!followed && (!player || full)}
            onClick={() => {
              if (followed) unfollowPlayer(id)
              else if (player) followPlayer(player)
            }}
          >
            {followed ? t('Following|state') : full ? t('Full') : t('Follow')}
          </button>
        </div>
        {full ? (
          <p className="player-limit">
            <Rich
              text={t('You follow {n} players, the most Pitchside holds. Take one off <a>your list</a> to add this one.', { n: MAX_PLAYERS })}
              parts={{ a: (words) => <Link to="/clubs?show=players" className="inline-link">{words}</Link> }}
            />
          </p>
        ) : null}
        {recentInjury || season?.player.injured ? (
          <div className="player-injury">
            {recentInjury ? injuryLine(recentInjury) : t('Listed as injured.')}
          </div>
        ) : null}
        {club ? (
          <dl className="player-stats-strip">
            <div>
              <dt>{t('Games')}</dt>
              <dd>{club.apps}</dd>
            </div>
            <div>
              <dt>{t('Goals')}</dt>
              <dd>{club.goals}</dd>
            </div>
            <div>
              <dt>{t('Assists')}</dt>
              <dd>{club.assists}</dd>
            </div>
            <div>
              <dt>{t('Rating')}</dt>
              <dd>{club.rating === null ? '—' : decimal(club.rating)}</dd>
            </div>
          </dl>
        ) : null}
        <div className="mono-label light player-hero-foot">{season ? t('{season} season, club games only', { season: yearLabel(season.season) }) : error ? t("This season's numbers didn't load") : t('Loading this season…')}</div>
      </article>

      {seasons.length > 1 ? (
        <div className="season-chips" role="tablist" aria-label={t('Season')}>
          {seasons.map((y) => (
            <button key={y} type="button" role="tab" aria-selected={seasonYear === y} className={`league-chip${seasonYear === y ? ' on' : ''}`} onClick={() => setPicked(y)}>
              {yearLabel(y)}
            </button>
          ))}
        </div>
      ) : null}

      {season && season.rows.length === 0 ? <p className="disclaimer">{t('No games on record for the {season} season.', { season: yearLabel(season.season) })}</p> : null}

      {season && season.rows.length > 0 ? (
        <section className="card">
          <h2 className="display-head">{t('By competition, {season}', { season: yearLabel(season.season) })}</h2>
          <table className="standings player-table" aria-label={t('By competition, {season}', { season: yearLabel(season.season) })}>
            <thead>
              <tr>
                <th scope="col" className="left">
                  {t('Competition')}
                </th>
                <th scope="col">
                  <abbr title={t('Games played')}>{t('P|played')}</abbr>
                </th>
                <th scope="col">
                  <abbr title={t('Goals')}>{t('G')}</abbr>
                </th>
                <th scope="col">
                  <abbr title={t('Assists')}>{t('A')}</abbr>
                </th>
                <th scope="col">
                  <abbr title={t('Minutes')}>{t('Min')}</abbr>
                </th>
                <th scope="col">
                  <abbr title={t('Average rating out of 10')}>{t('Rtg')}</abbr>
                </th>
              </tr>
            </thead>
            <tbody>
              {season.rows.map((r) => (
                <tr key={`${r.teamProviderId}-${r.league}`}>
                  <td className="left">
                    <span className="club-cell">
                      {sourceLeague(r.league)}
                      {r.isNationalTeam ? <span className="mono-label"> · {sideName(r.team)}</span> : null}
                    </span>
                  </td>
                  <td>{r.apps}</td>
                  <td className="pts">{r.goals}</td>
                  <td>{r.assists}</td>
                  <td>{r.minutes}</td>
                  <td>{r.rating === null ? '—' : decimal(r.rating)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {all ? (
            <p className="source-note">
              {labelled(season.rows.some((r) => r.isNationalTeam) ? t('With the national team included') : t('In all'), count(all.apps, 'game'))}, {count(all.goals, 'goal')},{' '}
              {count(all.assists, 'assist')}. {t('{n} of {shots} on target', { n: sum('shotsOn'), shots: count(sum('shots'), 'shot') })}, {count(sum('keyPasses'), 'key pass', 'key passes')},{' '}
              {count(sum('dribbles'), 'dribble')}, {count(sum('yellow'), 'yellow card')}, {count(sum('red'), 'red card')}.
            </p>
          ) : null}
        </section>
      ) : null}

      {career && career.clubs.length > 0 ? (
        <section className="card">
          <h2 className="display-head">{t('Career')}</h2>
          {!careerTotals ? <p className="disclaimer">{t('Adding up {seasons}…', { seasons: count(career.seasons.length, 'season') })}</p> : null}
          {careerTotals && careerTotals.seasonsCounted > 0 ? (
            <>
              {(() => {
                const w = wiki ?? null
                const clubGoals = w?.clubGoals ?? careerTotals.club.goals
                const clubApps = w?.clubApps ?? careerTotals.club.apps
                const intlGoals = w?.intlGoals ?? careerTotals.country.goals
                const intlApps = w?.intlApps ?? careerTotals.country.apps
                const clubSide = { goals: clubGoals, apps: clubApps }
                const countrySide = { goals: intlGoals, apps: intlApps }
                const updated = wikiDay(w?.clubUpdated)
                return (
                  <>
                    <div className="career-headline">
                      <span className="career-headline-num">{number(clubGoals + intlGoals)}</span>
                      <span className="career-headline-label">
                        {t('career goals')}
                        <span className="career-headline-sub">
                          {count(clubApps + intlApps, 'game')} · {t('{club} club + {country} country', { club: number(clubGoals), country: number(intlGoals) })}
                        </span>
                      </span>
                    </div>
                    <CareerBlock label={t('Club career')} side={clubSide} keeper={isKeeper} />
                    {countrySide.apps > 0 ? <CareerBlock label={t('National team')} side={countrySide} keeper={isKeeper} caps /> : null}
                    <p className="source-note">
                      {!w
                        ? t('From our match data since {year} ({seasons}), competitive games only.', { year: careerTotals.since ?? '', seasons: count(careerTotals.seasonsCounted, 'season') })
                        : `${updated ? t('Games and goals: Wikipedia, updated {day}.', { day: updated }) : t('Games and goals: Wikipedia.')} ${t('Every competition, senior national team only.')}`}
                    </p>
                  </>
                )
              })()}
            </>
          ) : null}
          {(
            [
              [t('Clubs'), clubSpells],
              [t('Country'), countrySpells],
            ] as const
          ).map(([title, list]) =>
            list.length ? (
              <div key={title}>
                <div className="date-head">{title}</div>
                <ul className="career-list">
                  {list.map((c) => (
                    <li key={c.teamProviderId} className="career-row">
                      <span className="career-team">{sideName(c.team)}</span>
                      <span className="career-years">
                        {spell(c.seasons)}
                        {c.seasons.length > 1 ? ` · ${count(c.seasons.length, 'season')}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
          {career.trophies.length > 0 ? (
            <>
              <div className="date-head">{t('Honors')}</div>
              {career.trophies.slice(0, 12).map((cup, i) => (
                <div key={`${cup.competition}-${cup.season}-${i}`} className="trophy-row">
                  <span>{sourceLeague(cup.competition)}</span>
                  <span className="mono-label">{cup.season}</span>
                </div>
              ))}
              {career.trophies.length > 12 ? <p className="source-note">{t('And {n} more.', { n: career.trophies.length - 12 })}</p> : null}
            </>
          ) : null}
        </section>
      ) : null}

      {clubGames.length > 0 ? (
        <section>
          <div className="date-head">{t('{team} next', { team: teamName(clubTeam) })}</div>
          {clubGames.map((f) => (
            <GameRow key={f.id} fixture={f} subscribed={subscribed} />
          ))}
        </section>
      ) : null}

      {shows.news ? (
        <section>
          <div className="date-head">{t('In the news')}</div>
          {news === null ? <p className="disclaimer">{t('Loading headlines…')}</p> : null}
          {news && about.length === 0 ? <p className="disclaimer">{t('No recent headlines mention {player}.', { player: player?.name ?? '' })}</p> : null}
          {newsCovered ? (
            <Covered title={t('Headlines are covered')} body={t('They can give away a result you have hidden.')} action={t('Show headlines')} onShow={() => setShowNews(true)} />
          ) : (
            <div className="headlines">
              {about.map((h) => (
                <HeadlineRow key={h.link} h={h} />
              ))}
            </div>
          )}
        </section>
      ) : null}
      {hideScores ? <p className="source-note">{t("Season totals are shown even with scores hidden; they don't reveal any single result.")}</p> : null}
    </div>
  )
}
