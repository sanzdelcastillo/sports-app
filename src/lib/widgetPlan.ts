import { getTeam } from '../data/teams'
import { accessFor } from '../data/watch'
import type { DestinationId, Fixture } from '../domain/types'
import { leagueShort, teamName } from './names'
import { parseUtc } from './time'
import { locale, t } from './words'

/**
 * What the iPhone widget shows, written by the app because only the app knows the fan's teams, apps and language.
 * The other half is ios/App/Widget/WidgetPlan.swift, which must name the same things. Never a score.
 */
export interface WidgetPlan {
  /** For the dates: "es-MX". */
  locale: string
  /** The place whose time the fan picked. Missing when kickoffs follow the phone. */
  zone?: string
  /** Where the widget looks for moved kickoffs by itself. Missing while the fan follows nothing. */
  feed?: { url: string; whole: boolean }
  words: Record<'live' | 'today' | 'tomorrow' | 'next' | 'unset' | 'none' | 'pick' | 'versus', string>
  games: WidgetGame[]
}

export interface WidgetGame {
  id: string
  kickoff: string
  home: string
  away: string
  league: string
  /** "Peacock", "Peacock or USA Network", "Usually on ESPN+", or nothing while nobody has said. */
  channel: string
  /** On something the fan has, or free. */
  mine: boolean
  /** A color for each side, for the strip beside its name. */
  colors: [string, string]
}

/** One game. The server uses this too (/api/kickoffs), without the fan's apps, which it must not know. */
export function widgetGame(fixture: Fixture, subscribed: DestinationId[]): WidgetGame {
  const home = getTeam(fixture.homeTeamId)
  const away = getTeam(fixture.awayTeamId)
  const access = accessFor(fixture, subscribed)
  // "FS1 or FS2 (on Fubo)" is too long for a widget: the outlets are enough.
  const channel = access.state === 'unknown' ? '' : access.usual ? t('Usually on {service}', { service: access.destination.shortName }) : access.either ? access.where.replace(/ \(.*\)$/, '') : access.destination.shortName
  return {
    id: fixture.id,
    kickoff: fixture.kickoffUtc,
    home: teamName(home) || t('Home'),
    away: teamName(away) || t('Away'),
    league: leagueShort(fixture.leagueId),
    channel,
    mine: access.state === 'owned' || access.state === 'free',
    colors: [home?.color ?? '', away?.color ?? ''],
  }
}

const STILL_ON_MS = 3 * 60 * 60 * 1000
const MOST = 12

/** The week's games that are on or still to come. A game without an hour has nothing to show yet. */
export function widgetPlan(fixtures: Fixture[], subscribed: DestinationId[], feed: WidgetPlan['feed'] | null, zone: string | null, now = new Date()): WidgetPlan {
  const games = fixtures.filter(
    (f) => (f.status === 'scheduled' || f.status === 'live') && f.statusDetail !== 'Time TBD' && parseUtc(f.kickoffUtc).getTime() > now.getTime() - STILL_ON_MS,
  )
  return {
    locale: locale(),
    ...(zone ? { zone } : {}),
    ...(feed ? { feed } : {}),
    words: {
      live: t('Live now'),
      today: t('Today'),
      tomorrow: t('Tomorrow'),
      next: t('Your next games'),
      unset: t('Channel not set yet'),
      none: t('No games in the next two weeks'),
      pick: t('Pick your teams in Pitchside'),
      versus: t('vs'),
    },
    games: feed ? games.slice(0, MOST).map((f) => widgetGame(f, subscribed)) : [],
  }
}
