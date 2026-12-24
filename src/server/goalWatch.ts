/**
 * The lookout behind goal alerts: it compares two looks at the games in play and says what happened in between.
 * Nothing here knows who follows what, or how a phone is reached (src/server/goalNotes.ts and api/goals.js do).
 */
import type { AfFixture } from '../services/apiFootball'

/** A game the way the source lists it while it is played: with what has happened so far. */
export interface PlayedRow extends AfFixture {
  events?: PlayedEvent[] | null
}

export interface PlayedEvent {
  time: { elapsed: number | null; extra?: number | null }
  team: { id: number | null }
  player: { name: string | null }
  type: string | null
  detail: string | null
  comments?: string | null
}

export type Side = 'home' | 'away'

/** What the lookout keeps of one game between two looks. Short names: it is written down every quarter of a minute. */
export interface Seen {
  /** The source's word for where the game stands: "1H", "HT", "FT"… */
  s: string
  /** Goals and red cards that have been told, home and away. */
  g: [number, number]
  r: [number, number]
  /** Since when a goal has been waiting for the name of its scorer. */
  w?: number
  /** Half-time has been told. */
  b?: true
  /** When it was last in the source's list of games in play. */
  on: number
}

export interface News {
  kind: 'goal' | 'undone' | 'red' | 'break' | 'over'
  row: PlayedRow
  /** Whose goal or whose card. */
  side?: Side
  player?: string
  /** "23", "45+2". */
  minute?: string
  how?: 'penalty' | 'own'
}

/** How long a goal may wait for the name of its scorer: the source often sends the score first. */
const NAME_WAIT_MS = 25_000
/** After this long without a look the lookout has been asleep, and what it finds is no longer news. */
export const ASLEEP_MS = 5 * 60_000
/** A finished game is remembered this long, so that a source that wavers does not end it twice. */
const REMEMBER_MS = 6 * 3_600_000
/** A game that turns up later than this has been on for a while: the source covers some only from half-way. */
const NEW_UNTIL_MINUTE = 10

const PLAYING = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'INT', 'SUSP', 'LIVE'])
const FINISHED = new Set(['FT', 'AET', 'PEN'])
const SIDES: Side[] = ['home', 'away']

/** A kick in a shoot-out is written down like a goal, and is none. */
const isGoal = (e: PlayedEvent) => e.type === 'Goal' && !/missed/i.test(e.detail ?? '') && !/shoot/i.test(e.comments ?? '')
const isRed = (e: PlayedEvent) => e.type === 'Card' && /red card|second yellow/i.test(e.detail ?? '')

const of = (row: PlayedRow, side: Side, what: (e: PlayedEvent) => boolean) => (row.events ?? []).filter((e) => e.team?.id === row.teams[side].id && what(e))

const minuteOf = (e: PlayedEvent | undefined) => (e?.time?.elapsed == null ? undefined : `${e.time.elapsed}${e.time.extra ? `+${e.time.extra}` : ''}`)

const howOf = (e: PlayedEvent | undefined): News['how'] => (/own/i.test(e?.detail ?? '') ? 'own' : /penalty/i.test(e?.detail ?? '') ? 'penalty' : undefined)

/** The two halves of a game before anything has happened in it. */
const fresh = (on: number): Seen => ({ s: 'NS', g: [0, 0], r: [0, 0], on })

/** What a game looks like now, with nothing to tell about it. */
const asItIs = (row: PlayedRow, on: number): Seen => ({
  s: row.fixture.status.short,
  g: [row.goals.home ?? 0, row.goals.away ?? 0],
  r: [of(row, 'home', isRed).length, of(row, 'away', isRed).length],
  on,
})

export interface Look {
  seen: Record<string, Seen>
  news: News[]
}

/**
 * One look. `rows` are the games in play, and those that have just left that list with their final word. `lastLook` is
 * when the lookout last looked: a game it has never seen then began a moment ago; after a long sleep it did not, and
 * nobody wants an hour-old goal.
 */
export function look(before: Record<string, Seen>, rows: PlayedRow[], now: number, lastLook: number | null): Look {
  const awake = lastLook !== null && now - lastLook < ASLEEP_MS
  const seen: Record<string, Seen> = {}
  for (const [id, was] of Object.entries(before)) if (now - was.on < REMEMBER_MS) seen[id] = was
  const news: News[] = []

  for (const row of rows) {
    const id = String(row.fixture.id)
    const status = row.fixture.status.short
    const playing = PLAYING.has(status)
    const finished = FINISHED.has(status)
    const known = seen[id]
    if (!playing && !finished) {
      // Called off half-way. Should it go on after all, the score so far is not news.
      if (known) seen[id] = { ...known, s: status, on: now }
      continue
    }
    if (!awake || (!known && (!playing || (row.fixture.status.elapsed ?? 0) > NEW_UNTIL_MINUTE))) {
      seen[id] = asItIs(row, now)
      continue
    }
    const was = known ?? fresh(now)
    if (FINISHED.has(was.s)) continue // it was told, whatever the source says later
    const is: Seen = { s: status, g: [...was.g], r: [...was.r], on: now, ...(was.b ? { b: true } : {}) }

    SIDES.forEach((side, i) => {
      const goals = row.goals[side] ?? was.g[i]
      if (goals < was.g[i]) {
        news.push({ kind: 'undone', row, side, minute: row.fixture.status.elapsed ? String(row.fixture.status.elapsed) : undefined })
        is.g[i] = goals
        return
      }
      if (goals > was.g[i]) {
        const named = of(row, side, isGoal)
        const waited = was.w ? now - was.w : 0
        // One more look for the name, unless the game is over or has gone on without it.
        if (named.length < goals && waited < NAME_WAIT_MS && playing) {
          is.w = was.w ?? now
          return
        }
        const last = named.length >= goals ? named[named.length - 1] : undefined
        news.push({ kind: 'goal', row, side, player: last?.player?.name ?? undefined, minute: minuteOf(last) ?? (row.fixture.status.elapsed ? String(row.fixture.status.elapsed) : undefined), how: howOf(last) })
        is.g[i] = goals
      }
      const reds = of(row, side, isRed)
      if (reds.length > was.r[i]) {
        const last = reds[reds.length - 1]
        news.push({ kind: 'red', row, side, player: last.player?.name ?? undefined, minute: minuteOf(last) })
      }
      is.r[i] = Math.max(was.r[i], reds.length)
    })

    if (status === 'HT' && !was.b) {
      news.push({ kind: 'break', row })
      is.b = true
    }
    if (finished) news.push({ kind: 'over', row })
    seen[id] = is
  }
  return { seen, news }
}

/** Games that were in play at the last look and are no longer in the source's list: over, or stopped. Ask for their final word. */
export function gone(before: Record<string, Seen>, rows: PlayedRow[]): string[] {
  const listed = new Set(rows.map((r) => String(r.fixture.id)))
  return Object.entries(before)
    .filter(([id, was]) => PLAYING.has(was.s) && !listed.has(id))
    .map(([id]) => id)
}
