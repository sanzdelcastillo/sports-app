import type { Fixture } from '../domain/types'
import { MATCH_LENGTH_MS, overlapMs, parseUtc } from './time'
import { t } from './words'

const CLASH_MS = 30 * 60 * 1000

/** Several games on at once: the one we suggest watching live, and the rest to catch up on. */
export interface Clash {
  live: Fixture
  later: Fixture[]
  reason: string
}

function clash(a: Fixture, b: Fixture): boolean {
  const a0 = parseUtc(a.kickoffUtc).getTime()
  const b0 = parseUtc(b.kickoffUtc).getTime()
  return overlapMs(a0, a0 + MATCH_LENGTH_MS, b0, b0 + MATCH_LENGTH_MS) >= CLASH_MS
}

/**
 * Games still to come (or on now) that overlap by 30 minutes or more, as a plan: every game appears once, however many
 * are on together. Order of preference for the live one: a must-watch, then a game the fan can already reach, then the
 * earlier kickoff.
 */
export function findClashes(fixtures: Fixture[], canWatch: (f: Fixture) => boolean): Clash[] {
  let left = fixtures
    .filter((f) => f.status === 'scheduled' || f.status === 'live')
    .sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc))
  const found: Clash[] = []
  while (left.length) {
    const first = left[0]
    const together = left.filter((f) => f === first || clash(first, f))
    if (together.length === 1) {
      left = left.slice(1)
      continue
    }
    const worth = (f: Fixture) => (f.mustWatch ? 2 : 0) + (canWatch(f) ? 1 : 0)
    const live = together.reduce((best, f) => (worth(f) > worth(best) ? f : best))
    const later = left.filter((f) => f !== live && clash(live, f))
    const reason =
      live.mustWatch && !later.every((f) => f.mustWatch)
        ? t('Two of your teams')
        : canWatch(live) && !later.every(canWatch)
          ? t('In your apps')
          : t('Starts first')
    found.push({ live, later, reason })
    left = left.filter((f) => f !== live && !later.includes(f))
  }
  return found
}
