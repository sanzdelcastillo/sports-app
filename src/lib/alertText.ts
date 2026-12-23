import { getTeam } from '../data/teams'
import { accessFor } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { leagueName, matchupOf } from './names'
import { formatKickoff, parseUtc, startOfDay } from './time'
import { t } from './words'

export const ALERT_LEAD_MINUTES = 15

/** Stable positive number per game, so scheduling it again replaces the alert instead of adding a second one. */
export function notificationId(fixtureId: string): number {
  let h = 0
  for (const ch of fixtureId) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return (h % 2_000_000_000) + 1
}

/** When a game's alert rings. */
export function alertTime(fixture: Fixture): Date {
  return new Date(parseUtc(fixture.kickoffUtc).getTime() - ALERT_LEAD_MINUTES * 60_000)
}

/** "On USA Network (on YouTube TV)". */
function whereWords(fixture: Fixture, subscribed: DestinationId[]): string {
  const access = accessFor(fixture, subscribed)
  return access.state === 'unknown' ? t('Check where to watch') : t('On {channel}', { channel: access.where })
}

/** What it says. Without the fan's apps (on the server, which must not know them) it names the game's channel. */
export function alertWords(fixture: Fixture, subscribed: DestinationId[]): { title: string; body: string; matchup: string; where: string } {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const where = whereWords(fixture, subscribed)
  return {
    title: t('{home} vs {away} in {minutes} min', { home: home?.shortName ?? t('Home'), away: away?.shortName ?? t('Away'), minutes: ALERT_LEAD_MINUTES }),
    body: `${leagueName(fixture.leagueId)}. ${where}.`,
    matchup: matchupOf(home, away),
    where,
  }
}

/* ---------- the evening before an early game ---------- */

/** A game that starts before this hour, on the fan's own clock, deserves a word the evening before. */
export const EARLY_BEFORE = 11
/** And that word comes at this hour. */
export const EVENING = 20
/** Above every number a game's own alert can have, so the two never meet. One a day, by the day of the games. */
const EVENING_NOTES = 2_000_000_100
const DAY_MS = 86_400_000

export interface EveningNote {
  id: number
  at: Date
  title: string
  body: string
  /** The first game of that morning: tapping the note opens it. */
  fixtureId: string
  /** The games it is about and when the first one starts. The iPhone compares it to know whether the note still holds. */
  about: string
}

/** How the note is worded, with {matchup}, {time} and {where} to fill in: the iPhone writes it by itself when a game has moved. */
export interface EveningWords {
  title: string
  titleMore: string
  one: string
  more: string
}

export function eveningWords(): EveningWords {
  return {
    title: t('Early game tomorrow'),
    titleMore: t('Early games tomorrow'),
    one: t('{time}: {matchup}. {where}.', { matchup: '{matchup}', time: '{time}', where: '{where}' }),
    more: t('Plus {n} more that morning.', { n: '{n}' }),
  }
}

/** One note for each morning with games before eleven, at eight the evening before. */
export function eveningNotes(fixtures: Fixture[], subscribed: DestinationId[], now = Date.now()): EveningNote[] {
  const mornings = new Map<string, Fixture[]>()
  for (const f of fixtures) {
    if (f.status !== 'scheduled' || f.statusDetail === 'Time TBD') continue
    const { dateKey, time24 } = formatKickoff(f.kickoffUtc)
    if (Number(time24.slice(0, 2)) < EARLY_BEFORE) mornings.set(dateKey, [...(mornings.get(dateKey) ?? []), f])
  }
  return [...mornings].flatMap(([day, games]) => {
    const number = Date.parse(`${day}T00:00:00Z`) / DAY_MS
    const eve = new Date((number - 1) * DAY_MS).toISOString().slice(0, 10)
    const at = new Date(startOfDay(eve).getTime() + EVENING * 3_600_000)
    if (at.getTime() <= now) return []
    const sorted = [...games].sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || a.id.localeCompare(b.id))
    const [first] = sorted
    const body = t('{time}: {matchup}. {where}.', { matchup: matchupOf(getTeam(first.homeTeamId), getTeam(first.awayTeamId)), time: formatKickoff(first.kickoffUtc).clock, where: whereWords(first, subscribed) })
    return [
      {
        id: EVENING_NOTES + number,
        at,
        title: sorted.length > 1 ? t('Early games tomorrow') : t('Early game tomorrow'),
        body: sorted.length > 1 ? `${body} ${t('Plus {n} more that morning.', { n: sorted.length - 1 })}` : body,
        fixtureId: first.id,
        about: `${sorted.map((f) => f.id).join('+')}@${parseUtc(first.kickoffUtc).toISOString()}`,
      },
    ]
  })
}
