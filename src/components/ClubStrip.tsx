import { Link } from 'react-router-dom'
import { getLeague, leagueFollowId, leagueIdFromFollow } from '../data/leagues'
import { getTeam, shortLabel } from '../data/teams'
import { accessFor } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { inkOn } from '../lib/color'
import { involvesTeam } from '../lib/status'
import { count } from '../lib/text'
import { currentZone, dayLabel, formatKickoff } from '../lib/time'
import { TeamCrest } from './TeamCrest'

function shortDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: currentZone() }).format(new Date(iso))
}

/** One tile per club and competition you follow: its next game, this week or whenever it is, and whether you can watch. */
export function ClubStrip({
  follows,
  fixtures,
  subscribed,
  later,
}: {
  follows: string[]
  fixtures: Fixture[]
  subscribed: DestinationId[]
  /** Next games beyond this week, by follow id: null when none is scheduled, missing while we look. */
  later: Record<string, Fixture | null>
}) {
  const upcoming = fixtures.filter((f) => f.status !== 'final' && f.status !== 'postponed').sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc))
  const nextFor = (id: string) => upcoming.find((f) => involvesTeam(f, id))
  // Whoever plays soonest comes first; clubs before whole competitions.
  const soonest = (a: string, b: string) => {
    const when = (id: string) => nextFor(id)?.kickoffUtc ?? later[id]?.kickoffUtc ?? '9999'
    return when(a).localeCompare(when(b))
  }
  const clubs = follows.filter((id) => !leagueIdFromFollow(id)).sort(soonest)
  const followedLeagues = follows
    .filter((id) => leagueIdFromFollow(id))
    .sort(soonest)
    .map((id) => leagueIdFromFollow(id)!)
  const whenLater = (id: string) => (later[id] ? `Next ${shortDate(later[id].kickoffUtc)}` : id in later ? 'No date yet' : 'No game')

  return (
    <div className="club-strip" role="list" aria-label="Next game for everything you follow">
      {clubs.map((teamId) => {
        const team = getTeam(teamId)
        if (!team) return null
        const next = nextFor(teamId)
        if (!next) {
          return (
            <div key={teamId} className="club-tile idle" role="listitem">
              <TeamCrest team={team} size="sm" />
              <span className="club-abbr">{shortLabel(team)}</span>
              <span className="club-when">{whenLater(teamId)}</span>
            </div>
          )
        }
        const kick = formatKickoff(next.kickoffUtc)
        const opponent = getTeam(next.homeTeamId === teamId ? next.awayTeamId : next.homeTeamId)
        const away = next.awayTeamId === teamId
        const access = accessFor(next, subscribed)
        return (
          <Link key={teamId} to={`/game/${next.id}`} className="club-tile" role="listitem">
            <span className={`club-dot ${access.state}`} aria-hidden="true" />
            <TeamCrest team={team} size="sm" />
            <span className="club-abbr">{shortLabel(team)}</span>
            <span className="club-when">
              {next.status === 'live' ? 'Live now' : `${dayLabel(next.kickoffUtc) === 'Today' ? 'Today' : kick.weekday} ${kick.clock}`}
            </span>
            <span className="club-opp">
              {away ? '@' : 'v'} {opponent?.shortName ?? '—'}
            </span>
          </Link>
        )
      })}
      {followedLeagues.map((leagueId) => {
        const league = getLeague(leagueId)
        const thisWeek = upcoming.filter((f) => f.leagueId === leagueId)
        const inWeek = thisWeek.length > 0
        const body = (
          <>
            <span className="comp-badge" style={{ background: league.accent, color: inkOn(league.accent) }} aria-hidden="true">
              {(league.code ?? league.shortName.slice(0, 3)).toUpperCase()}
            </span>
            <span className="club-abbr">{league.shortName}</span>
            <span className="club-when">
              {inWeek ? count(thisWeek.length, 'game') : whenLater(leagueFollowId(leagueId))}
            </span>
          </>
        )
        return inWeek ? (
          <Link key={leagueId} to={`/game/${thisWeek[0].id}`} className="club-tile" role="listitem">
            {body}
          </Link>
        ) : (
          <div key={leagueId} className="club-tile idle" role="listitem">
            {body}
          </div>
        )
      })}
    </div>
  )
}
