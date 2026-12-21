import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { Covered } from '../components/Covered'
import { EmptyState } from '../components/EmptyState'
import { GameRow } from '../components/GameCard'
import { HeadlineRow } from '../components/HeadlineRow'
import { PlayerFace } from '../components/PlayerFace'
import { getLeague } from '../data/leagues'
import { teamByProviderId } from '../data/teams'
import { count } from '../lib/text'
import { useSpoilers } from '../lib/useSpoilers'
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
  const perGame = side.apps > 0 ? (side.goals / side.apps).toFixed(2) : '—'
  return (
    <div className="career-block">
      <div className="career-block-label mono-label">{label}</div>
      <dl className="career-totals three">
        <div>
          <dt>{caps ? 'Caps' : 'Games'}</dt>
          <dd>{side.apps.toLocaleString()}</dd>
        </div>
        <div>
          <dt>Goals</dt>
          <dd>{side.goals.toLocaleString()}</dd>
        </div>
        {!keeper ? (
          <div>
            <dt>Per game</dt>
            <dd>{perGame}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  )
}

export function Player() {
  const { id } = useParams<{ id: string }>()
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
        return fetchCareerTotals(id, c.seasons).then((t) => {
          if (!cancelled) setCareerTotals(t)
        })
      })
      .catch(() => undefined)
    fetchHeadlines()
      .then((d) => {
        if (!cancelled) setNews(d.items)
      })
      .catch(() => undefined)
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
            <h2>This player didn't load</h2>
            <p>Check your connection and try again.</p>
            <button type="button" className="cta" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        ) : (
          <EmptyState title="Player not found" body="That link doesn't point at a player we can find." actionTo="/clubs" actionLabel="Back to Following" />
        )}
      </div>
    )
  }

  const followed = isPlayerFollowed(id)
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
    if (last === now) return `${first} to now`
    return first === last ? yearLabel(first) : `${first} to ${last + 1}`
  }

  return (
    <div>
      <AppHeader />
      <Link className="back" to="/">
        ← My Week
      </Link>

      <article className="card card-featured player-hero">
        <div className="player-hero-top">
          {player ? <PlayerFace player={player} size="lg" /> : null}
          <div className="player-hero-meta">
            <h1 className="player-hero-name">{player?.name ?? 'Loading…'}</h1>
            <div className="mono-label light">
              {[player?.position, player?.number ? `#${player.number}` : null, player?.teamName, player?.nationality, age ? `age ${age}` : null].filter(Boolean).join(' · ')}
            </div>
          </div>
          <button
            type="button"
            className={`toggle${followed ? ' on' : ''}`}
            aria-pressed={followed}
            onClick={() => {
              if (followed) unfollowPlayer(id)
              else if (player && !followPlayer(player)) setError(false)
            }}
          >
            {followed ? 'Following' : 'Follow'}
          </button>
        </div>
        {recentInjury || season?.player.injured ? (
          <div className="player-injury">
            {recentInjury ? injuryLine(recentInjury) : 'Listed as injured.'}
          </div>
        ) : null}
        {club ? (
          <dl className="player-stats-strip">
            <div>
              <dt>Games</dt>
              <dd>{club.apps}</dd>
            </div>
            <div>
              <dt>Goals</dt>
              <dd>{club.goals}</dd>
            </div>
            <div>
              <dt>Assists</dt>
              <dd>{club.assists}</dd>
            </div>
            <div>
              <dt>Rating</dt>
              <dd>{club.rating ?? '—'}</dd>
            </div>
          </dl>
        ) : null}
        <div className="mono-label light player-hero-foot">{season ? `${yearLabel(season.season)} season, club games only` : error ? "This season's numbers didn't load" : 'Loading this season…'}</div>
      </article>

      {seasons.length > 1 ? (
        <div className="season-chips" role="tablist" aria-label="Season">
          {seasons.map((y) => (
            <button key={y} type="button" role="tab" aria-selected={seasonYear === y} className={`league-chip${seasonYear === y ? ' on' : ''}`} onClick={() => setPicked(y)}>
              {yearLabel(y)}
            </button>
          ))}
        </div>
      ) : null}

      {season && season.rows.length === 0 ? <p className="disclaimer">No games on record for the {yearLabel(season.season)} season.</p> : null}

      {season && season.rows.length > 0 ? (
        <section className="card">
          <h2 className="display-head">By competition, {yearLabel(season.season)}</h2>
          <table className="standings player-table" aria-label="Season statistics by competition">
            <thead>
              <tr>
                <th scope="col" className="left">
                  Competition
                </th>
                <th scope="col">
                  <abbr title="Games played">P</abbr>
                </th>
                <th scope="col">
                  <abbr title="Goals">G</abbr>
                </th>
                <th scope="col">
                  <abbr title="Assists">A</abbr>
                </th>
                <th scope="col">
                  <abbr title="Minutes">Min</abbr>
                </th>
                <th scope="col">
                  <abbr title="Average rating out of 10">Rtg</abbr>
                </th>
              </tr>
            </thead>
            <tbody>
              {season.rows.map((r) => (
                <tr key={`${r.teamProviderId}-${r.league}`}>
                  <td className="left">
                    <span className="club-cell">
                      {r.league}
                      {r.isNationalTeam ? <span className="mono-label"> · {r.team}</span> : null}
                    </span>
                  </td>
                  <td>{r.apps}</td>
                  <td className="pts">{r.goals}</td>
                  <td>{r.assists}</td>
                  <td>{r.minutes}</td>
                  <td>{r.rating ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {all ? (
            <p className="source-note">
              {season.rows.some((r) => r.isNationalTeam) ? 'With the national team included' : 'In all'}: {count(all.apps, 'game')}, {count(all.goals, 'goal')},{' '}
              {count(all.assists, 'assist')}. {sum('shotsOn')} of {count(sum('shots'), 'shot')} on target, {count(sum('keyPasses'), 'key pass', 'key passes')},{' '}
              {count(sum('dribbles'), 'dribble')}, {count(sum('yellow'), 'yellow card')}, {count(sum('red'), 'red card')}.
            </p>
          ) : null}
        </section>
      ) : null}

      {career && career.clubs.length > 0 ? (
        <section className="card">
          <h2 className="display-head">Career</h2>
          {!careerTotals ? <p className="disclaimer">Adding up {career.seasons.length} seasons…</p> : null}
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
                const updated = w?.clubUpdated?.replace(/^\d{1,2}:\d{2}, /, '').replace(/ \(UTC\)$/, '')
                return (
                  <>
                    <div className="career-headline">
                      <span className="career-headline-num">{(clubGoals + intlGoals).toLocaleString()}</span>
                      <span className="career-headline-label">
                        career goals
                        <span className="career-headline-sub">
                          {(clubApps + intlApps).toLocaleString()} games · {clubGoals.toLocaleString()} club + {intlGoals.toLocaleString()} country
                        </span>
                      </span>
                    </div>
                    <CareerBlock label="Club career" side={clubSide} keeper={isKeeper} />
                    {countrySide.apps > 0 ? <CareerBlock label="National team" side={countrySide} keeper={isKeeper} caps /> : null}
                    <p className="source-note">
                      {w ? (
                        <>Games and goals: Wikipedia{updated ? `, updated ${updated}` : ''}. Every competition, senior national team only.</>
                      ) : (
                        <>From our match data since {careerTotals.since} ({careerTotals.seasonsCounted} seasons), competitive games only.</>
                      )}
                    </p>
                  </>
                )
              })()}
            </>
          ) : null}
          {(
            [
              ['Clubs', clubSpells],
              ['Country', countrySpells],
            ] as const
          ).map(([title, list]) =>
            list.length ? (
              <div key={title}>
                <div className="date-head">{title}</div>
                <ul className="career-list">
                  {list.map((c) => (
                    <li key={c.teamProviderId} className="career-row">
                      <span className="career-team">{c.team}</span>
                      <span className="career-years">
                        {spell(c.seasons)}
                        {c.seasons.length > 1 ? ` · ${c.seasons.length} seasons` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null,
          )}
          {career.trophies.length > 0 ? (
            <>
              <div className="date-head">Honors</div>
              {career.trophies.slice(0, 12).map((t, i) => (
                <div key={`${t.competition}-${t.season}-${i}`} className="trophy-row">
                  <span>{t.competition}</span>
                  <span className="mono-label">{t.season}</span>
                </div>
              ))}
              {career.trophies.length > 12 ? <p className="source-note">And {career.trophies.length - 12} more.</p> : null}
            </>
          ) : null}
        </section>
      ) : null}

      {clubGames.length > 0 ? (
        <section>
          <div className="date-head">{clubTeam?.name} next</div>
          {clubGames.map((f) => (
            <GameRow key={f.id} fixture={f} subscribed={subscribed} />
          ))}
        </section>
      ) : null}

      <section>
        <div className="date-head">In the news</div>
        {news === null ? <p className="disclaimer">Loading headlines…</p> : null}
        {news && about.length === 0 ? <p className="disclaimer">No recent headlines mention {player?.name ?? 'this player'}.</p> : null}
        {newsCovered ? (
          <Covered title="Headlines are covered" body="They can give away a result you have hidden." action="Show headlines" onShow={() => setShowNews(true)} />
        ) : (
          <div className="headlines">
            {about.map((h) => (
              <HeadlineRow key={h.link} h={h} />
            ))}
          </div>
        )}
      </section>
      {hideScores ? <p className="source-note">Season totals are shown even with scores hidden; they don't reveal any single result.</p> : null}
    </div>
  )
}
