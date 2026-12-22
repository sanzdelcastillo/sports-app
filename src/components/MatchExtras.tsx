import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getLeague } from '../data/leagues'
import { getTeam, teamByProviderId } from '../data/teams'
import { isLightColor } from '../lib/color'
import { groupName, leagueName, leagueShort, sideName, teamName } from '../lib/names'
import { language, said, t, type Phrase } from '../lib/words'
import { useSpoilers } from '../lib/useSpoilers'
import type { Fixture, LeagueId, Team } from '../domain/types'
import { seasonLabel } from '../services/apiFootball'
import {
  eventDetail,
  fetchLineup,
  fetchMatchReport,
  fetchStandings,
  fetchTable,
  highlightSearch,
  placeOf,
  type MatchEvent,
  type MatchStat,
  type LeagueTable,
  type LineupPlayer,
  type MatchLineup,
  type PlaceKind,
  type StandingRow,
  type TeamLineup,
} from '../services/matchExtras'
import { openExternal } from '../native/external'
import { useAppState } from '../stores/AppState'
import { Covered } from './Covered'
import { TeamCrest } from './TeamCrest'

type Load<T> = { state: 'loading' } | { state: 'ready'; data: T | null } | { state: 'error'; busy: boolean }

/**
 * Load something about a game. Asks again when the score or status changes, and keeps showing what it has while it
 * does, so a refresh never blinks. `loader` must be the same function on every render.
 */
function useLoad<T>(fixture: Fixture, loader: (f: Fixture) => Promise<T | null>): [Load<T>, () => void] {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ id: string; loader: unknown; load: Load<T> } | null>(null)
  const game = useRef(fixture)
  useEffect(() => {
    game.current = fixture
  }, [fixture])
  const { id, status, homeScore, awayScore } = fixture
  useEffect(() => {
    let cancelled = false
    loader(game.current)
      .then((data) => {
        if (!cancelled) setResult({ id, loader, load: { state: 'ready', data } })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const busy = error instanceof Error && error.name === 'RateLimited'
        setResult((prev) => (prev && prev.id === id && prev.loader === loader && prev.load.state === 'ready' ? prev : { id, loader, load: { state: 'error', busy } }))
      })
    return () => {
      cancelled = true
    }
  }, [id, status, homeScore, awayScore, loader, attempt])
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return [result && result.id === id && result.loader === loader ? result.load : { state: 'loading' }, retry]
}

/** For a covered panel: nothing to load. One function for every render, or the panel would reload forever. */
const loadNothing = async () => null

function Busy({ retry }: { retry: () => void }) {
  return (
    <p className="disclaimer">
      {t('This is taking longer than usual.')}{' '}
      <button type="button" className="text-btn" onClick={retry}>
        {t('Try again')}
      </button>
    </p>
  )
}

/* ---------- Form ---------- */

const RESULT_WORD: Record<string, Phrase> = { W: 'won', D: 'drew', L: 'lost' }
const RESULT_LETTER: Record<string, Phrase> = { W: 'W|won', D: 'D|drew', L: 'L|lost' }

/** The last five results, oldest on the left, latest on the right. */
export function FormDots({ form, label }: { form: string; label?: string }) {
  if (!form) return null
  const last = form.slice(-5)
  const results = last.split('').map((r) => (RESULT_WORD[r] ? t(RESULT_WORD[r]) : r)).join(', ')
  const told = t('Last {n} games, latest last: {results}', { n: last.length, results })
  return (
    <span className="form-dots" role="img" aria-label={label ? `${label}. ${told}` : told}>
      {last.split('').map((r, i) => (
        <span key={i} className={`form-dot ${r}${i === last.length - 1 ? ' latest' : ''}`} aria-hidden="true">
          {RESULT_LETTER[r] ? t(RESULT_LETTER[r]) : r}
        </span>
      ))}
    </span>
  )
}

/* ---------- Table ---------- */

function rowFor(table: LeagueTable | null, team?: Team): StandingRow | undefined {
  if (!table || !team) return undefined
  return table.rows.find((r) => r.teamProviderId === team.providerId)
}

export function TablePanel({ fixture }: { fixture: Fixture }) {
  const spoilers = useSpoilers()
  const [shown, setShown] = useState(false)
  const covered = spoilers.game(fixture) && !shown
  const [load, retry] = useLoad(fixture, covered ? loadNothing : fetchTable)
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)

  if (covered) {
    return (
      <Covered
        title={t('The table is covered')}
        body={spoilers.hideScores ? t('Points and recent form can give results away, and you have scores hidden.') : t('You saved this game for later. The table can give the result away.')}
        action={t('Show the table')}
        onShow={() => setShown(true)}
      />
    )
  }
  if (load.state === 'loading') return <p className="disclaimer">{t('Loading the table…')}</p>
  if (load.state === 'error' && load.busy) return <Busy retry={retry} />
  if (load.state === 'error') return <p className="disclaimer">{t("The table didn't load. Check your connection and try again.")}</p>
  if (!load.data || load.data.rows.length === 0) return <p className="disclaimer">{t("This competition has no table, or its first games haven't been played yet.")}</p>
  const table = load.data
  const homeRow = rowFor(table, home)
  const awayRow = rowFor(table, away)
  const ids = new Set([home?.providerId, away?.providerId])
  // In a competition with groups, only the groups these two are in.
  const groups = new Set([homeRow?.group, awayRow?.group])
  const mine = table.rows.filter((r) => groups.has(r.group))
  const focus =
    mine.length <= 6
      ? mine
      : mine.filter((r) => ids.has(r.teamProviderId) || r.rank <= 3 || [homeRow, awayRow].some((x) => x && x.group === r.group && Math.abs(x.rank - r.rank) <= 1))

  return (
    <section>
      <div className="form-row">
        {[home, away].map((team, i) => {
          const row = i === 0 ? homeRow : awayRow
          return (
            <div key={team?.id ?? i} className="form-team">
              <TeamCrest team={team} size="sm" />
              <div>
                <div className="form-name">{team?.shortName}</div>
                {row ? (
                  <div className="form-meta">
                    {t('{place} · {points} pts · {played} played', { place: ordinal(row.rank), points: row.points, played: row.played })}
                  </div>
                ) : (
                  <div className="form-meta">{t('Not in this table')}</div>
                )}
                {row ? <FormDots form={row.form} label={teamName(team)} /> : null}
              </div>
            </div>
          )
        })}
      </div>
      <StandingsTable rows={focus} highlight={ids} season={table.season} gaps />
      <p className="source-note">
        {t('{season} season. Form reads left to right, latest game last. The table can take a few hours to catch up after the final whistle.', {
          season: seasonLabel(getLeague(table.leagueId), table.season),
        })}
      </p>
    </section>
  )
}

/** Crest for a table row: our catalogue if we know the club, else the feed's tiny badge. With Pictures off the name stands alone. */
function TableBadge({ row }: { row: StandingRow }) {
  const { showCrests } = useAppState()
  if (!showCrests) return null
  const known = teamByProviderId(row.teamProviderId)
  const src = known?.badgeUrl ?? row.badgeUrl
  if (!src) return <span className="table-badge empty" aria-hidden="true" />
  return <img className="table-badge" src={src} alt="" loading="lazy" width={20} height={20} />
}

function ordinal(n: number): string {
  if (language() === 'es') return `${n}.º`
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] ?? s[v] ?? s[0]}`
}

/* ---------- Lineups ---------- */

function PlayerPhoto({ player }: { player: LineupPlayer }) {
  const { showCrests } = useAppState()
  const [failed, setFailed] = useState(false)
  if (!showCrests || !player.cutoutUrl || failed) {
    return (
      <span className="player-photo fallback" aria-hidden="true">
        {player.number ?? '·'}
      </span>
    )
  }
  return (
    <img
      className="player-photo"
      src={player.cutoutUrl}
      alt=""
      loading="lazy"
      width={30}
      height={30}
      onError={() => setFailed(true)}
    />
  )
}

function PlayerLine({ player }: { player: LineupPlayer }) {
  return (
    <li className="player">
      <PlayerPhoto player={player} />
      <span className="player-num">{player.number ?? '–'}</span>
      <span className="player-name">{player.name}</span>
      <span className="player-slot">{player.slot === 'SUB' ? '' : t(player.slot)}</span>
    </li>
  )
}

/** The eleven on a pitch: one row per line of the formation, goalkeeper at the bottom, mirrored for the away side. */
function Pitch({ lineup, away, color }: { lineup: TeamLineup; away: boolean; color: string }) {
  const rows = new Map<number, LineupPlayer[]>()
  for (const p of lineup.starters) {
    if (!p.row) return null
    rows.set(p.row, [...(rows.get(p.row) ?? []), p])
  }
  const ordered = [...rows.entries()].sort((a, b) => (away ? a[0] - b[0] : b[0] - a[0]))
  return (
    <div className={`pitch${away ? ' away' : ''}`} aria-hidden="true">
      <div className="pitch-lines">
        <span className="pitch-box" />
        <span className="pitch-arc" />
      </div>
      {ordered.map(([row, players]) => (
        <div key={row} className="pitch-row">
          {players
            .sort((a, b) => (a.col ?? 0) - (b.col ?? 0))
            .map((p) => (
              <span key={p.id} className="pitch-player">
                <span className={`pitch-shirt${isLightColor(color) ? ' light' : ''}`} style={{ background: color }}>
                  {p.number ?? ''}
                </span>
                <span className="pitch-name">{p.name.split(' ').slice(-1)[0]}</span>
              </span>
            ))}
        </div>
      ))}
    </div>
  )
}

/** The club's own color where we know it. The rest play in black or white, since the stand-in green would vanish on the grass. */
function shirtColor(team: Team | undefined, away: boolean): string {
  const known = team && team.color.toUpperCase() !== '#17643F'
  return known ? team.color : away ? '#FBF8F0' : '#121813'
}

function SideLineup({ team, lineup, away }: { team?: Team; lineup: TeamLineup; away: boolean }) {
  const [showBench, setShowBench] = useState(false)
  const [asList, setAsList] = useState(false)
  const canDraw = lineup.starters.length === 11 && lineup.starters.every((p) => p.row)
  return (
    <div className="lineup-side">
      <div className="lineup-head">
        <TeamCrest team={team} size="sm" />
        <div>
          <div className="form-name">{teamName(team)}</div>
          <div className="form-meta">
            {lineup.shape ?? (lineup.starters.length < 11 ? t('{n} of 11 named so far', { n: lineup.starters.length }) : t('{n} named', { n: lineup.starters.length }))}
            {lineup.coach ? ` · ${lineup.coach}` : ''}
          </div>
        </div>
        {canDraw ? (
          <button type="button" className="text-btn tap lineup-view" onClick={() => setAsList((v) => !v)}>
            {asList ? t('Pitch') : t('List')}
          </button>
        ) : null}
      </div>
      {canDraw && !asList ? <Pitch lineup={lineup} away={away} color={shirtColor(team, away)} /> : null}
      {!canDraw || asList ? (
        <ol className="lineup-list">
          {lineup.starters.map((p) => (
            <PlayerLine key={p.id} player={p} />
          ))}
        </ol>
      ) : null}
      {lineup.bench.length > 0 ? (
        <>
          <button type="button" className="text-btn tap bench-toggle" onClick={() => setShowBench((v) => !v)} aria-expanded={showBench}>
            {showBench ? t('Hide bench') : t('Bench ({n})', { n: lineup.bench.length })}
          </button>
          {showBench ? (
            <ol className="lineup-list bench">
              {lineup.bench.map((p) => (
                <PlayerLine key={p.id} player={p} />
              ))}
            </ol>
          ) : null}
        </>
      ) : null}
    </div>
  )
}

export function LineupsPanel({ fixture }: { fixture: Fixture }) {
  const [load, retry] = useLoad(fixture, fetchLineup)
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)

  if (load.state === 'loading') return <p className="disclaimer">{t('Checking for lineups…')}</p>
  if (load.state === 'error' && load.busy) return <Busy retry={retry} />
  // The source sometimes answers early with two empty team sheets; that is "not announced", not "0 of 11".
  const empty = load.state === 'ready' && load.data ? load.data.home.starters.length === 0 && load.data.away.starters.length === 0 : false
  if (load.state === 'error' || !load.data || empty) {
    return (
      <p className="disclaimer">
        {fixture.status === 'scheduled'
          ? t('Not announced yet. Lineups usually appear about an hour before kickoff.')
          : t('No lineups were published for this game.')}
      </p>
    )
  }
  const data: MatchLineup = load.data
  return (
    <section>
      <div className="lineup-grid">
        <SideLineup team={home} lineup={data.home} away={false} />
        <SideLineup team={away} lineup={data.away} away />
      </div>
      <p className="source-note">
        {t('Formations are as published by the clubs. Smaller leagues may not have them.')}
      </p>
    </section>
  )
}

/* ---------- Highlights ---------- */

/** Highlights search for a finished game. Nothing while scores are hidden. */
export function HighlightLink({ fixture }: { fixture: Fixture }) {
  const masked = useSpoilers().game(fixture)
  if (fixture.status !== 'final' || masked) return null
  const { url } = highlightSearch(fixture)
  return (
    <a
      className="cta secondary wide highlight-link"
      href={url}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        event.preventDefault()
        void openExternal(url)
      }}
    >
      {t('Find highlights on YouTube')} ↗
    </a>
  )
}

/* ---------- Match: timeline + stats ---------- */

const EVENT_GLYPH: Record<MatchEvent['kind'], string> = {
  goal: '⚽',
  penalty: '⚽',
  'own-goal': '⚽',
  'missed-penalty': '✕',
  yellow: '▮',
  red: '▮',
  sub: '⇄',
  var: 'VAR',
  other: '•',
}

const EVENT_NAME: Record<MatchEvent['kind'], Phrase> = {
  goal: 'Goal',
  penalty: 'Penalty goal',
  'own-goal': 'Own goal',
  'missed-penalty': 'Missed penalty',
  yellow: 'Yellow card',
  red: 'Red card',
  sub: 'Substitution',
  var: 'Video review',
  other: 'Event',
}

function StatBar({ stat }: { stat: MatchStat }) {
  const total = stat.percent ? 100 : stat.home + stat.away
  const homePct = total > 0 ? Math.round((stat.home / total) * 100) : 50
  const fmt = (n: number) => (stat.percent ? `${n}%` : String(n))
  return (
    <div className="stat-row">
      <span className="stat-val">{fmt(stat.home)}</span>
      <span className="stat-mid">
        <span className="stat-label">{said(stat.label)}</span>
        <span className="stat-track" aria-hidden="true">
          <span className="stat-fill home" style={{ width: `${homePct}%` }} />
          <span className="stat-fill away" style={{ width: `${100 - homePct}%` }} />
        </span>
      </span>
      <span className="stat-val">{fmt(stat.away)}</span>
    </div>
  )
}

/**
 * What happened and how it's going: goals, cards, subs down a centre line, then the stat sheet.
 * Hidden while scores are hidden — every line here is a spoiler.
 */
export function MatchPanel({ fixture }: { fixture: Fixture }) {
  const { isSavedForLater, markWatched, reveal } = useAppState()
  const masked = useSpoilers().game(fixture)
  const [load, retry] = useLoad(fixture, masked ? loadNothing : fetchMatchReport)
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)

  // Live games: look again every minute, and at once when the score changes (useLoad does that).
  useEffect(() => {
    if (fixture.status !== 'live' || masked) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') retry()
    }, 60_000)
    return () => window.clearInterval(id)
  }, [fixture.status, masked, retry])

  if (masked) {
    const saved = isSavedForLater(fixture.id)
    return (
      <Covered
        title={t('This game is covered')}
        body={saved ? t('You saved it to watch later. The score, goals and stats stay covered until then.') : t('You have scores hidden. The goals, cards and stats would give this one away.')}
        action={saved ? t('Watched it. Show the score') : t('Show this game')}
        onShow={() => {
          if (saved) markWatched(fixture.id)
          reveal(fixture.id)
        }}
      />
    )
  }
  if (load.state === 'loading') return <p className="disclaimer">{t('Loading what happened…')}</p>
  if (load.state === 'error' && load.busy) return <Busy retry={retry} />
  if (load.state === 'error' || !load.data) return <p className="disclaimer">{t("Goals and stats didn't load. Check your connection and try again.")}</p>

  const { events, stats } = load.data
  const nothingYet = events.length === 0 && stats.length === 0

  return (
    <div className="card match-panel">
      {nothingYet ? (
        <p className="disclaimer">
          {fixture.status === 'live'
            ? t('Nothing to report yet. Goals, cards and substitutions appear here as they happen.')
            : t('There is no goal-by-goal record for this game. The big leagues have the most detail.')}
        </p>
      ) : null}

      {events.length > 0 ? (
        <>
          <div className="date-head">{t('Events')}</div>
          <ol className="timeline" aria-label={t('Events')}>
            {events.map((e, i) => (
              <li key={`${e.minute}-${e.player}-${i}`} className={`tl-row ${e.side} ${e.kind}`}>
                <span className="tl-side">
                  {e.side === 'home' ? (
                    <>
                      <span className="tl-player">{e.player}</span>
                      {eventDetail(e) ? <span className="tl-detail">{eventDetail(e)}</span> : null}
                    </>
                  ) : null}
                </span>
                <span className="tl-mid">
                  <span className={`tl-glyph ${e.kind}`} role="img" aria-label={t(EVENT_NAME[e.kind])}>
                    {EVENT_GLYPH[e.kind]}
                  </span>
                  <span className="tl-minute">{e.minute}'</span>
                </span>
                <span className="tl-side">
                  {e.side === 'away' ? (
                    <>
                      <span className="tl-player">{e.player}</span>
                      {eventDetail(e) ? <span className="tl-detail">{eventDetail(e)}</span> : null}
                    </>
                  ) : null}
                </span>
              </li>
            ))}
          </ol>
        </>
      ) : null}

      {stats.length > 0 ? (
        <>
          <div className="date-head">{t('Stats')}</div>
          <div className="stat-heads">
            <span>{home?.shortName ?? t('Home')}</span>
            <span>{away?.shortName ?? t('Away')}</span>
          </div>
          <div className="stats">
            {stats.map((st) => (
              <StatBar key={st.label} stat={st} />
            ))}
          </div>
        </>
      ) : null}
      {fixture.status === 'live' ? <p className="source-note">{t('Refreshes every minute, and as soon as the score changes.')}</p> : null}
    </div>
  )
}

/* ---------- Standings table (shared) ---------- */

/** What the colored edges mean, in the order they appear in the table. */
function PlaceKey({ rows }: { rows: StandingRow[] }) {
  const seen = new Map<string, PlaceKind>()
  for (const r of rows) {
    const place = placeOf(r.note)
    if (place && !seen.has(place.label)) seen.set(place.label, place.kind)
  }
  if (seen.size === 0) return null
  return (
    <ul className="place-key" aria-label={t('What the colors mean')}>
      {[...seen.entries()].map(([label, kind]) => (
        <li key={label}>
          <span className={`place-swatch ${kind}`} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  )
}

/**
 * A league table that fits a phone: played, won, drawn, lost, goal difference and points, with a colored edge for
 * places that lead somewhere. `form` swaps the middle columns for the last five results.
 */
export function StandingsTable({ rows, highlight, season, gaps = false, form = false }: { rows: StandingRow[]; highlight: Set<string | undefined>; season: string; gaps?: boolean; form?: boolean }) {
  const groups = new Map<string, StandingRow[]>()
  for (const r of rows) groups.set(r.group ?? '', [...(groups.get(r.group ?? '') ?? []), r])
  return (
    <>
      {[...groups.entries()].map(([group, list]) => (
        <div key={group || 'all'}>
          {group ? <div className="date-head">{groupName(group)}</div> : null}
          <table className={`standings${form ? ' with-form' : ''}`} aria-label={`${t('{season} table', { season })}${group ? ` ${groupName(group)}` : ''}`}>
            <thead>
              <tr>
                <th scope="col">
                  <abbr title={t('Position')}>#</abbr>
                </th>
                <th scope="col" className="left">
                  {t('Club')}
                </th>
                <th scope="col">
                  <abbr title={t('Games played')}>{t('P|played')}</abbr>
                </th>
                {form ? (
                  <th scope="col">{t('Last five')}</th>
                ) : (
                  <>
                    <th scope="col">
                      <abbr title={t('Won')}>{t('W|won')}</abbr>
                    </th>
                    <th scope="col">
                      <abbr title={t('Drawn')}>{t('D|drew')}</abbr>
                    </th>
                    <th scope="col">
                      <abbr title={t('Lost')}>{t('L|lost')}</abbr>
                    </th>
                    <th scope="col">
                      <abbr title={t('Goal difference')}>{t('GD')}</abbr>
                    </th>
                  </>
                )}
                <th scope="col">
                  <abbr title={t('Points')}>{t('Pts')}</abbr>
                </th>
              </tr>
            </thead>
            <tbody>
              {list.map((r, i) => {
                const gap = gaps && i > 0 && r.rank - list[i - 1].rank > 1
                const place = placeOf(r.note)
                const club = teamName(teamByProviderId(r.teamProviderId)) || sideName(r.team)
                return (
                  <tr key={r.teamProviderId} data-club={r.teamProviderId} className={[highlight.has(r.teamProviderId) ? 'is-us' : '', gap ? 'after-gap' : ''].filter(Boolean).join(' ') || undefined}>
                    <td className={place ? `rank place ${place.kind}` : 'rank'} title={place?.label}>
                      {r.rank}
                      {place ? <span className="sr-only">, {place.label}</span> : null}
                    </td>
                    <td className="left">
                      <span className="club-cell">
                        <TableBadge row={r} />
                        <span className="club-cell-name">{club}</span>
                      </span>
                    </td>
                    <td>{r.played}</td>
                    {form ? (
                      <td className="form-cell">
                        <FormDots form={r.form} label={club} />
                      </td>
                    ) : (
                      <>
                        <td>{r.won}</td>
                        <td>{r.drawn}</td>
                        <td>{r.lost}</td>
                        <td>{r.goalDiff > 0 ? `+${r.goalDiff}` : r.goalDiff}</td>
                      </>
                    )}
                    <td className="pts">{r.points}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ))}
      <PlaceKey rows={rows} />
    </>
  )
}

/** One competition's full table. Covered while it could give a result away. `club` is one to mark and bring into view. */
export function LeagueTableView({ leagueId, club = null }: { leagueId: LeagueId; club?: string | null }) {
  const { follows } = useAppState()
  const spoilers = useSpoilers()
  const [shownFor, setShownFor] = useState<LeagueId | null>(null)
  const [state, setState] = useState<{ league: LeagueId; table: LeagueTable | null; error?: boolean } | null>(null)
  const [form, setForm] = useState(false)
  const covered = spoilers.league(leagueId) && shownFor !== leagueId

  useEffect(() => {
    if (covered) return
    let cancelled = false
    fetchStandings(leagueId)
      .then((table) => {
        if (!cancelled) setState({ league: leagueId, table })
      })
      .catch(() => {
        if (!cancelled) setState({ league: leagueId, table: null, error: true })
      })
    return () => {
      cancelled = true
    }
  }, [leagueId, covered])

  const mine = useMemo(() => new Set(follows.map((id) => getTeam(id)?.providerId)), [follows])
  const marked = useMemo(() => (club ? new Set([...mine, club]) : mine), [mine, club])
  const league = getLeague(leagueId)

  const box = useRef<HTMLElement>(null)
  const drawn = !covered && state?.league === leagueId && Boolean(state.table)
  useEffect(() => {
    if (club && drawn) box.current?.querySelector(`tr[data-club="${club}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [club, drawn])

  if (covered) {
    return (
      <Covered
        title={t('The table is covered')}
        body={
          spoilers.hideScores
            ? t('Points and recent form can give results away, and you have scores hidden.')
            : t('You saved a {competition} game for later, and the table can give its result away.', { competition: leagueShort(league) })
        }
        action={t('Show the table')}
        onShow={() => setShownFor(leagueId)}
      />
    )
  }
  if (!state || state.league !== leagueId) return <p className="disclaimer">{t('Loading the table…')}</p>
  if (state.error) return <p className="disclaimer">{t("The table didn't load. Check your connection and try again.")}</p>
  const { table } = state
  if (!table || table.rows.length === 0) {
    return <p className="disclaimer">{t("{competition} has no table: either it is a knockout competition, or its first games haven't been played yet.", { competition: leagueName(league) })}</p>
  }
  const followsOne = table.rows.some((r) => mine.has(r.teamProviderId))
  return (
    <section ref={box} aria-label={t('{competition} table', { competition: leagueName(league) })}>
      <div className="view-toggle table-toggle" role="group" aria-label={t('What the table shows')}>
        <button type="button" className={`view-tab${form ? '' : ' on'}`} aria-pressed={!form} onClick={() => setForm(false)}>
          {t('Full table')}
        </button>
        <button type="button" className={`view-tab${form ? ' on' : ''}`} aria-pressed={form} onClick={() => setForm(true)}>
          {t('Last five')}
        </button>
      </div>
      <StandingsTable rows={table.rows} highlight={marked} season={table.season} form={form} />
      <p className="source-note">
        {[leagueName(league), t('{season} season', { season: seasonLabel(league, table.season) }), followsOne ? t('your clubs highlighted') : null].filter(Boolean).join(' · ')}.
        {form ? ` ${t('Latest game on the right.')}` : ''}
      </p>
    </section>
  )
}
