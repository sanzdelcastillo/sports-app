import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { LeadersView } from '../components/LeadersView'
import { SearchBox } from '../components/SearchBox'
import { LeagueTableView } from '../components/MatchExtras'
import { TeamCrest } from '../components/TeamCrest'
import { WorldCupCard } from '../components/WorldCupCard'
import { getLeague } from '../data/leagues'
import { followableTeams } from '../data/teams'
import { CUP_ENDS } from '../data/womensWorldCup'
import type { LeagueId } from '../domain/types'
import { countryLabel, leagueShort, leagueTitle, teamName } from '../lib/names'
import { readJson, writeJson } from '../lib/storage'
import { searchClubTables, searchTables, tableButtons } from '../lib/tableSearch'
import { t, type Phrase } from '../lib/words'
import type { LeadersOf } from '../services/leaders'
import { entryTitle, leagueForEntry, loadLeagueDirectory, type DirectoryEntry } from '../services/leagues'
import { useAppState } from '../stores/AppState'

const LAST_KEY = 'sfp.tablesLeague.v1'
const RECENT_KEY = 'sfp.tablesRecent.v1'
/** Tables looked up lately that keep a button of their own. */
const RECENT = 4

type View = 'table' | LeadersOf
const VIEWS: { id: View; label: Phrase }[] = [
  { id: 'table', label: 'Table|tab' },
  { id: 'goals', label: 'Scorers' },
  { id: 'assists', label: 'Assists' },
]

/** Every league table in one place: yours first, any other by name, country or club. */
export function Tables() {
  const { follows } = useAppState()
  const [params, setParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [directory, setDirectory] = useState<DirectoryEntry[] | null>(null)
  const [recent, setRecent] = useState<LeagueId[]>(() => readJson<LeagueId[]>(RECENT_KEY, []))
  const [open, setOpen] = useState<LeagueId | null>(() => readJson<LeagueId | null>(LAST_KEY, null))
  /** A club found by name: its row is marked and brought into view. */
  const [club, setClub] = useState<string | null>(null)
  const [view, setView] = useState<View>('table')
  const q = query.trim()

  const { yours, others } = useMemo(() => tableButtons(follows, recent), [follows, recent])
  const league = params.get('league') ?? open ?? yours[0] ?? others[0]

  const show = (id: LeagueId, clubProviderId: string | null = null) => {
    setOpen(id)
    setClub(clubProviderId)
    if (clubProviderId) setView('table')
    setQuery('')
    writeJson(LAST_KEY, id)
    if (![...yours, ...others].includes(id)) {
      const next = [id, ...recent].slice(0, RECENT)
      setRecent(next)
      writeJson(RECENT_KEY, next)
    }
    if (params.has('league')) setParams({}, { replace: true })
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    if (!q || directory) return
    let cancelled = false
    void loadLeagueDirectory().then((d) => {
      if (!cancelled) setDirectory(d)
    })
    return () => {
      cancelled = true
    }
  }, [q, directory])

  const leagues = useMemo(() => (q && directory ? searchTables(directory, q) : []), [q, directory])
  const clubs = useMemo(() => (q ? searchClubTables(followableTeams(), q) : []), [q])

  // The chosen league's button is always in view, however far along the row it sits.
  const row = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const on = row.current?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (row.current && on) row.current.scrollLeft = on.offsetLeft - (row.current.clientWidth - on.offsetWidth) / 2
  }, [league, q])

  const button = (id: LeagueId) => (
    <button key={id} type="button" role="tab" aria-selected={league === id} className={`league-chip${league === id ? ' on' : ''}`} onClick={() => show(id)}>
      {leagueShort(id)}
    </button>
  )

  return (
    <div>
      <AppHeader />
      <h1 className="page-title">{t('Tables')}</h1>
      <SearchBox
        placeholder={t('Search a league, country or club')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={t('Search a league, country or club')}
      />

      {q ? (
        <div className="table-results">
          {leagues.length ? (
            <>
              <div className="date-head">{t('Leagues and cups')}</div>
              <div className="stack">
                {leagues.map((entry) => {
                  const l = leagueForEntry(entry)
                  return (
                    <button key={entry.id} type="button" className="card comp-row" onClick={() => show(l.id)}>
                      <span className="comp-swatch" style={{ background: l.accent }} aria-hidden="true" />
                      <span className="comp-name">
                        {entryTitle(entry)}
                        {entry.country && entry.country !== 'World' ? <span className="comp-country">{countryLabel(entry.country)}</span> : null}
                      </span>
                      <span className="comp-go" aria-hidden="true">
                        ›
                      </span>
                    </button>
                  )
                })}
              </div>
            </>
          ) : null}
          {clubs.length ? (
            <>
              <div className="date-head">{t('Clubs')}</div>
              <div className="stack">
                {clubs.map((team) => (
                  <button key={team.id} type="button" className="card comp-row" onClick={() => show(team.leagueId, team.providerId)}>
                    <TeamCrest team={team} size="sm" />
                    <span className="comp-name">
                      {teamName(team)}
                      <span className="comp-country">{leagueShort(team.leagueId)}</span>
                    </span>
                    <span className="comp-go" aria-hidden="true">
                      ›
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
          {!directory ? <p className="disclaimer">{t('Looking through every league…')}</p> : null}
          {directory?.length === 0 ? <p className="disclaimer">{t('The full list of leagues needs a connection. Clubs saved on this phone can still be found.')}</p> : null}
          {directory?.length && !leagues.length && !clubs.length ? <p className="disclaimer">{t("No table found for “{words}”. Try the league's name, or its country.", { words: q })}</p> : null}
        </div>
      ) : (
        <>
          {Date.now() < Date.parse(CUP_ENDS) ? <WorldCupCard from={{ to: '/tables', name: t('Tables') }} /> : null}
          <div ref={row} className="league-chips table-chips" role="tablist" aria-label={t('Choose a table')}>
            {yours.map(button)}
            {yours.length ? <span className="chip-rule" aria-hidden="true" /> : null}
            {others.map(button)}
          </div>
          <div className="date-head">{leagueTitle(getLeague(league))}</div>
          <div className="tabs" role="tablist" aria-label={t('What to show')}>
            {VIEWS.map(({ id, label }) => (
              <button key={id} type="button" className="tab" role="tab" aria-selected={view === id} onClick={() => setView(id)}>
                {t(label)}
              </button>
            ))}
          </div>
          {view === 'table' ? <LeagueTableView key={league} leagueId={league} club={club} /> : <LeadersView leagueId={league} of={view} />}
        </>
      )}
    </div>
  )
}
