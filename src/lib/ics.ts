import { getLeague } from '../data/leagues'
import { getTeam } from '../data/teams'
import { accessFor, currentBook, destinationsForFixture } from '../data/watch'
import type { DestinationId, Fixture, WatchDestination } from '../domain/types'
import { shareFile } from '../native/external'
import { gameShareUrl } from './shareGame'
import { SITE_URL } from './site'
import { parseUtc } from './time'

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

const tongue = (d: Pick<WatchDestination, 'es' | 'fr'>) => (d.es ? ' (Spanish)' : d.fr ? ' (French)' : '')

/** Every sure outlet of a game, for a calendar that does not know which apps its owner has. */
function outletsLine(fixture: Fixture): string {
  const sure = destinationsForFixture(fixture, []).filter((d) => d.id !== 'unknown' && !d.some)
  const access = accessFor(fixture, [])
  if (access.state === 'unknown') return whereLine(fixture, [])
  if (access.state === 'pending') return `Watch: ${access.where}`
  return `Watch: ${[...new Set(sure.map((d) => d.shortName + tongue(d)))].slice(0, 4).join(', ')}`
}

/**
 * Just the channel. On the web this file travels through our server on its way to the phone, so it says nothing about
 * which apps the fan pays for.
 */
function whereLine(fixture: Fixture, subscribed: DestinationId[]): string {
  const access = accessFor(fixture, subscribed)
  if (access.state === 'unknown') return `Watch: ${currentBook().noListing.replace(/^N/, 'n')}`
  if (access.state === 'pending') return `Watch: ${access.where}`
  return `Watch: ${access.destination.shortName}${tongue(access.destination)}`
}

/** How a calendar that updates itself differs from a file that is added once. */
export interface LiveCalendar {
  /** The site's address, for the link in each entry. */
  site: string
  /** How often calendar apps should ask again. */
  everyHours: number
}

export function fixtureToVevent(fixture: Fixture, subscribed: DestinationId[], now = new Date(), live?: LiveCalendar): string {
  const home = getTeam(fixture.homeTeamId)?.name ?? fixture.homeTeamId
  const away = getTeam(fixture.awayTeamId)?.name ?? fixture.awayTeamId
  const league = getLeague(fixture.leagueId).shortName ?? fixture.leagueName
  const start = parseUtc(fixture.kickoffUtc)
  const link = live ? `${live.site}/game/${fixture.id}` : SITE_URL ? gameShareUrl(fixture) : ''
  const description = [
    live ? outletsLine(fixture) : whereLine(fixture, subscribed),
    live ? 'This calendar follows kickoff and channel changes by itself.' : 'Channels and kickoffs can change. Check before the game.',
    ...(link ? [link] : []),
  ].join('\n')
  const off = fixture.status === 'postponed' ? `${fixture.statusDetail ?? 'Postponed'}: ` : ''
  // The day is known before the hour: a whole-day entry, instead of a time that was never announced.
  const noTime = fixture.statusDetail === 'Time TBD'
  const lines = [
    'BEGIN:VEVENT',
    `UID:${fixture.id}@${UID_DOMAIN}`,
    `DTSTAMP:${stamp(now)}`,
    ...(noTime ? [`DTSTART;VALUE=DATE:${stamp(start).slice(0, 8)}`] : [`DTSTART:${stamp(start)}`, 'DURATION:PT2H']),
    `SUMMARY:${escapeIcs(`${off}${home} vs ${away} · ${league}${noTime ? ' · time to be confirmed' : ''}`)}`,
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
export function buildIcs(fixtures: Fixture[], subscribed: DestinationId[], name = 'My Week', now = new Date(), live?: LiveCalendar): string {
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

export function downloadIcs(filename: string, content: string): void {
  const name = filename.endsWith('.ics') ? filename : `${filename}.ics`
  void shareFile(name, content, 'text/calendar;charset=utf-8')
}
