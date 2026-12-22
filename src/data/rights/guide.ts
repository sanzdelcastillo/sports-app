import type { DestinationId, LeagueId } from '../../domain/types'
import type { RightsBook, Route } from './types'

/**
 * "Who shows what": one country's list in the order a fan reads it. It is the same list the rest of the app works out
 * channels from, so the two can never disagree. A competition nobody could be named for is left out.
 */
export const GUIDE: { group: 'Leagues' | 'Cups' | "Women's soccer" | 'National teams'; ids: LeagueId[] }[] = [
  { group: 'Leagues', ids: ['epl', 'laliga', 'seriea', 'bundesliga', 'ligue1', 'mls', 'ligamx', 'championship', 'eredivisie', 'primeira', 'spfl', 'superlig', 'saudipro', 'brasileirao', 'argprimera', 'canpl', 'uslc', 'l909'] },
  { group: 'Cups', ids: ['ucl', 'uel', 'uecl', 'facup', 'eflcup', 'copadelrey', 'coppaitalia', 'dfbpokal', 'concacafcc', 'leaguescup', 'libertadores', 'sudamericana', 'usopencup', 'uefasupercup', 'supercopa', 'supercoppa', 'communityshield'] },
  { group: "Women's soccer", ids: ['nwsl', 'wwc', 'uwcl', 'wsl', 'femenil', 'wusl', 'nsl', 'ligaf', 'wcc'] },
  { group: 'National teams', ids: ['uefanations', 'concacafnations', 'goldcup', 'euros', 'copaamerica'] },
]

/** On the list for the games they had, and left out here until someone holds the rights to the next edition. */
export const OVER_FOR_NOW: LeagueId[] = ['worldcup', 'clubworldcup', 'wcquefa', 'wcqconcacaf', 'wcqconmebol']

export interface Shown {
  /** Which part of the competition this is about, when the home clubs decide. Empty clubs: every other club. */
  clubs?: string[]
  /** For friendlies. */
  label?: string
  /** All of its games, each on every one of these. */
  all: DestinationId[]
  /** Its games are divided between these. */
  either: DestinationId[]
  /** Some of its games. */
  some: DestinationId[]
  /** Nobody has all of it: each game names its own channel. */
  varies: boolean
}

export interface GuideRow {
  league?: LeagueId
  lines: Shown[]
}

const read = (routes: Route[]): Omit<Shown, 'clubs' | 'label'> => ({
  all: routes.filter((r) => !r.some && !r.split).map((r) => r.id),
  either: routes.filter((r) => r.split).map((r) => r.id),
  some: routes.filter((r) => r.some).map((r) => r.id),
  varies: false,
})

/** The rows of one group for one country. */
export function guideRows(book: RightsBook, group: (typeof GUIDE)[number]): GuideRow[] {
  const rows: GuideRow[] = []
  for (const league of group.ids) {
    const clubs = book.byClub[league]
    const routes = book.map[league]
    if (clubs) rows.push({ league, lines: clubs.map((c) => ({ clubs: c.clubs, ...read(c.routes) })) })
    else if (routes?.length) rows.push({ league, lines: [read(routes)] })
    else if (book.perGame && book.alsoShown.includes(league)) rows.push({ league, lines: [{ all: [], either: [], some: [], varies: true }] })
  }
  if (group.group === 'National teams') rows.push(...book.friendlies.map((f) => ({ lines: [{ label: f.label, ...read(f.routes) }] })))
  return rows
}
