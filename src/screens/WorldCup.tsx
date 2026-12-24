import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import type { CameFrom } from '../components/GameCard'
import { TeamCrest } from '../components/TeamCrest'
import { AccessChip } from '../components/WatchCta'
import { getLeague, leagueFollowId } from '../data/leagues'
import { getTeam } from '../data/teams'
import { CUP_CITIES, CUP_ENDS, CUP_GAMES, CUP_GROUPS, CUP_SIDES, CUP_STARTS, type CupGame } from '../data/womensWorldCup'
import { accessFor, placeName } from '../data/watch'
import type { Country } from '../data/rights'
import type { Fixture } from '../domain/types'
import { cupRows, cupTeam, cupTree, groupOf, roadFrom, rowSides, sideLabel, type CupRow } from '../lib/cup'
import { formatKickoff, zoneName } from '../lib/time'
import { useSpoilers } from '../lib/useSpoilers'
import { labelled, t, tn, type Phrase } from '../lib/words'
import { fetchLeagueFixtures } from '../services/apiFootball'
import { useAppState } from '../stores/AppState'

type View = 'groups' | 'schedule' | 'bracket'
const VIEWS: { id: View; label: Phrase }[] = [
  { id: 'groups', label: 'Groups' },
  { id: 'schedule', label: 'Schedule' },
  { id: 'bracket', label: 'Bracket' },
]
const HOME: Record<Country, string> = { us: 'USA', ca: 'CAN', mx: 'MEX' }
const DAY_MS = 86_400_000

const cityOf = (game: CupGame) => CUP_CITIES[game.city].city
const dayTime = (iso: string) => {
  const { day, clock } = formatKickoff(iso)
  return `${day}, ${clock}`
}

/** What the data source has of the tournament. The page is complete without it: it adds scores and pages of the games. */
function useCupFixtures(): Fixture[] {
  const [fixtures, setFixtures] = useState<Fixture[]>([])
  useEffect(() => {
    let here = true
    fetchLeagueFixtures(getLeague('wwc'), new Date(CUP_STARTS), new Date(CUP_ENDS))
      .then((found) => {
        if (here) setFixtures(found)
      })
      .catch(() => undefined)
    return () => {
      here = false
    }
  }, [])
  return fixtures
}

/** The Women's World Cup: groups, every kickoff on the fan's own clock, and the bracket. */
export function WorldCup() {
  const { country, subscribed, follows, toggleFollow } = useAppState()
  const state = useLocation().state as { from?: CameFrom } | null
  const [params, setParams] = useSearchParams()
  const [now] = useState(() => Date.now())
  const view = VIEWS.find((v) => v.id === params.get('view'))?.id ?? 'groups'
  const team = CUP_SIDES.get(params.get('team') ?? '')?.code ?? ''
  const set = (next: { view?: View; team?: string }) => {
    const v = next.view ?? view
    const chosen = next.team ?? team
    setParams({ ...(v === 'groups' ? {} : { view: v }), ...(chosen ? { team: chosen } : {}) }, { replace: true, state })
  }

  const fixtures = useCupFixtures()
  const rows = useMemo(() => cupRows(fixtures), [fixtures])
  const title = t("Women's World Cup 2027")
  const here: CameFrom = { to: `/world-cup${params.size ? `?${params}` : ''}`, name: title }

  const days = Math.ceil((Date.parse(CUP_STARTS) - now) / DAY_MS)
  const over = now > Date.parse(CUP_ENDS)
  const all = leagueFollowId('wwc')
  const following = follows.includes(all)
  // Any game of it will do: one service has them all.
  const sample: Fixture = { id: 'wwc', leagueId: 'wwc', leagueName: getLeague('wwc').name, kickoffUtc: CUP_STARTS, venue: '', homeTeamId: 'x', awayTeamId: 'y', homeScore: null, awayScore: null, status: 'scheduled' }
  const access = accessFor(sample, subscribed)

  const line = (row: CupRow, withGroup = false) => <GameLine key={row.game.n} row={row} from={here} team={team} withGroup={withGroup} />
  const mine = team ? rows.filter((r) => r.game.home === team || r.game.away === team) : []
  const group = team ? groupOf(team) : ''

  return (
    <div>
      <AppHeader />
      <BackLink from={state?.from ?? { to: '/tables', name: t('Tables') }} />
      <h1 className="page-title">{title}</h1>
      <p className="disclaimer">{t('Brazil, June 24 to July 25. Kickoffs in {zone}.', { zone: zoneName(new Date(CUP_STARTS)) })}</p>

      <section className="card cup-lead" aria-label={title}>
        {over ? null : days > 0 ? (
          <p className="bill-sum">
            <strong>{days}</strong>
            <span>{tn(days, 'day to go until {game}', 'days to go until {game}', { game: `${sideLabel('BRA')} ${t('vs')} ${sideLabel('NZL')}, ${dayTime(CUP_STARTS)}` })}</span>
          </p>
        ) : (
          <p className="cup-on">{t('It is on now.')}</p>
        )}
        <p>{access.state === 'unknown' ? t('In {place}, nobody has been named to show it yet.', { place: placeName() }) : t('In {place}, every game is on {service}.', { service: access.destination.shortName, place: placeName() })}</p>
        <div className="badges">{access.state === 'unknown' ? null : <AccessChip fixture={sample} subscribed={subscribed} />}</div>
        <button type="button" className={`cta wide${following ? ' secondary' : ''}`} aria-pressed={following} onClick={() => toggleFollow(all)}>
          {following ? t('You follow all of it') : t('Follow every game')}
        </button>
      </section>

      <label className="time-from">
        <span>{t('Your team')}</span>
        <span className="picker">
          <select value={team} onChange={(e) => set({ team: e.target.value })}>
            <option value="">{t('All 32 teams')}</option>
            {[...CUP_SIDES.keys()]
              .map((code) => ({ code, label: sideLabel(code) }))
              .sort((a, b) => a.label.localeCompare(b.label))
              .map(({ code, label }) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
          </select>
        </span>
      </label>

      {team ? (
        <section className="card cup-team">
          <div className="cup-team-head">
            <TeamCrest team={cupTeam(team)} size="sm" />
            <h2>{sideLabel(team)}</h2>
            <FollowTeam code={team} />
          </div>
          <ul className="cup-games">{mine.map((r) => line(r))}</ul>
          <h3>{t('And after the groups')}</h3>
          <ul className="cup-road">
            {roadFrom(group).map(({ place, game, rival }) => (
              <li key={place}>
                <strong>{place === 1 ? t('First in the group') : t('Second in the group')}</strong>
                <span>
                  {dayTime(game.kickoffUtc)}, {cityOf(game)}. {rival[0] === '1' ? t('Against the first in Group {group}.', { group: rival[1] }) : t('Against the second in Group {group}.', { group: rival[1] })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="view-toggle theme-toggle time-toggle" role="group" aria-label={t('What to show')}>
        {VIEWS.map((v) => (
          <button key={v.id} type="button" className={`view-tab${v.id === view ? ' on' : ''}`} aria-pressed={v.id === view} onClick={() => set({ view: v.id })}>
            {t(v.label)}
          </button>
        ))}
      </div>

      {view === 'groups' ? <Groups rows={rows} first={groupOf(team || HOME[country])} line={line} onPick={(code) => set({ team: code })} /> : null}
      {view === 'schedule' ? <Schedule rows={rows} line={line} /> : null}
      {view === 'bracket' ? <Bracket rows={rows} group={group} from={here} /> : null}

      <p className="lock-note">{t('Hours and cities from the schedule FIFA confirmed on December 11, 2026. Three places are decided in the play-offs of February 2027.')}</p>
    </div>
  )
}

function FollowTeam({ code }: { code: string }) {
  const { follows, toggleFollow } = useAppState()
  const team = cupTeam(code)
  if (!team) return null
  const on = follows.includes(team.id)
  return (
    <button type="button" className={`toggle${on ? ' on' : ''}`} aria-pressed={on} aria-label={on ? labelled(t('Following|state'), sideLabel(code)) : `${t('Follow')} ${sideLabel(code)}`} onClick={() => toggleFollow(team.id)}>
      {on ? t('Following|state') : t('Follow')}
    </button>
  )
}

/** One game in a list: when, who and where. It opens the game's own page once there is one. */
function GameLine({ row, from, team, withGroup }: { row: CupRow; from: CameFrom; team: string; withGroup: boolean }) {
  const spoilers = useSpoilers()
  const { game, fixture, kickoffUtc } = row
  const { day, clock } = formatKickoff(kickoffUtc)
  const sides = rowSides(row, getTeam)
  const played = fixture && (fixture.status === 'live' || fixture.status === 'final')
  const score = played && !spoilers.game(fixture) ? ` ${fixture.homeScore ?? 0}-${fixture.awayScore ?? 0} ` : ` ${t('vs')} `
  const inside = (
    <>
      <span className="cup-when">
        {day}, {clock}
      </span>
      <span className="cup-who">
        {sides.map((side, i) => (
          <span key={side.label}>
            {i ? score : ''}
            {side.team?.id === cupTeam(team)?.id && team ? <strong>{side.label}</strong> : side.label}
          </span>
        ))}
      </span>
      <span className="cup-where">
        {withGroup ? `${game.stage.length === 1 ? t('Group {group}', { group: game.stage }) : t('Game {n}', { n: game.n })} · ` : ''}
        {cityOf(game)}
      </span>
    </>
  )
  return <li>{fixture ? <Link to={`/game/${fixture.id}`} state={{ from }}>{inside}</Link> : <span className="cup-line">{inside}</span>}</li>
}

function Groups({ rows, first, line, onPick }: { rows: CupRow[]; first: string; line: (row: CupRow) => React.ReactNode; onPick: (code: string) => void }) {
  const letters = Object.keys(CUP_GROUPS)
  return (
    <>
      {[...letters].sort((a, b) => Number(b === first) - Number(a === first) || a.localeCompare(b)).map((letter) => (
        <section key={letter}>
          <h2 className="date-head">{t('Group {group}', { group: letter })}</h2>
          <div className="card cup-group">
            <div className="cup-sides">
              {CUP_GROUPS[letter].map((code) => (
                <button key={code} type="button" className="cup-side" onClick={() => onPick(code)}>
                  <TeamCrest team={cupTeam(code)} size="sm" />
                  <span>{sideLabel(code)}</span>
                </button>
              ))}
            </div>
            <details className="fold" open={letter === first}>
              <summary>{t('See the {n} games', { n: 6 })}</summary>
              <ul className="cup-games">{rows.filter((r) => r.game.stage === letter).sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc)).map((r) => line(r))}</ul>
            </details>
          </div>
        </section>
      ))}
    </>
  )
}

function Schedule({ rows, line }: { rows: CupRow[]; line: (row: CupRow, withGroup?: boolean) => React.ReactNode }) {
  const STAGES: Partial<Record<CupGame['stage'], Phrase>> = { R16: 'Round of 16', QF: 'Quarterfinals', SF: 'Semifinals', '3RD': 'Third place', FINAL: 'Final|round' }
  const sorted = [...rows].sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc))
  const parts: { name: string; rows: CupRow[] }[] = []
  for (const row of sorted) {
    const stage = STAGES[row.game.stage]
    const name = stage ? t(stage) : t('Groups')
    const last = parts.at(-1)
    if (last?.name === name) last.rows.push(row)
    else parts.push({ name, rows: [row] })
  }
  return (
    <>
      {parts.map((part) => (
        <section key={part.name}>
          <h2 className="date-head">{part.name}</h2>
          <div className="card">
            <ul className="cup-games">{part.rows.map((r) => line(r, true))}</ul>
          </div>
        </section>
      ))}
    </>
  )
}

/** The knockout rounds as a tree: two games on the left lead to the one on the right. */
function Bracket({ rows, group, from }: { rows: CupRow[]; group: string; from: CameFrom }) {
  const byNumber = new Map(rows.map((r) => [r.game.n, r]))
  const cell = (game: CupGame) => <Cell key={game.n} row={byNumber.get(game.n)!} group={group} from={from} />
  const last = (stage: CupGame['stage']) => CUP_GAMES.find((g) => g.stage === stage)!
  return (
    <>
      {cupTree().map(({ semi, quarters }, i) => (
        <section key={semi.n}>
          <h2 className="date-head">{i === 0 ? t('First half of the bracket') : t('Second half of the bracket')}</h2>
          {quarters.map(({ game, from: before }) => (
            <div key={game.n} className="cup-branch">
              <div className="cup-pair">{before.map(cell)}</div>
              <div className="cup-next">{cell(game)}</div>
            </div>
          ))}
          <p className="cup-round">{t('Semifinal')}</p>
          {cell(semi)}
        </section>
      ))}
      <h2 className="date-head">{t('Final|round')}</h2>
      {cell(last('FINAL'))}
      <p className="cup-round">{t('Third place')}</p>
      {cell(last('3RD'))}
    </>
  )
}

function Cell({ row, group, from }: { row: CupRow; group: string; from: CameFrom }) {
  const { game, fixture, kickoffUtc } = row
  const sides = rowSides(row, getTeam)
  const { monthDay, clock } = formatKickoff(kickoffUtc)
  const theirs = group !== '' && [game.home, game.away].some((code) => code === `1${group}` || code === `2${group}`)
  const inside = (
    <>
      <span className="cup-when">
        {t('Game {n}', { n: game.n })} · {monthDay}, {clock}
      </span>
      {sides.map((side) => (
        <span key={side.label} className="cup-slot">
          {side.label}
        </span>
      ))}
      <span className="cup-where">{cityOf(game)}</span>
    </>
  )
  const name = `cup-cell${theirs ? ' theirs' : ''}`
  return fixture ? <Link className={name} to={`/game/${fixture.id}`} state={{ from }}>{inside}</Link> : <div className={name}>{inside}</div>
}
