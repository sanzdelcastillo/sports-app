import { getTeam } from '../data/teams'
import { accessFor } from '../data/watch'
import type { Country } from '../data/rights'
import type { DestinationId, Fixture } from '../domain/types'
import { leagueShort, teamName } from '../lib/names'
import { formatKickoff, parseUtc } from '../lib/time'
import { language, t } from '../lib/words'
import type { LiveState } from '../server/goalNotes'
import { goalsAddress } from './goals'
import { aboutPhone, LiveScore, type LockAddress, type LockGame } from './liveScore'
import { platform } from './platform'

/**
 * A game's score on the lock screen. The phone draws it and runs its clock (ios/App/Widget/LiveScoreFace.swift); our
 * server sends each change to an address that Apple made for this one game (api/_watch.js).
 */
const SOON_MS = 60 * 60_000

/** Worth showing: it is on, or starts within the hour. */
export function fitsLockScreen(fixture: Fixture, now = Date.now()): boolean {
  const starts = parseUtc(fixture.kickoffUtc).getTime() - now
  return fixture.status === 'live' || (fixture.status === 'scheduled' && fixture.statusDetail !== 'Time TBD' && starts > 0 && starts < SOON_MS)
}

/** How the game stands right now, until the server takes over. */
export function stateNow(fixture: Fixture, hide: boolean, now = Date.now()): LiveState {
  if (fixture.status === 'scheduled') return { over: false, label: formatKickoff(fixture.kickoffUtc).clock }
  const score = hide ? {} : { h: fixture.homeScore ?? 0, a: fixture.awayScore ?? 0 }
  const period = fixture.livePeriod ?? ''
  if (fixture.status === 'live' && ['1H', '2H', 'ET', 'LIVE'].includes(period) && fixture.liveMinute !== undefined) {
    const heard = fixture.liveMinuteAt ? parseUtc(fixture.liveMinuteAt).getTime() : now
    return { over: false, ...score, from: Math.round(heard / 1000) - fixture.liveMinute * 60 }
  }
  const label = period === 'HT' ? t('Half-time') : period === 'P' ? t('Penalties') : period === 'BT' ? t('Break') : fixture.status === 'final' ? t('Full time') : t('Stopped')
  return { over: fixture.status === 'final', ...score, label }
}

export function lockGame(fixture: Fixture, subscribed: DestinationId[]): LockGame {
  const [home, away] = [getTeam(fixture.homeTeamId), getTeam(fixture.awayTeamId)]
  const access = accessFor(fixture, subscribed)
  return {
    game: fixture.id,
    home: teamName(home) || t('Home'),
    away: teamName(away) || t('Away'),
    homeShort: home?.shortName ?? '',
    awayShort: away?.shortName ?? '',
    colors: [home?.color ?? '', away?.color ?? ''],
    league: leagueShort(fixture.leagueId),
    channel: access.state === 'unknown' || access.either ? '' : access.destination.shortName,
    old: t('May be out of date'),
    hidden: t('Score hidden'),
  }
}

/** Remembered so that the server hears the fan's own choices when Apple changes an address later. */
let chosen: { hide: boolean; country: Country } = { hide: false, country: 'us' }

async function tellLock({ game, token }: LockAddress, end = false): Promise<void> {
  const { test } = await aboutPhone()
  await fetch(await goalsAddress(), {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ lock: { game, token, test, language: language(), ...chosen, ...(end ? { end: true } : {}) } }),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => undefined)
}

const addresses = new Map<string, string>()

/** Pass on every address Apple hands out, and say when the fan has swiped a game away. Once, when the app starts. */
export function followLockScreen(): void {
  if (platform() !== 'ios') return
  void LiveScore.addListener('address', (one) => {
    addresses.set(one.game, one.token)
    void tellLock(one)
  })
  void LiveScore.addListener('gone', ({ game }) => {
    const token = addresses.get(game)
    addresses.delete(game)
    if (token) void tellLock({ game, token }, true)
  })
}

export async function showOnLock(fixture: Fixture, subscribed: DestinationId[], hide: boolean, country: Country): Promise<boolean> {
  chosen = { hide, country }
  try {
    await LiveScore.show({ ...lockGame(fixture, subscribed), state: stateNow(fixture, hide) })
    return true
  } catch {
    return false
  }
}

export async function takeOffLock(game: string): Promise<void> {
  await LiveScore.hide({ game }).catch(() => undefined)
}
