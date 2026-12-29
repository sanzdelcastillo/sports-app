/**
 * What our own list of who shows what claims, competition by competition, for the morning check
 * (scripts/daily-check.mjs). It asks the live app for the channels of the games just played and lays them beside the
 * list: a claim that the listings contradict, or that nobody bears out, is found the next morning and not by a fan.
 * Only the U.S.: elsewhere no list names the channel of every game.
 */
import { getLeague } from '../data/leagues'
import { BOOKS } from '../data/rights'
import { broadcastFromListing } from '../data/watch'
import type { DestinationId } from '../domain/types'
import { feedCodeOf } from '../services/broadcasts'

export interface Claim {
  /** The competition by the data source's number, by the listings' code, and by name. */
  number: string
  code: string
  name: string
  /** The outlets that bear the claim out: those it names, and the channels whose games they have too. */
  on: DestinationId[]
  /** What the list says, in words: "Paramount+", "Peacock or USA Network". */
  said: string
  /** The last day of the contract, where it is known. */
  ends?: string
  /** The day somebody last read it up, for a competition the listings leave alone. */
  vouched?: string
}

export function claims(): Claim[] {
  const book = BOOKS.us
  const nameOf = (id: DestinationId) => book.providers.find((p) => p.id === id)?.shortName ?? id
  return Object.entries(book.map).flatMap(([id, routes]) => {
    const claimed = (routes ?? []).filter((r) => !r.some).map((r) => r.id)
    const { providerId, name } = getLeague(id)
    const code = feedCodeOf(id)
    if (!claimed.length || !code || !providerId) return []
    const on = [...new Set(claimed.flatMap((one) => [one, ...(book.carriedBy[one] ?? [])]))]
    return [{ number: providerId, code, name, on, said: claimed.map(nameOf).join(' or '), ends: book.ends[id], vouched: book.vouched[id]?.on }]
  })
}

/** The outlets behind the names in a listing. One we do not know keeps its name. */
export function outletsIn(names: string[]): string[] {
  return names.flatMap((name) => {
    const found = broadcastFromListing(name)
    return found ? [found.id === 'other-tv' ? name : found.id] : []
  })
}
