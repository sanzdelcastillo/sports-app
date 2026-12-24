import { FAMOUS_BY_ID } from '../data/famous'
import type { Team } from '../domain/types'
import { plainName, teamName } from './names'
import { searchWords } from './text'
import { language } from './words'

/** Teams outside the famous list rank after every famous one. */
const UNRANKED = 10_000

interface Card {
  /** The name the source uses, and the one on the fan's screen: "germany", "alemania". */
  names: string[]
  also: string[]
  rank: number
  /** The names are those of one language. */
  tongue: string
}

const cards = new WeakMap<Team, Card>()

function cardOf(team: Team): Card {
  let card = cards.get(team)
  if (card?.tongue !== language()) {
    const famous = FAMOUS_BY_ID.get(team.providerId)
    // A short form counts only where it is one fans use; one we made up from the name ("MAN") would jump the queue.
    const code = famous?.code ?? (/^t\d+$/.test(team.id) ? '' : team.shortName)
    // "Canada (F)" on the screen, "canada féminin" in the search box.
    const spoken = team.women && language() === 'fr' ? [`${plainName(team)} féminine`, `${plainName(team)} femmes`] : []
    card = { names: [...new Set([team.name, teamName(team), ...spoken].map(searchWords))], also: [...(famous?.also ?? []), code].map(searchWords).filter(Boolean), rank: famous?.rank ?? UNRANKED, tongue: language() }
    cards.set(team, card)
  }
  return card
}

/**
 * How well a team answers what was typed: lower is better, null is no match.
 * The right team should come first when fans type the way they talk ("man utd", "juve", "al nassr"), and a famous
 * club should never sit below an unknown one that happens to start with the same letters.
 */
export function teamScore(team: Team, query: string): number | null {
  const q = searchWords(query)
  if (!q) return null
  const { names, also, rank } = cardOf(team)
  const famous = rank < UNRANKED
  const typed = q.split(' ')
  const eachWordStarts = (text: string) => typed.every((w) => ` ${text}`.includes(` ${w}`))
  let tier: number
  if (names.includes(q) || also.includes(q)) tier = famous ? 0 : 3
  else if (names.some((name) => name.startsWith(q) || eachWordStarts(name))) tier = famous ? 1 : 4
  else if (also.some((a) => a.startsWith(q) || eachWordStarts(a))) tier = famous ? 2 : 4
  else if (names.some((name) => name.includes(q))) tier = famous ? 5 : 6
  else return null
  return tier * 100_000 + rank
}

/** Teams that match, best answer first. */
export function searchLocal(teams: Team[], query: string, limit = 60): Team[] {
  return teams
    .map((team) => ({ team, score: teamScore(team, query) }))
    .filter((x): x is { team: Team; score: number } => x.score !== null)
    .sort((a, b) => a.score - b.score || a.team.name.localeCompare(b.team.name))
    .slice(0, limit)
    .map((x) => x.team)
}
