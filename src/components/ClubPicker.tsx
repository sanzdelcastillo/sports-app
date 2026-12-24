import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FOLLOWABLE_COMPETITIONS, getLeague, leagueFollowId, leagueIdFromFollow } from '../data/leagues'
import { followableTeams, getTeam, registryVersion, shortLabel } from '../data/teams'
import type { LeagueId, Team } from '../domain/types'
import { searchLocal } from '../lib/teamSearch'
import { countryLabel, leagueName, leagueShort, teamName } from '../lib/names'
import { number, said, t } from '../lib/words'
import { BROWSABLE_LEAGUES, loadLeagueClubs, loadNationalTeams, searchClubs } from '../services/clubs'
import { entryTitle, leagueForEntry, loadLeagueDirectory, popularLeagues, searchLeagues, type DirectoryEntry } from '../services/leagues'
import { useAppState } from '../stores/AppState'
import { PlayerPicker } from './PlayerPicker'
import { SearchBox } from './SearchBox'
import { Sign } from './Sign'
import { useChosenInView } from '../lib/useChosenInView'
import { TeamCrest } from './TeamCrest'

/**
 * Browse every club in the supported leagues and tap to follow.
 * Static core clubs render instantly; the full league list arrives from the feed and is cached for a week.
 */
export function ClubPicker({ compact = false }: { compact?: boolean }) {
  const { follows, followSet, toggleFollow, onboarded, country } = useAppState()
  // The player's page sends a fan with a full list straight to it.
  const [asked] = useSearchParams()
  const [league, setLeague] = useState<LeagueId | 'competitions' | 'leagues' | 'players' | 'national'>(asked.get('show') === 'players' ? 'players' : country === 'mx' ? 'ligamx' : 'epl')
  const leagueRow = useChosenInView(league)
  const [directory, setDirectory] = useState<DirectoryEntry[] | null>(null)
  const [leagueQuery, setLeagueQuery] = useState('')
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const [tick, setTick] = useState(registryVersion())
  const [status, setStatus] = useState<'idle' | 'loading' | 'partial'>('idle')
  const isLeague = league !== 'competitions' && league !== 'leagues' && league !== 'players' && league !== 'national'
  const [womensNationals, setWomensNationals] = useState(false)
  const [nationals, setNationals] = useState<{ women: boolean; teams: Team[] } | null>(null)
  /** The clubs the data source says are in this league now, once it has answered. */
  const [members, setMembers] = useState<{ league: LeagueId; ids: Set<string> } | null>(null)
  const [remote, setRemote] = useState<{ q: string; teams: Team[] } | null>(null)

  useEffect(() => {
    if ((league !== 'leagues' && q.length < 3) || directory) return
    let cancelled = false
    void loadLeagueDirectory().then((d) => {
      if (!cancelled) setDirectory(d)
    })
    return () => {
      cancelled = true
    }
  }, [league, directory, q])

  useEffect(() => {
    if (league !== 'national') return
    let cancelled = false
    setStatus('loading')
    loadNationalTeams(womensNationals)
      .then((teams) => {
        if (cancelled) return
        setNationals({ women: womensNationals, teams })
        setStatus(teams.length ? 'idle' : 'partial')
        setTick(registryVersion())
      })
      .catch(() => {
        if (!cancelled) setStatus('partial')
      })
    return () => {
      cancelled = true
    }
  }, [league, womensNationals])

  useEffect(() => {
    if (league === 'competitions' || league === 'leagues' || league === 'players' || league === 'national') return
    let cancelled = false
    setStatus('loading')
    loadLeagueClubs(league)
      .then((teams) => {
        if (cancelled) return
        if (teams.length) setMembers({ league, ids: new Set(teams.map((t) => t.providerId)) })
        setStatus(teams.length ? 'idle' : 'partial')
        setTick(registryVersion())
      })
      .catch(() => {
        if (!cancelled) setStatus('partial')
      })
    return () => {
      cancelled = true
    }
  }, [league])

  // Any club in the world: after three letters, ask the provider and merge with what's on device.
  useEffect(() => {
    if (q.length < 3) {
      setRemote(null)
      return
    }
    let cancelled = false
    const timer = window.setTimeout(() => {
      searchClubs(q)
        .then((teams) => {
          if (!cancelled) {
            setRemote({ q, teams })
            setTick(registryVersion())
          }
        })
        .catch(() => undefined)
    }, 350)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [q])

  const clubs = useMemo(() => {
    void tick
    const all = followableTeams()
    // Whatever the source finds joins the clubs on the phone, and the same rules decide what comes first.
    if (q) return searchLocal([...new Map([...all, ...(remote && remote.q === q ? remote.teams : [])].map((t) => [t.id, t])).values()], q)
    if (league === 'national') return nationals?.women === womensNationals ? [...nationals.teams].sort((a, b) => teamName(a).localeCompare(teamName(b))) : []
    if (!isLeague) return []
    const listed = members?.league === league ? members.ids : null
    return all.filter((t) => (listed ? listed.has(t.providerId) : t.leagueId === league)).sort((a, b) => teamName(a).localeCompare(teamName(b)))
  }, [league, isLeague, q, tick, remote, nationals, womensNationals, members])

  const followed = useMemo(
    () => follows.map((id) => getTeam(id)).filter((t): t is Team => Boolean(t)),
    [follows],
  )
  const followedCompetitions = useMemo(
    () => follows.map(leagueIdFromFollow).filter((id): id is LeagueId => id !== null),
    [follows],
  )

  return (
    <div className="club-picker">
      {followed.length > 0 || followedCompetitions.length > 0 ? (
        <div className="followed-strip" aria-label={t('What you follow')}>
          {followedCompetitions.map((id) => (
            <button
              key={id}
              type="button"
              className="followed-chip comp"
              onClick={() => toggleFollow(leagueFollowId(id))}
              aria-label={t('Unfollow {name}', { name: leagueName(id) })}
              title={t('Tap to unfollow')}
            >
              <span className="chip-dot" style={{ background: getLeague(id).accent }} aria-hidden="true" />
              <span>{leagueShort(id)}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
          {followed.map((team) => (
            <button
              key={team.id}
              type="button"
              className="followed-chip"
              onClick={() => toggleFollow(team.id)}
              aria-label={t('Unfollow {name}', { name: teamName(team) })}
              title={t('Tap to unfollow')}
            >
              <TeamCrest team={team} size="sm" />
              <span>{shortLabel(team)}</span>
              <span aria-hidden="true">×</span>
            </button>
          ))}
        </div>
      ) : null}

      <SearchBox
        placeholder={t('Search any club, country or league')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={t('Search any club, country or league')}
      />

      {!q ? (
        <div className="league-chips" role="tablist" aria-label={t('Leagues')} ref={leagueRow}>
          <button
            type="button"
            role="tab"
            aria-selected={league === 'competitions'}
            className={`league-chip${league === 'competitions' ? ' on' : ''}`}
            onClick={() => setLeague('competitions')}
          >
            {t('Competitions')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={league === 'players'}
            className={`league-chip${league === 'players' ? ' on' : ''}`}
            onClick={() => setLeague('players')}
          >
            {t('Players')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={league === 'national'}
            className={`league-chip${league === 'national' ? ' on' : ''}`}
            onClick={() => setLeague('national')}
          >
            {t('National teams')}
          </button>
          {BROWSABLE_LEAGUES.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={league === id}
              className={`league-chip${league === id ? ' on' : ''}`}
              onClick={() => setLeague(id)}
            >
              {leagueShort(id)}
            </button>
          ))}
          {league !== 'competitions' && league !== 'leagues' && league !== 'players' && league !== 'national' && !BROWSABLE_LEAGUES.includes(league) ? (
            <button type="button" role="tab" aria-selected className="league-chip on">
              {leagueShort(league)}
            </button>
          ) : null}
          <button
            type="button"
            role="tab"
            aria-selected={league === 'leagues'}
            className={`league-chip${league === 'leagues' ? ' on' : ''}`}
            onClick={() => setLeague('leagues')}
          >
            {t('All leagues')}
          </button>
        </div>
      ) : null}

      {league === 'competitions' && !q ? (
        <div className="competitions">
          <p className="disclaimer">{t('Follow a whole competition and every game in it lands in your week.')}</p>
          {FOLLOWABLE_COMPETITIONS.map((group) => (
            <div key={group.group}>
              <div className="date-head">{said(group.group)}</div>
              <div className="stack">
                {group.ids.map((id) => {
                  const on = followSet.has(leagueFollowId(id))
                  return (
                    <div key={id} className={`card comp-row static${on ? ' on' : ''}`}>
                      <span className="comp-swatch" style={{ background: getLeague(id).accent }} aria-hidden="true" />
                      <span className="comp-name">{leagueName(id)}</span>
                      <span className="league-actions">
                        <button type="button" className={`toggle${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggleFollow(leagueFollowId(id))}>
                          {on ? t('Following|state') : t('Follow')}
                        </button>
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {league === 'players' && !q ? <PlayerPicker /> : null}

      {league === 'leagues' && !q ? (
        <div className="league-finder">
          <SearchBox
            placeholder={t('Country or league: Argentina, Saudi, Denmark…')}
            value={leagueQuery}
            onChange={(e) => setLeagueQuery(e.target.value)}
            aria-label={t('Search leagues')}
          />
          {!directory ? <p className="disclaimer">{t('Loading every league…')}</p> : null}
          {directory ? (
            <>
              <div className="date-head">{leagueQuery.trim() ? t('Found') : t('Popular')}</div>
              <div className="stack">
                {(leagueQuery.trim() ? searchLeagues(directory, leagueQuery) : popularLeagues(directory)).map((entry) => {
                  const l = leagueForEntry(entry)
                  const followId = leagueFollowId(l.id)
                  const on = followSet.has(followId)
                  return (
                    <div key={entry.id} className="card comp-row static">
                      <span className="comp-swatch" style={{ background: l.accent }} aria-hidden="true" />
                      <span className="comp-name">
                        {entryTitle(entry)}
                        {entry.country && entry.country !== 'World' ? <span className="comp-country">{countryLabel(entry.country)}</span> : null}
                      </span>
                      <span className="league-actions">
                        <button type="button" className="text-btn tap" onClick={() => setLeague(l.id)}>
                          {t('Clubs')} <Sign>›</Sign>
                        </button>
                        <button type="button" className={`toggle${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggleFollow(followId)}>
                          {on ? t('Following|state') : t('Follow all')}
                        </button>
                      </span>
                    </div>
                  )
                })}
              </div>
              {leagueQuery.trim() && searchLeagues(directory, leagueQuery).length === 0 ? (
                <p className="disclaimer">{t("No league found. Try the country's name.")}</p>
              ) : null}
              <p className="source-note">{t("{n} leagues and cups, men's and women's. “Follow all” adds every game; “Clubs” lets you pick teams.", { n: number(directory.length) })}</p>
            </>
          ) : null}
        </div>
      ) : null}

      {status === 'loading' && clubs.length === 0 && league !== 'competitions' && league !== 'leagues' && league !== 'players' ? <p className="disclaimer">{league === 'national' ? t('Loading national teams…') : t('Loading clubs…')}</p> : null}
      {status === 'partial' && !q ? (
        <p className="disclaimer">{t('These are the clubs saved on this phone. The full list needs a connection.')}</p>
      ) : null}

      {q.length >= 3 && directory ? (
        (() => {
          const found = searchLeagues(directory, q, 5)
          return found.length ? (
            <div className="search-leagues">
              <div className="date-head">{t('Competitions')}</div>
              <div className="stack">
                {found.map((entry) => {
                  const l = leagueForEntry(entry)
                  const followId = leagueFollowId(l.id)
                  const on = followSet.has(followId)
                  return (
                    <div key={entry.id} className="card comp-row static">
                      <span className="comp-swatch" style={{ background: l.accent }} aria-hidden="true" />
                      <span className="comp-name">
                        {entryTitle(entry)}
                        {entry.country && entry.country !== 'World' ? <span className="comp-country">{countryLabel(entry.country)}</span> : null}
                      </span>
                      <span className="league-actions">
                        <button
                          type="button"
                          className="text-btn tap"
                          onClick={() => {
                            setQuery('')
                            setLeague(l.id)
                          }}
                        >
                          {t('Clubs')} <Sign>›</Sign>
                        </button>
                        <button type="button" className={`toggle${on ? ' on' : ''}`} aria-pressed={on} onClick={() => toggleFollow(followId)}>
                          {on ? t('Following|state') : t('Follow all')}
                        </button>
                      </span>
                    </div>
                  )
                })}
              </div>
              <div className="date-head">{t('Clubs')}</div>
            </div>
          ) : null
        })()
      ) : null}

      {isLeague && !q ? (
        <div className="date-head with-link">
          {leagueName(league)}
          {/* The welcome flow has nowhere to send a fan yet. */}
          {onboarded ? (
            <Link className="text-btn tap" to={`/tables?league=${league}`} aria-label={t('{competition} table', { competition: leagueName(league) })}>
              {t('Table')} <Sign>›</Sign>
            </Link>
          ) : null}
        </div>
      ) : null}
      {league === 'national' && !q ? (
        <div className="view-toggle picker-view" role="tablist" aria-label={t("Men's or women's national teams")}>
          <button type="button" role="tab" aria-selected={!womensNationals} className={`view-tab${womensNationals ? '' : ' on'}`} onClick={() => setWomensNationals(false)}>
            {t('Men')}
          </button>
          <button type="button" role="tab" aria-selected={womensNationals} className={`view-tab${womensNationals ? ' on' : ''}`} onClick={() => setWomensNationals(true)}>
            {t('Women')}
          </button>
        </div>
      ) : null}

      <div className={`club-grid${compact ? ' compact' : ''}`} hidden={(league === 'competitions' || league === 'leagues' || league === 'players') && !q}>
        {clubs.map((team) => {
          const on = followSet.has(team.id)
          return (
            <button
              key={team.id}
              type="button"
              className={`club-card${on ? ' on' : ''}`}
              aria-pressed={on}
              onClick={() => toggleFollow(team.id)}
            >
              <TeamCrest team={team} size="md" />
              <span className="club-card-name">{teamName(team)}</span>
              {q && (team.country || team.women) ? <span className="club-card-sub">{[team.women ? t('Women') : null, countryLabel(team.country) !== teamName(team) ? countryLabel(team.country) : null].filter(Boolean).join(' · ')}</span> : null}
              <span className="club-card-state">{on ? t('Following|state') : t('Follow')}</span>
            </button>
          )
        })}
      </div>
      {clubs.length === 0 && status !== 'loading' && (q || (league !== 'competitions' && league !== 'leagues' && league !== 'players')) ? (
        <p className="disclaimer">{q ? t('Nothing found for “{words}”. Try the city, the country or the full name.', { words: query.trim() }) : t('No clubs to show yet. Check your connection and try again.')}</p>
      ) : null}
    </div>
  )
}
