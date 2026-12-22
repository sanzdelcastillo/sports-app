import type { Fixture } from '../domain/types'
import type { MatchEvent, MatchReport } from '../services/matchExtras'

/** Sit down for it, enjoy it, or leave it at the highlights. */
export type Worth = 'must' | 'good' | 'recap'

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))

/** The goals in order, each for the side that got it, or nothing when they do not add up to the final score. */
function goalsOf(events: MatchEvent[], home: number, away: number): { minute: number; side: 'home' | 'away' }[] {
  const scored = events.filter((e) => e.kind === 'goal' || e.kind === 'penalty' || e.kind === 'own-goal')
  // Sources do not agree on whose name goes on an own goal, so take the reading that gives the final score.
  for (const flip of [false, true]) {
    const goals = scored.map((e) => ({ minute: e.minute, side: e.kind === 'own-goal' && flip ? (e.side === 'home' ? ('away' as const) : ('home' as const)) : e.side }))
    if (goals.filter((g) => g.side === 'home').length === home && goals.filter((g) => g.side === 'away').length === away) return goals
  }
  return []
}

/**
 * Is a finished game worth a fan's evening? Counted from its goals, how close it was, what changed late, and the
 * chances. The answer is one of three, so nothing about the score can be read out of it.
 */
export function worthOf(fixture: Pick<Fixture, 'homeScore' | 'awayScore' | 'statusDetail'>, report: Pick<MatchReport, 'events' | 'stats'> | null): Worth {
  const home = fixture.homeScore ?? 0
  const away = fixture.awayScore ?? 0
  const events = report?.events ?? []
  const margin = Math.abs(home - away)
  let points = Math.min(home + away, 7)
  if (home + away > 0) points += margin === 0 ? 1.5 : margin === 1 ? 1 : margin >= 3 ? -1.5 : 0

  let lead = 0
  let leader = 0
  let deepest = 0 // the furthest anyone was behind, and whether they still got something out of it
  let behind = 0
  let late = 0
  for (const goal of goalsOf(events, home, away)) {
    const before = lead
    lead += goal.side === 'home' ? 1 : -1
    if (before !== 0 && lead === 0) points += 0.7
    if (lead !== 0 && leader !== 0 && Math.sign(lead) !== leader) points += 1.5
    if (lead !== 0) leader = Math.sign(lead)
    if (goal.minute >= 85 && (before === 0 || lead === 0)) late += 1
    if (Math.abs(lead) > deepest) {
      deepest = Math.abs(lead)
      behind = -Math.sign(lead)
    }
  }
  points += Math.min(late, 2) * 1.5
  if (deepest >= 2 && Math.sign(home - away) !== -behind) points += 2

  const many = (kind: MatchEvent['kind']) => events.filter((e) => e.kind === kind).length
  points += Math.min(many('red'), 2) * 0.5 + Math.min(many('missed-penalty'), 2) * 0.5
  if (fixture.statusDetail === 'AET') points += 1
  if (fixture.statusDetail === 'Pens') points += 2.5

  const both = (label: string) => {
    const row = report?.stats.find((s) => s.label === label)
    return row ? row.home + row.away : null
  }
  const shots = both('Shots')
  const xg = both('Expected goals (xG)')
  if (shots !== null) points += clamp((shots - 25) / 10, -0.5, 1.5)
  if (xg !== null) points += clamp((xg - 2.7) * 0.5, -0.5, 1.5)

  return points >= 7.5 ? 'must' : points >= 4 ? 'good' : 'recap'
}
