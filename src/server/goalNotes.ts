/**
 * What a phone is told while a game is on: the alert about a goal, a card, a break or the end, the word that the lineups
 * are out, and the score on the lock screen. In the fan's own language, and with where the game is on.
 */
import { getTeam } from '../data/teams'
import type { Fixture } from '../domain/types'
import { alertWords } from '../lib/alertText'
import { matchupOf, teamName } from '../lib/names'
import { t, tn } from '../lib/words'
import { mapFixture } from '../services/apiFootball'
import { attachBroadcasts, listingsNeeded, type ListingEvent } from '../services/broadcasts'
import { setFan, type Fan } from './calendar'
import type { News, PlayedRow, Side } from './goalWatch'

/** The switches a fan has. */
export const NOTE_KINDS = ['goals', 'cards', 'ends', 'lineups'] as const
export type NoteKind = (typeof NOTE_KINDS)[number]

/** Which switch each piece of news belongs to. */
export const SWITCH_OF: Record<News['kind'] | 'lineups', NoteKind> = { goal: 'goals', undone: 'goals', red: 'cards', break: 'ends', over: 'ends', lineups: 'lineups' }

export interface GoalNote {
  title: string
  body: string
  /** Notes with the same name replace each other: a goal that is taken back takes its alert with it. */
  name: string
  /** For how many seconds it is worth delivering to a phone that was off. */
  lasts: number
}

/** The game as the app knows it. */
export const gameOf = (row: PlayedRow): Fixture | null => mapFixture(row)

/** The one day of listings that names this game's channel. */
export const listingsOf = (game: Fixture) => listingsNeeded([game]).days

/** "On Peacock", as the kickoff alert says it. Without the fan's own apps, which the server must not know. */
function whereOf(game: Fixture, listings: Record<string, ListingEvent[]>): string {
  const [listed] = attachBroadcasts([game], listingsNeeded([game]).read(listings))
  return alertWords(listed ?? game, []).where
}

const namesOf = (game: Fixture) => ({ home: teamName(getTeam(game.homeTeamId)) || t('Home'), away: teamName(getTeam(game.awayTeamId)) || t('Away') })

/** "Arsenal 1–0 Man United". */
const scoreOf = (row: PlayedRow, names: Record<Side, string>) => `${names.home} ${row.goals.home ?? 0}–${row.goals.away ?? 0} ${names.away}`

const MINUTE = 60

/** The alert for one piece of news. */
export function goalNote({ kind, row, side = 'home', player, minute, how }: News, game: Fixture, fan: Fan, listings: Record<string, ListingEvent[]>): GoalNote {
  setFan(fan)
  const names = namesOf(game)
  const team = names[side]
  const score = scoreOf(row, names)
  const clock = minute ? `${minute}'` : ''
  const total = (row.goals.home ?? 0) + (row.goals.away ?? 0)
  switch (kind) {
    case 'goal': {
      const who = player
        ? how === 'own'
          ? t('Own goal by {player}, {minute}', { player, minute: clock })
          : how === 'penalty'
            ? t('{player}, {minute}, from the penalty spot', { player, minute: clock })
            : `${player}, ${clock}`
        : clock
      return { title: t('Goal for {team}', { team }), body: `${score}. ${who ? `${who.replace(/, $/, '')}. ` : ''}${whereOf(game, listings)}.`, name: `goal-${game.id}-${side}-${total}`, lasts: 20 * MINUTE }
    }
    case 'undone':
      return { title: t('No goal'), body: t('The goal for {team} does not count. {score}.', { team, score }), name: `goal-${game.id}-${side}-${total + 1}`, lasts: 20 * MINUTE }
    case 'red':
      return { title: t('Red card for {team}', { team }), body: `${player ? `${player}, ${clock}. ` : ''}${score}.`, name: `red-${game.id}-${side}-${minute ?? ''}`, lasts: 30 * MINUTE }
    case 'break':
      return { title: t('Half-time'), body: `${score}.`, name: `break-${game.id}`, lasts: 15 * MINUTE }
    case 'over': {
      const kicks = row.score?.penalty
      const shootout = row.fixture.status.short === 'PEN' && kicks?.home != null && kicks.away != null
      const winner = shootout && kicks.home! > kicks.away! ? names.home : names.away
      const more = shootout
        ? ` ${t('Penalties: {n}–{m} to {team}.', { n: Math.max(kicks.home!, kicks.away!), m: Math.min(kicks.home!, kicks.away!), team: winner })}`
        : row.fixture.status.short === 'AET'
          ? ` ${t('After extra time.')}`
          : ''
      return { title: t('Full time'), body: `${score}.${more}`, name: `over-${game.id}`, lasts: 6 * 60 * MINUTE }
    }
  }
}

/** The alert that both teams are named. */
export function lineupsNote(game: Fixture, fan: Fan, listings: Record<string, ListingEvent[]>, now = Date.now()): GoalNote {
  setFan(fan)
  const minutes = Math.max(1, Math.round((Date.parse(game.kickoffUtc) - now) / 60_000))
  const matchup = matchupOf(getTeam(game.homeTeamId), getTeam(game.awayTeamId))
  return {
    title: t('Lineups are out'),
    body: `${matchup}. ${tn(minutes, 'Kickoff in {n} minute.', 'Kickoff in {n} minutes.')} ${whereOf(game, listings)}.`,
    name: `lineups-${game.id}`,
    lasts: minutes * MINUTE,
  }
}

/**
 * The score on the lock screen, as ios/App/Widget/LiveScore.swift reads it. The clock is not sent every minute: the
 * phone runs it by itself from `from`, the moment at which it stood at nought.
 */
export interface LiveState {
  /** Missing where the fan hides scores. */
  h?: number
  a?: number
  /** Seconds since 1970. Missing while the clock stands. */
  from?: number
  /** What stands in place of the clock: "Half-time". */
  label?: string
  /** "Saka 23'". Missing where the fan hides scores. */
  last?: string
  over: boolean
}

const CLOCK_RUNS = new Set(['1H', '2H', 'ET', 'LIVE'])

export function liveState(row: PlayedRow, fan: Fan, hide: boolean, now = Date.now()): LiveState {
  setFan(fan)
  const { short, elapsed, extra } = row.fixture.status
  const over = ['FT', 'AET', 'PEN', 'ABD', 'AWD', 'WO', 'CANC', 'PST'].includes(short)
  const state: LiveState = { over }
  if (!hide) {
    state.h = row.goals.home ?? 0
    state.a = row.goals.away ?? 0
    const goals = (row.events ?? []).filter((e) => e.type === 'Goal' && !/missed/i.test(e.detail ?? '') && !/shoot/i.test(e.comments ?? ''))
    const last = goals[goals.length - 1]
    if (last?.player?.name && last.time.elapsed != null) state.last = `${last.player.name} ${last.time.elapsed}${last.time.extra ? `+${last.time.extra}` : ''}'`
  }
  if (CLOCK_RUNS.has(short) && elapsed != null) {
    const { first, second } = row.fixture.periods ?? { first: null, second: null }
    const began = short === '1H' && first ? first : short === '2H' && second ? second - 45 * 60 : null
    const heard = Math.floor(now / 1000) - (elapsed + (extra ?? 0)) * 60
    // The source's own moment, unless it is plainly wrong: some leagues are written down late.
    state.from = began && Math.abs(began - heard) < 4 * 60 ? began : heard
  } else {
    state.label = short === 'HT' || short === 'BT' ? t(short === 'HT' ? 'Half-time' : 'Break') : short === 'P' ? t('Penalties') : over ? t(['FT', 'AET', 'PEN'].includes(short) ? 'Full time' : 'Stopped') : t('Stopped')
  }
  return state
}
