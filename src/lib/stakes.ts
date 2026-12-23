/**
 * Why a game matters, in one line before kickoff: a derby by its name, what a cup round leads to, or what a win does to
 * the table. Every sentence has to be true whatever the other games bring, so it speaks of the table "as it stands" and
 * claims only what the points alone make certain: ties on points are broken differently from league to league.
 */
import { getTeam, teamByProviderId } from '../data/teams'
import type { Fixture } from '../domain/types'
import type { StandingRow } from '../services/matchExtras'
import { placeOf } from '../services/matchExtras'
import { teamName } from './names'
import { ordinal, said, t } from './words'

/** Games with a name of their own, by the data source's numbers for the two clubs. The Spanish is in src/words/es.ts. */
export const DERBIES: [a: number, b: number, name: string][] = [
  // England
  [42, 47, 'The North London derby'],
  [40, 45, 'The Merseyside derby'],
  [33, 50, 'The Manchester derby'],
  [33, 40, 'The North West derby'],
  [34, 746, 'The Tyne-Wear derby'],
  [51, 52, 'The M23 derby'],
  [49, 36, 'The West London derby'],
  // Spain
  [529, 541, 'El Clásico'],
  [541, 530, 'The Madrid derby'],
  [536, 543, 'The Seville derby'],
  [531, 548, 'The Basque derby'],
  [529, 540, 'The Barcelona derby'],
  [532, 539, 'The Valencia derby'],
  [538, 544, 'The Galician derby'],
  // Italy
  [489, 505, 'The Milan derby'],
  [497, 487, 'The Rome derby'],
  [496, 503, 'The Turin derby'],
  [496, 505, "The Derby d'Italia"],
  // Germany
  [157, 165, 'Der Klassiker'],
  [165, 174, 'The Ruhr derby'],
  [163, 192, 'The Rhine derby'],
  [175, 162, 'The northern derby'],
  // France, Portugal, the Netherlands, Scotland, Turkey
  [85, 81, 'Le Classique'],
  [85, 114, 'The Paris derby'],
  [80, 1063, 'The Rhône derby'],
  [84, 91, 'The Côte d’Azur derby'],
  [211, 212, 'O Clássico'],
  [211, 228, 'The Lisbon derby'],
  [194, 209, 'De Klassieker'],
  [247, 257, 'The Old Firm derby'],
  [249, 254, 'The Edinburgh derby'],
  [645, 611, 'The Intercontinental derby'],
  [645, 549, 'An Istanbul derby'],
  [611, 549, 'An Istanbul derby'],
  // Mexico
  [2287, 2278, 'The Clásico Nacional'],
  [2279, 2282, 'The Clásico Regio'],
  [2287, 2295, 'The Clásico Joven'],
  [2287, 2286, 'The Clásico Capitalino'],
  [2278, 2283, 'The Clásico Tapatío'],
  // The U.S. and Canada
  [1605, 1616, 'El Tráfico'],
  [1604, 1602, 'The Hudson River derby'],
  [9568, 1598, 'The Florida derby'],
  [1597, 1600, 'The Texas derby'],
  [1596, 1605, 'The California Clásico'],
  [2242, 1613, 'The Hell Is Real derby'],
  [1601, 1614, 'The Canadian Classique'],
  [1595, 1617, 'A Cascadia derby'],
  [1595, 1603, 'A Cascadia derby'],
  [1617, 1603, 'A Cascadia derby'],
  // Argentina and Brazil
  [451, 435, 'The Superclásico'],
  [436, 453, 'The Avellaneda derby'],
  [127, 124, 'The Fla-Flu'],
  [131, 121, 'The Derby Paulista'],
  [130, 119, 'The Grenal'],
]
const LONDON = new Set([42, 47, 49, 36, 55, 52, 48])

export function derbyOf(fixture: Pick<Fixture, 'homeTeamId' | 'awayTeamId'>): string | null {
  const [a, b] = [fixture.homeTeamId, fixture.awayTeamId].map((id) => Number(getTeam(id)?.providerId ?? 0))
  const known = DERBIES.find(([x, y]) => (x === a && y === b) || (x === b && y === a))
  if (known) return said(known[2])
  return LONDON.has(a) && LONDON.has(b) ? t('A London derby') : null
}

/** What a knockout round leads to. Said of the tie, so it holds for either leg. */
export function roundLine(round: string | undefined): string | null {
  const r = (round ?? '').trim().toLowerCase()
  if (/^(?:cup )?final$/.test(r)) return t('The final. The winner takes the trophy.')
  if (/3rd place|third place/.test(r)) return t('The game for third place.')
  if (/semi-?finals?/.test(r)) return t('A place in the final is at stake.')
  if (/quarter-?finals?/.test(r)) return t('A place in the semifinals is at stake.')
  if (/round of 16|8th finals|1\/8/.test(r)) return t('A place in the quarterfinals is at stake.')
  if (/round of 32|16th finals|1\/16|knockout (?:round )?play-?offs/.test(r)) return t('A place in the round of 16 is at stake.')
  if (/round of (?:64|128)|32nd finals|\d(?:st|nd|rd|th) round|play-?offs?/.test(r)) return t('A place in the next round is at stake.')
  return null
}

/** The rows of the one table both sides are in. Mexico plays two tournaments a year, each with a table of its own. */
function sharedTable(rows: StandingRow[], home: string, away: string, round: string): StandingRow[] {
  const groups = [...new Set(rows.map((r) => r.group))]
  const both = groups.map((g) => rows.filter((r) => r.group === g)).filter((table) => [home, away].every((id) => table.some((r) => r.teamProviderId === id)))
  const part = round.split(' ')[0].toLowerCase()
  return both.find((table) => part.length > 3 && (table[0].group ?? '').toLowerCase().includes(part)) ?? (both.length === 1 ? both[0] : [])
}

/** Before this many games a table says little. */
const EARLY = 4

/** The most telling true thing about the table before this game. The fan's own side is spoken of first. */
export function tableLine(fixture: Fixture, rows: StandingRow[], mine: Set<string>): string | null {
  const [homeId, awayId] = [getTeam(fixture.homeTeamId)?.providerId ?? '', getTeam(fixture.awayTeamId)?.providerId ?? '']
  const table = sharedTable(rows, homeId, awayId, fixture.round ?? '')
  const home = table.find((r) => r.teamProviderId === homeId)
  const away = table.find((r) => r.teamProviderId === awayId)
  if (!home || !away || Math.min(home.played, away.played) < EARLY) return null

  const side = (row: StandingRow) => (row === home ? fixture.homeTeamId : fixture.awayTeamId)
  const name = (row: StandingRow) => teamName(getTeam(side(row)))
  const sides = [home, away].sort((a, b) => Number(mine.has(side(b))) - Number(mine.has(side(a))) || a.rank - b.rank)
  const apart = Math.abs(home.points - away.points)

  if (home.rank + away.rank === 3) return apart === 0 ? t('First against second, level on points.') : apart === 1 ? t('First against second, one point apart.') : t('First against second, {n} points apart.', { n: apart })

  /** The place a win makes certain, if nobody else plays: only sides on fewer points are passed for sure. */
  const placeAfter = (row: StandingRow) => 1 + table.filter((r) => r !== row && r.points >= row.points + 3).length
  const leader = table.find((r) => r.rank === 1)!
  const kinds = new Map(table.map((r) => [r.rank, placeOf(r.note)]))
  const ranks = (kind: string | undefined) => [...kinds].filter(([, place]) => place && place.kind === kind).map(([rank]) => rank)
  const firstDown = Math.min(...ranks('down'))
  // What the first places lead to: a cup next season, the next round of this one, or a division up.
  const top = ['top', 'up'].includes(kinds.get(1)?.kind ?? '') ? kinds.get(1)! : null
  const lastTop = Math.max(0, ...ranks(top?.kind))

  for (const row of sides) {
    const team = name(row)
    if (row.rank === 1) return t('As it stands, a win puts {team} {n} points clear at the top.', { team, n: row.points + 3 - Math.max(...table.filter((r) => r !== row).map((r) => r.points)) })
    if (placeAfter(row) === 1) return t('As it stands, a win takes {team} to the top of the table.', { team })
    if (row.points + 3 === leader.points) return t('As it stands, a win brings {team} level with {leader} at the top.', { team, leader: teamName(teamByProviderId(leader.teamProviderId)) || leader.team })
    if (row.rank >= firstDown && placeAfter(row) < firstDown) return t('As it stands, a win lifts {team} out of the relegation places.', { team })
    if (top && row.rank > lastTop && placeAfter(row) <= lastTop) {
      return top.label === t('Promotion') ? t('As it stands, a win takes {team} into the promotion places.', { team }) : t('As it stands, a win takes {team} into the places for the {competition}.', { team, competition: top.label })
    }
  }

  for (const row of sides) {
    if (/^W{5}$/.test(row.form)) return t('{team} have won their last five league games.', { team: name(row) })
    if (/^[DL]{5}$/.test(row.form)) return t('{team} are without a win in their last five league games.', { team: name(row) })
  }
  const [upper, lower] = home.rank < away.rank ? [home, away] : [away, home]
  const blanks = { first: ordinal(upper.rank), second: ordinal(lower.rank), n: apart }
  if (lower.rank - upper.rank <= 3 && apart <= 4) return apart === 0 ? t('{first} against {second}, level on points.', blanks) : apart === 1 ? t('{first} against {second}, one point apart.', blanks) : t('{first} against {second}, {n} points apart.', blanks)
  return t('{team} are {place}, {other} {second}.', { team: name(upper), place: blanks.first, other: name(lower), second: blanks.second })
}
