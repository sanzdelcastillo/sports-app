import { useState } from 'react'
import { getTeam } from '../data/teams'
import type { Fixture, Team } from '../domain/types'
import { leagueShort, teamName } from '../lib/names'
import { formatKickoff, longDay } from '../lib/time'
import { useLoad } from '../lib/useLoad'
import { t } from '../lib/words'
import { fetchAbsences, fetchMeetings, tally, type Absentee, type Meeting, type SideOut } from '../services/preview'
import { useAppState } from '../stores/AppState'
import { TeamCrest } from './TeamCrest'

/* ---------- who is out ---------- */

function Names({ title, players }: { title: string; players: Absentee[] }) {
  if (!players.length) return null
  return (
    <>
      <p className="out-title">{title}</p>
      <ul className="out-list">
        {players.map((p) => (
          <li key={p.id}>
            <strong>{p.name}</strong>
            {p.reason ? <span className="out-why">{p.reason}</span> : null}
          </li>
        ))}
      </ul>
    </>
  )
}

function OutSide({ team, side }: { team?: Team; side: SideOut }) {
  const sure = side.listed.filter((p) => !p.doubtful)
  const doubtful = side.listed.filter((p) => p.doubtful)
  const nobody = !side.listed.length && !side.missedLast.length
  return (
    <div className="out-side">
      <div className="out-team">
        <TeamCrest team={team} size="sm" />
        <span className="form-name">{teamName(team)}</span>
      </div>
      {nobody ? <p className="out-title">{t('Nobody on the list')}</p> : null}
      <Names title={t('Out')} players={sure} />
      <Names title={t('Doubtful')} players={doubtful} />
      <Names title={t('Missed the last game')} players={side.missedLast} />
    </div>
  )
}

/** Injured, suspended and doubtful players of both sides. */
export function WhoIsOut({ fixture }: { fixture: Fixture }) {
  const [load] = useLoad(fixture, fetchAbsences)
  if (load.state === 'loading') return <p className="disclaimer">{t('Checking who is out…')}</p>
  if (load.state === 'error' || !load.data) return <p className="disclaimer">{t("The list of injured players didn't load.")}</p>
  const { home, away } = load.data
  const anyone = [home, away].some((side) => side.listed.length || side.missedLast.length)
  if (!anyone) {
    return <p className="disclaimer">{fixture.status === 'scheduled' ? t('Nobody is on the list yet. Names come in the days before a game, and smaller competitions have no list.') : t('Nobody was on the list for this game.')}</p>
  }
  return (
    <>
      <div className="card out-sides">
        <OutSide team={getTeam(fixture.homeTeamId)} side={home} />
        <OutSide team={getTeam(fixture.awayTeamId)} side={away} />
      </div>
      {fixture.status === 'scheduled' ? <p className="source-note">{t('The list fills up in the days before the game.')}</p> : null}
    </>
  )
}

/* ---------- past meetings ---------- */

/** A result this recent may be of a game the fan still means to watch. */
const RECENT_MS = 30 * 24 * 60 * 60 * 1000
const FIRST = 5

function MeetingRow({ meeting, masked, onShow }: { meeting: Meeting; masked: boolean; onShow: () => void }) {
  const { game, onPens } = meeting
  const home = getTeam(game.homeTeamId)
  const away = getTeam(game.awayTeamId)
  const kick = formatKickoff(game.kickoffUtc)
  const winner = onPens === 'home' ? home : onPens === 'away' ? away : undefined
  const won = (game.homeScore ?? 0) - (game.awayScore ?? 0)
  return (
    <li className="meeting">
      <span className="mono-label">
        {longDay(kick.dateKey)} · {leagueShort(game.leagueId)}
      </span>
      <span className="meeting-line">
        <span className={`meeting-side${!masked && won > 0 ? ' won' : ''}`}>{teamName(home)}</span>
        {masked ? (
          <button type="button" className="meeting-score text-btn" onClick={onShow}>
            {t('Show')}
          </button>
        ) : (
          <span className="meeting-score">
            {game.homeScore}–{game.awayScore}
          </span>
        )}
        <span className={`meeting-side away${!masked && won < 0 ? ' won' : ''}`}>{teamName(away)}</span>
      </span>
      {winner && !masked ? <span className="meeting-pens">{t('{team} on penalties', { team: teamName(winner) })}</span> : null}
    </li>
  )
}

/** The last times these two played each other. */
export function PastMeetings({ fixture }: { fixture: Fixture }) {
  const { hideScores, watchLater } = useAppState()
  const [load] = useLoad(fixture, fetchMeetings)
  const [all, setAll] = useState(false)
  const [shown, setShown] = useState<string[]>([])
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  if (load.state === 'loading') return <p className="disclaimer">{t('Looking up past meetings…')}</p>
  if (load.state === 'error') return <p className="disclaimer">{t("Past meetings didn't load.")}</p>
  const meetings = load.data ?? []
  if (!meetings.length) return <p className="disclaimer">{t('We know of no earlier game between these two.')}</p>
  const masked = ({ game }: Meeting) =>
    !shown.includes(game.id) && (watchLater.includes(game.id) || (hideScores && Date.now() - new Date(game.kickoffUtc).getTime() < RECENT_MS))
  const open = meetings.filter((m) => !masked(m))
  const sum = tally(open, fixture.homeTeamId)
  const tiles: [string, number][] = [
    [teamName(home), sum.home],
    [t('Draws'), sum.draws],
    [teamName(away), sum.away],
  ]
  return (
    <>
      <div className="card">
        {open.length > 1 ? (
          <dl className="meet-tally" aria-label={t('Wins in the last {n} games', { n: open.length })}>
            {tiles.map(([label, n]) => (
              <div key={label}>
                <dd>{n}</dd>
                <dt>{label}</dt>
              </div>
            ))}
          </dl>
        ) : null}
        <ol className="meetings">
          {(all ? meetings : meetings.slice(0, FIRST)).map((m) => (
            <MeetingRow key={m.game.id} meeting={m} masked={masked(m)} onShow={() => setShown((prev) => [...prev, m.game.id])} />
          ))}
        </ol>
      </div>
      {meetings.length > FIRST && !all ? (
        <button type="button" className="text-btn tap" onClick={() => setAll(true)}>
          {t('Show {n} more', { n: meetings.length - FIRST })}
        </button>
      ) : null}
    </>
  )
}
