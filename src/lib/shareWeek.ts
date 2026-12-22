import { getTeam } from '../data/teams'
import { accessFor, currentBook } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { SITE_URL } from './site'
import { DEFAULT_TIME_ZONE, formatKickoff, zoneAbbr } from './time'

export interface ShareOptions {
  /** Add "(in your apps)" / "(free)" / "(needs X)" after each destination. */
  includeAccess: boolean
}

function longDate(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone: DEFAULT_TIME_ZONE,
    month: 'short',
    day: 'numeric',
  }).format(new Date(iso))
}

function accessSuffix(fixture: Fixture, subscribed: DestinationId[]): string {
  const access = accessFor(fixture, subscribed)
  if (access.state === 'owned') return ' (in your apps)'
  if (access.state === 'free') return ' (free)'
  if (access.state === 'missing') return ' (not in your apps)'
  return ''
}

/**
 * Builds the week as plain text: one block per day, one line per game,
 * kickoff in the sender's own time zone, then where to watch. Pastes cleanly into a text or email.
 */
export function buildWeekText(
  fixtures: Fixture[],
  subscribed: DestinationId[],
  options: ShareOptions,
  now = new Date(),
): string {
  const upcoming = fixtures
    .filter((f) => f.status !== 'final' && f.status !== 'postponed')
    .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc))

  if (upcoming.length === 0) {
    return 'None of my teams plays in the next seven days.'
  }

  const first = upcoming[0].kickoffUtc
  const last = upcoming[upcoming.length - 1].kickoffUtc
  const range = longDate(first) === longDate(last) ? longDate(first) : `${longDate(first)} to ${longDate(last)}`

  const lines: string[] = [`My games this week, ${range} (times in ${zoneAbbr(now)})`, '']

  let currentDay = ''
  for (const fixture of upcoming) {
    const kick = formatKickoff(fixture.kickoffUtc)
    if (kick.day !== currentDay) {
      if (currentDay) lines.push('')
      currentDay = kick.day
      lines.push(kick.day.toUpperCase())
    }
    const home = getTeam(fixture.homeTeamId)?.name ?? fixture.homeTeamId
    const away = getTeam(fixture.awayTeamId)?.name ?? fixture.awayTeamId
    const access = accessFor(fixture, subscribed)
    // With "my apps" on, say how the sender reaches it; otherwise just the channel, which is the same for everyone.
    const where =
      access.state === 'unknown'
        ? currentBook().noListing.replace(/^N/, 'n')
        : access.state === 'pending'
          ? access.where
          : options.includeAccess
            ? access.where + accessSuffix(fixture, subscribed)
            : access.destination.shortName + (access.destination.es ? ' (Spanish)' : access.destination.fr ? ' (French)' : '')
    lines.push(`${kick.time} · ${home} vs ${away} · ${fixture.leagueName}`)
    lines.push(`   Watch: ${where}`)
  }

  lines.push('', `Channels can change, so check before kickoff.${SITE_URL ? ` Make your own list: ${SITE_URL}` : ''}`)
  return lines.join('\n')
}
