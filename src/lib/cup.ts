/** The Women's World Cup, put together for a page: who can stand in each place, and what the data source adds to the plan. */
import { CUP_GAMES, CUP_GROUPS, CUP_SIDES, type CupGame } from '../data/womensWorldCup'
import { teamByProviderId } from '../data/teams'
import type { Fixture, Team } from '../domain/types'
import { teamFromProvider } from '../services/apiFootball'
import { countryLabel, teamName } from './names'
import { orList, t } from './words'

export interface CupRow {
  game: CupGame
  kickoffUtc: string
  /** The same game in the data source, once it is there: scores, and a page of its own. */
  fixture?: Fixture
}

/** The team behind a side's code, for its crest and for following it. */
export function cupTeam(code: string): Team | undefined {
  const side = CUP_SIDES.get(code)
  if (!side?.id) return undefined
  return teamByProviderId(String(side.id)) ?? teamFromProvider({ id: side.id, name: `${side.names[0]} W` })
}

/** "Brazil", "Austria or El Salvador", "First in Group A", "Winner of game 49". */
export function sideLabel(code: string): string {
  const side = CUP_SIDES.get(code)
  if (side) return orList(side.names.map(countryLabel))
  const n = code.slice(1)
  if (code[0] === 'W') return t('Winner of game {n}', { n })
  if (code[0] === 'L') return t('Loser of game {n}', { n })
  return code[0] === '1' ? t('First in Group {group}', { group: n }) : t('Second in Group {group}', { group: n })
}

const NEAR_MS = 3 * 60 * 60 * 1000

/** The plan with what the source knows: a group game by its two sides, a knockout game by its hour. */
export function cupRows(fixtures: Fixture[]): CupRow[] {
  const idOf = (teamId: string) => fixtureTeam(teamId)
  return CUP_GAMES.map((game) => {
    const ids = [game.home, game.away].map((code) => CUP_SIDES.get(code)?.id)
    const fixture =
      game.stage.length === 1
        ? fixtures.find((f) => ids.every((id) => id !== undefined && [idOf(f.homeTeamId), idOf(f.awayTeamId)].includes(String(id))))
        : fixtures.find((f) => !/group/i.test(f.round ?? '') && Math.abs(Date.parse(f.kickoffUtc) - Date.parse(game.kickoffUtc)) < NEAR_MS)
    return { game, kickoffUtc: fixture?.kickoffUtc ?? game.kickoffUtc, fixture }
  })
}
const fixtureTeam = (teamId: string) => /^t(\d+)$/.exec(teamId)?.[1] ?? teamId

/** The two sides of a row by name: the real ones as soon as the source has them. */
export function rowSides({ game, fixture }: CupRow, team: (id: string) => Team | undefined): { label: string; team?: Team }[] {
  const planned = [game.home, game.away].map((code) => ({ label: sideLabel(code), team: cupTeam(code) }))
  if (!fixture || game.stage.length === 1) return planned
  return [fixture.homeTeamId, fixture.awayTeamId].map((id) => ({ label: teamName(team(id)).replace(/ (Women|Femenil)$/, ''), team: team(id) }))
}

export const groupOf = (code: string): string => Object.keys(CUP_GROUPS).find((g) => CUP_GROUPS[g].includes(code)) ?? ''

/** Where first and second place in a group lead: the round of 16 game, and who could be there. */
export function roadFrom(group: string): { place: 1 | 2; game: CupGame; rival: string }[] {
  return ([1, 2] as const).map((place) => {
    const game = CUP_GAMES.find((g) => g.stage === 'R16' && [g.home, g.away].includes(`${place}${group}`))!
    return { place, game, rival: game.home === `${place}${group}` ? game.away : game.home }
  })
}

/** The knockout games as a tree: each semifinal with its quarterfinals, and each of those with its two games before. */
export function cupTree(): { semi: CupGame; quarters: { game: CupGame; from: CupGame[] }[] }[] {
  const byNumber = new Map(CUP_GAMES.map((g) => [g.n, g]))
  const before = (g: CupGame) => [g.home, g.away].map((code) => byNumber.get(Number(code.slice(1)))!)
  return CUP_GAMES.filter((g) => g.stage === 'SF').map((semi) => ({ semi, quarters: before(semi).map((game) => ({ game, from: before(game) })) }))
}
