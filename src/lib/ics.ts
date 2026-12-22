import { getTeam } from '../data/teams'
import { accessFor, destinationsForFixture, tongueOf } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { shareFile } from '../native/external'
import { isNative } from '../native/platform'
import { leagueShort, matchupOf } from './names'
import { gameShareUrl } from './shareGame'
import { notListed } from './shareWeek'
import { SITE_URL } from './site'
import { parseUtc } from './time'
import { said, t } from './words'

const PRODID = '-//Pitchside//Week//EN'
const UID_DOMAIN = 'pitchside.app'

function stamp(date: Date): string {
  return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

/** RFC 5545 text escaping: backslash, semicolon, comma, newline. */
export function escapeIcs(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

const bytes = new TextEncoder()

/** Fold lines longer than 75 bytes, as the calendar format requires, never through the middle of a letter. */
function fold(line: string): string {
  const out: string[] = []
  let part = ''
  let size = 0
  for (const letter of line) {
    const n = bytes.encode(letter).length
    if (size + n > 74) {
      out.push(part)
      part = ' '
      size = 1
    }
    part += letter
    size += n
  }
  out.push(part)
  return out.join('\r\n')
}

/**
 * Every sure outlet of a game, for a calendar that leaves the phone. One channel picked for this fan would give away
 * which apps they pay for.
 */
function outletsLine(fixture: Fixture): string {
  const sure = destinationsForFixture(fixture, []).filter((d) => d.id !== 'unknown' && !d.some)
  const access = accessFor(fixture, [])
  if (access.state === 'unknown') return whereLine(fixture, [])
  if (access.state === 'pending') return t('Watch: {channel}', { channel: access.where })
  return t('Watch: {channel}', { channel: [...new Set(sure.map((d) => d.shortName + tongueOf(d)))].slice(0, 4).join(', ') })
}

/** The one channel that suits this fan best, for a file that never leaves the phone. */
function whereLine(fixture: Fixture, subscribed: DestinationId[]): string {
  const access = accessFor(fixture, subscribed)
  if (access.state === 'unknown') return t('Watch: {channel}', { channel: notListed() })
  if (access.state === 'pending') return t('Watch: {channel}', { channel: access.where })
  return t('Watch: {channel}', { channel: access.destination.shortName + tongueOf(access.destination) })
}

/** How a calendar that updates itself differs from a file that is added once. */
export interface LiveCalendar {
  /** The site's address, for the link in each entry. */
  site: string
  /** How often calendar apps should ask again. */
  everyHours: number
}

/** `subscribed` is null for anything that passes through our server: it then names every outlet. */
export function fixtureToVevent(fixture: Fixture, subscribed: DestinationId[] | null, now = new Date(), live?: LiveCalendar): string {
  const matchup = matchupOf(getTeam(fixture.homeTeamId), getTeam(fixture.awayTeamId))
  const start = parseUtc(fixture.kickoffUtc)
  const link = live ? `${live.site}/game/${fixture.id}` : SITE_URL ? gameShareUrl(fixture) : ''
  const description = [
    subscribed ? whereLine(fixture, subscribed) : outletsLine(fixture),
    live ? t('This calendar follows kickoff and channel changes by itself.') : t('Channels and kickoffs can change. Check before the game.'),
    ...(link ? [link] : []),
  ].join('\n')
  const off = fixture.status === 'postponed' ? `${said(fixture.statusDetail ?? 'Postponed')}: ` : ''
  // The day is known before the hour: a whole-day entry, instead of a time that was never announced.
  const noTime = fixture.statusDetail === 'Time TBD'
  const lines = [
    'BEGIN:VEVENT',
    `UID:${fixture.id}@${UID_DOMAIN}`,
    `DTSTAMP:${stamp(now)}`,
    ...(noTime ? [`DTSTART;VALUE=DATE:${stamp(start).slice(0, 8)}`] : [`DTSTART:${stamp(start)}`, 'DURATION:PT2H']),
    `SUMMARY:${escapeIcs(`${off}${matchup} · ${leagueShort(fixture.leagueId)}${noTime ? ` · ${t('time to be confirmed')}` : ''}`)}`,
    ...(fixture.venue ? [`LOCATION:${escapeIcs(fixture.venue)}`] : []),
    `DESCRIPTION:${escapeIcs(description)}`,
    ...(link ? [`URL:${link}`] : []),
    'TRANSP:TRANSPARENT', // a game on TV does not make anyone "busy" at work
    'END:VEVENT',
  ]
  return lines.map(fold).join('\r\n')
}

/**
 * One calendar file for a set of games. UIDs are stable (the fixture id), so
 * re-importing after a kickoff moves updates the existing event in most calendar apps
 * instead of creating a duplicate.
 */
export function buildIcs(fixtures: Fixture[], subscribed: DestinationId[] | null, name = t('My Week'), now = new Date(), live?: LiveCalendar): string {
  const head = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${PRODID}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcs(name)}`,
    ...(live ? [`REFRESH-INTERVAL;VALUE=DURATION:PT${live.everyHours}H`, `X-PUBLISHED-TTL:PT${live.everyHours}H`] : []),
  ]
  const body = fixtures.map((f) => fixtureToVevent(f, subscribed, now, live))
  return [...head.map(fold), ...body, 'END:VCALENDAR', ''].join('\r\n')
}

/**
 * Hand the fan a file with these games. The phone app writes it on the phone. On the web it travels through our server
 * on its way there, so it must not hint at the fan's apps.
 */
export function downloadGames(filename: string, fixtures: Fixture[], subscribed: DestinationId[], name?: string): Promise<void> {
  return shareFile(`${filename}.ics`, buildIcs(fixtures, isNative() ? subscribed : null, name), 'text/calendar;charset=utf-8')
}
