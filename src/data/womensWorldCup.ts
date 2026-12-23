/**
 * The 2027 Women's World Cup in Brazil: the draw, the bracket, and every kickoff. The data source lists the games with
 * a stand-in hour until close to the day, so the hours, cities and pairings here come from the schedule FIFA confirmed on
 * December 11, 2026. Read December 22 from two independent copies that agree on all 64 games; the opening game and the
 * cities of the U.S. games also checked against FIFA's own announcement. Three places go to the play-offs of February 2027.
 * Once a game names its stadium in the data source, the source has the last word (services/apiFootball.ts).
 */

export interface CupSide {
  code: string
  /** The country, or the two that play for the place, as the data source writes them. */
  names: string[]
  /** The data source's number for the team. */
  id?: number
}

const SIDES: [code: string, name: string | [string, string], id?: number][] = [
  ['BRA', 'Brazil', 1726], ['NZL', 'New Zealand', 1716], ['PRK', 'North Korea', 21343], ['P1', ['Austria', 'El Salvador']],
  ['COL', 'Colombia', 1737], ['DEN', 'Denmark', 1779], ['ENG', 'England', 1721], ['MAR', 'Morocco', 14461],
  ['ESP', 'Spain', 1736], ['AUS', 'Australia', 1722], ['MWI', 'Malawi', 22550], ['ARG', 'Argentina', 1782],
  ['CAN', 'Canada', 1717], ['CHN', 'China', 1723], ['ITA', 'Italy', 1748], ['P2', ['Venezuela', 'South Africa']],
  ['GER', 'Germany', 1719], ['KOR', 'South Korea', 1728], ['NOR', 'Norway', 1724], ['P3', ['Haiti', 'Ghana']],
  ['FRA', 'France', 1725], ['ISL', 'Iceland', 1746], ['CMR', 'Cameroon', 1738], ['JAM', 'Jamaica', 1785],
  ['NED', 'Netherlands', 1733], ['ALG', 'Algeria', 18257], ['JPN', 'Japan', 1720], ['MEX', 'Mexico', 1729],
  ['USA', 'USA', 1718], ['PHI', 'Philippines', 17892], ['IRL', 'Ireland', 14456], ['SWE', 'Sweden', 1739],
]
export const CUP_SIDES: Map<string, CupSide> = new Map(SIDES.map(([code, name, id]) => [code, { code, names: typeof name === 'string' ? [name] : name, id }]))

export const CUP_GROUPS: Record<string, string[]> = Object.fromEntries('ABCDEFGH'.split('').map((g, i) => [g, SIDES.slice(i * 4, i * 4 + 4).map(([code]) => code)]))

export const CUP_CITIES: Record<string, { city: string; stadium: string }> = {
  RIO: { city: 'Rio de Janeiro', stadium: 'Maracanã' },
  SAO: { city: 'São Paulo', stadium: 'Neo Química Arena' },
  BSB: { city: 'Brasília', stadium: 'Mané Garrincha' },
  BHZ: { city: 'Belo Horizonte', stadium: 'Mineirão' },
  SSA: { city: 'Salvador', stadium: 'Arena Fonte Nova' },
  FOR: { city: 'Fortaleza', stadium: 'Arena Castelão' },
  REC: { city: 'Recife', stadium: 'Arena de Pernambuco' },
  POA: { city: 'Porto Alegre', stadium: 'Beira-Rio' },
}

/** A letter for a group game, or the knockout round. */
export type CupStage = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'R16' | 'QF' | 'SF' | '3RD' | 'FINAL'

export interface CupGame {
  /** FIFA's number for the game. */
  n: number
  kickoffUtc: string
  stage: CupStage
  /** A side's code; or "1A" (first in group A), "2B", "W49" (winner of game 49), "L61". */
  home: string
  away: string
  city: string
}

/** Number, kickoff in UTC, stage, sides, city. */
const GAMES: [n: number, at: string, stage: CupStage, home: string, away: string, city: string][] = [
  [1, '06-24T19:00', 'A', 'BRA', 'NZL', 'RIO'],
  [2, '06-25T23:00', 'A', 'PRK', 'P1', 'SSA'],
  [3, '06-25T16:00', 'B', 'COL', 'DEN', 'BSB'],
  [4, '06-25T19:00', 'B', 'ENG', 'MAR', 'SAO'],
  [5, '06-26T18:00', 'C', 'ESP', 'AUS', 'BHZ'],
  [6, '06-26T21:00', 'C', 'MWI', 'ARG', 'POA'],
  [7, '06-26T15:30', 'D', 'ITA', 'P2', 'FOR'],
  [8, '06-27T00:00', 'D', 'CAN', 'CHN', 'RIO'],
  [9, '06-27T15:30', 'E', 'GER', 'P3', 'REC'],
  [10, '06-28T00:00', 'E', 'KOR', 'NOR', 'BSB'],
  [11, '06-27T18:30', 'F', 'FRA', 'ISL', 'SSA'],
  [12, '06-27T21:00', 'F', 'CMR', 'JAM', 'SAO'],
  [13, '06-28T18:00', 'G', 'NED', 'ALG', 'FOR'],
  [14, '06-28T21:00', 'G', 'JPN', 'MEX', 'BHZ'],
  [15, '06-29T00:00', 'H', 'USA', 'PHI', 'POA'],
  [16, '06-29T19:00', 'H', 'IRL', 'SWE', 'SSA'],
  [17, '06-29T16:00', 'A', 'P1', 'NZL', 'REC'],
  [18, '06-29T23:00', 'A', 'BRA', 'PRK', 'SAO'],
  [19, '06-30T21:00', 'B', 'ENG', 'COL', 'BHZ'],
  [20, '06-30T18:00', 'B', 'DEN', 'MAR', 'POA'],
  [21, '07-01T00:00', 'C', 'ARG', 'AUS', 'RIO'],
  [22, '07-01T17:00', 'C', 'ESP', 'MWI', 'BSB'],
  [23, '07-01T23:00', 'D', 'P2', 'CHN', 'REC'],
  [24, '07-01T20:00', 'D', 'CAN', 'ITA', 'SAO'],
  [25, '07-02T19:00', 'E', 'GER', 'KOR', 'FOR'],
  [26, '07-02T22:00', 'E', 'NOR', 'P3', 'SSA'],
  [27, '07-02T16:00', 'F', 'JAM', 'ISL', 'BHZ'],
  [28, '07-03T19:00', 'F', 'FRA', 'CMR', 'POA'],
  [29, '07-03T16:00', 'G', 'ALG', 'MEX', 'REC'],
  [30, '07-03T23:00', 'G', 'JPN', 'NED', 'RIO'],
  [31, '07-04T16:00', 'H', 'SWE', 'PHI', 'FOR'],
  [32, '07-04T19:00', 'H', 'USA', 'IRL', 'SAO'],
  [33, '07-04T22:00', 'A', 'NZL', 'PRK', 'SSA'],
  [34, '07-04T22:00', 'A', 'P1', 'BRA', 'BSB'],
  [35, '07-05T19:00', 'B', 'MAR', 'COL', 'REC'],
  [36, '07-05T19:00', 'B', 'DEN', 'ENG', 'RIO'],
  [37, '07-05T22:00', 'C', 'ARG', 'ESP', 'BHZ'],
  [38, '07-05T22:00', 'C', 'AUS', 'MWI', 'POA'],
  [39, '07-06T23:00', 'D', 'P2', 'CAN', 'FOR'],
  [40, '07-06T23:00', 'D', 'CHN', 'ITA', 'BSB'],
  [41, '07-07T17:00', 'E', 'P3', 'KOR', 'REC'],
  [42, '07-07T17:00', 'E', 'NOR', 'GER', 'BHZ'],
  [43, '07-07T20:00', 'F', 'ISL', 'CMR', 'SSA'],
  [44, '07-07T20:00', 'F', 'JAM', 'FRA', 'RIO'],
  [45, '07-08T19:00', 'G', 'MEX', 'NED', 'FOR'],
  [46, '07-08T19:00', 'G', 'ALG', 'JPN', 'SAO'],
  [47, '07-09T00:00', 'H', 'SWE', 'USA', 'BSB'],
  [48, '07-09T00:00', 'H', 'PHI', 'IRL', 'POA'],
  [49, '07-10T23:00', 'R16', '1A', '2B', 'FOR'],
  [50, '07-10T19:00', 'R16', '1C', '2D', 'REC'],
  [51, '07-11T16:00', 'R16', '1B', '2A', 'BHZ'],
  [52, '07-11T20:00', 'R16', '1D', '2C', 'SAO'],
  [53, '07-12T19:00', 'R16', '1E', '2F', 'POA'],
  [54, '07-12T23:00', 'R16', '1G', '2H', 'SSA'],
  [55, '07-13T17:00', 'R16', '1F', '2E', 'FOR'],
  [56, '07-13T21:00', 'R16', '1H', '2G', 'BSB'],
  [57, '07-16T23:00', 'QF', 'W49', 'W50', 'BHZ'],
  [58, '07-16T19:00', 'QF', 'W53', 'W54', 'RIO'],
  [59, '07-17T20:00', 'QF', 'W51', 'W52', 'FOR'],
  [60, '07-17T16:00', 'QF', 'W55', 'W56', 'SAO'],
  [61, '07-20T19:00', 'SF', 'W57', 'W58', 'SAO'],
  [62, '07-21T19:00', 'SF', 'W59', 'W60', 'RIO'],
  [63, '07-24T19:00', '3RD', 'L61', 'L62', 'SAO'],
  [64, '07-25T19:00', 'FINAL', 'W61', 'W62', 'RIO'],
]
export const CUP_GAMES: CupGame[] = GAMES.map(([n, at, stage, home, away, city]) => ({ n, kickoffUtc: `2027-${at}:00.000Z`, stage, home, away, city }))

export const CUP_SEASON = 2027
export const CUP_STARTS = CUP_GAMES[0].kickoffUtc
/** The final is over by then. */
export const CUP_ENDS = '2027-07-26T00:00:00.000Z'

/** A group game by the data source's numbers for the two sides, whoever is listed first. */
export function cupGameOf(a: number, b: number): CupGame | undefined {
  const code = (id: number) => SIDES.find(([, , number]) => number === id)?.[0]
  const [x, y] = [code(a), code(b)]
  return x && y ? CUP_GAMES.find((g) => g.stage.length === 1 && ((g.home === x && g.away === y) || (g.home === y && g.away === x))) : undefined
}
