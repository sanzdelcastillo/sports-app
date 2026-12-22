import { getTeam } from '../data/teams'
import { accessFor, currentBook, tongueOf } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { leagueName, matchupOf } from './names'
import { SITE_URL } from './site'
import { formatKickoff, zoneName } from './time'
import { said, t } from './words'

export interface ShareOptions {
  /** Add "(in your apps)" / "(free)" / "(needs X)" after each destination. */
  includeAccess: boolean
}

function accessSuffix(fixture: Fixture, subscribed: DestinationId[]): string {
  const access = accessFor(fixture, subscribed)
  if (access.state === 'owned') return ` (${t('in your apps')})`
  if (access.state === 'free') return ` (${t('free')})`
  if (access.state === 'missing') return ` (${t('not in your apps')})`
  return ''
}

/** "no U.S. listing yet", for after a colon. */
export function notListed(): string {
  const text = said(currentBook().noListing)
  return text.charAt(0).toLowerCase() + text.slice(1)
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
    return t('None of my teams plays in the next seven days.')
  }

  const first = formatKickoff(upcoming[0].kickoffUtc).monthDay
  const last = formatKickoff(upcoming[upcoming.length - 1].kickoffUtc).monthDay
  const range = first === last ? first : t('{first} to {last}|days', { first, last })

  const lines: string[] = [t('My games this week, {range} (kickoffs in {zone})', { range, zone: zoneName(now) }), '']

  let currentDay = ''
  for (const fixture of upcoming) {
    const kick = formatKickoff(fixture.kickoffUtc)
    if (kick.day !== currentDay) {
      if (currentDay) lines.push('')
      currentDay = kick.day
      lines.push(kick.day.toUpperCase())
    }
    // With "my apps" on, say how the sender reaches it; otherwise the channel anyone would be told, whoever sends it.
    const access = accessFor(fixture, options.includeAccess ? subscribed : [])
    const where =
      access.state === 'unknown'
        ? notListed()
        : access.state === 'pending'
          ? access.where
          : options.includeAccess
            ? access.where + accessSuffix(fixture, subscribed)
            : access.destination.shortName + tongueOf(access.destination)
    lines.push(`${kick.time} · ${matchupOf(getTeam(fixture.homeTeamId), getTeam(fixture.awayTeamId))} · ${leagueName(fixture.leagueId)}`)
    lines.push(`   ${t('Watch: {channel}', { channel: where })}`)
  }

  lines.push('', t('Channels can change, so check before kickoff.') + (SITE_URL ? ` ${t('Make your own list: {link}', { link: SITE_URL })}` : ''))
  return lines.join('\n')
}
