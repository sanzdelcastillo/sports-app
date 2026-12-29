/**
 * "My soccer bill": what each app a fan pays for has of theirs in the next weeks, which one could rest, and the cheapest
 * way to see everything. Works on the phone from the fan's own list; the list never leaves it.
 */
import { PRICES, type Price } from '../data/prices'
import { accessFor, currentBook, needsFor, providerOf, providers, servicesHere, waysTo } from '../data/watch'
import { getTeam } from '../data/teams'
import { leagueIdFromFollow } from '../data/leagues'
import type { DestinationId, Fixture, LeagueId } from '../domain/types'
import { involvesTeam } from './status'

const DAY_MS = 86_400_000
/** "Next month", in days. */
export const BILL_DAYS = 30

/** Keep it; let it rest until `next`; everything on it is on another of the fan's too; or nobody can say yet. */
export type Advice = 'keep' | 'rest' | 'spare' | 'wait'

export interface BillLine {
  id: DestinationId
  price?: Price
  /** The fan's games it has for certain, soonest first. */
  games: Fixture[]
  /** How many of them nothing else of the fan's has. */
  only: number
  /** Games whose channel is not set and that may still land here. */
  maybe: number
  /** After those weeks: the first game it has, or may have. */
  next: Fixture | null
  /** A league of theirs it shows, whose coming season is not in any schedule yet: an empty stretch that will not stay empty. */
  awaited: LeagueId | null
  advice: Advice
}

export interface Extra {
  id: DestinationId
  price?: Price
  games: number
}

export interface Bill {
  games: Fixture[]
  owned: number
  free: number
  missing: number
  pending: number
  unknown: number
  /** What the fan pays a month for the services whose price we know, and those whose price we do not. */
  cost: number
  unpriced: DestinationId[]
  lines: BillLine[]
  /** Services the fan does not have that would add missing games, the most games for the money first. */
  extras: Extra[]
  /** The cheapest services that between them have every game a priced service has. Null when there is nothing to buy. */
  cheapest: { ids: DestinationId[]; cost: number; games: number } | null
  /** Games only on services whose price we do not know. */
  unsold: { games: number; on: DestinationId[] }
}

const isPaid = (id: DestinationId) => ['subscription', 'bundle'].includes(providerOf(id)?.kind ?? '')

/** One game, as sets of services by number: any of `certain`, or one out of each of `options`. */
interface Need {
  certain: number
  options: number[]
}
const met = (need: Need, set: number) => (set & need.certain) !== 0 || (need.options.length > 0 && need.options.every((o) => (set & o) !== 0))

/** The cheapest set of services that meets every need. Tries what the first open game needs, and stops a dearer road early. */
export function cheapestSet(needs: Need[], price: number[]): number {
  let best = Number.POSITIVE_INFINITY
  let bestSet = 0
  const been = new Map<number, number>()
  const go = (set: number, cost: number) => {
    if (cost >= best || (been.get(set) ?? Number.POSITIVE_INFINITY) <= cost) return
    been.set(set, cost)
    const open = needs.find((need) => !met(need, set))
    if (!open) {
      best = cost
      bestSet = set
      return
    }
    const useful = open.options.filter((o) => (set & o) === 0).reduce((all, o) => all | o, open.certain)
    price.forEach((p, i) => {
      if (useful & (1 << i)) go(set | (1 << i), cost + p)
    })
  }
  go(0, 0)
  return bestSet
}

/** Leagues the fan follows, by themselves or through a club, that have no game ahead at all: between two seasons. */
function awaitedLeagues(follows: string[], ahead: Fixture[]): LeagueId[] {
  const leagues = follows.flatMap((id) => {
    const league = leagueIdFromFollow(id) ?? getTeam(id)?.leagueId
    return league && !ahead.some((f) => f.leagueId === league && involvesTeam(f, id)) ? [league] : []
  })
  return [...new Set(leagues)]
}

/** Does this service show the league as a matter of course, and not only a game now and then? */
function showsLeague(id: DestinationId, league: LeagueId): boolean {
  const { map, byClub } = currentBook()
  const routes = [...(map[league] ?? []), ...(byClub[league] ?? []).flatMap((clubs) => clubs.routes)]
  return routes.some((r) => !r.some && waysTo(r.id).includes(id))
}

export function buildBill(ahead: Fixture[], subscribed: DestinationId[], follows: string[], now = new Date()): Bill {
  const prices = PRICES[currentBook().country].of
  const until = now.getTime() + BILL_DAYS * DAY_MS
  const playable = ahead.filter((f) => f.status !== 'postponed' && f.status !== 'final')
  const games = playable.filter((f) => Date.parse(f.kickoffUtc) < until)
  const later = playable.filter((f) => Date.parse(f.kickoffUtc) >= until)
  const here = servicesHere(subscribed)
  const mine = here.filter(isPaid)

  // These are sums about weeks for which few channels are named yet, so a competition's usual home counts as its home.
  const state = (f: Fixture, services: DestinationId[]) => accessFor(f, services, { trusting: true }).state
  const has = (f: Fixture, id: DestinationId) => state(f, [id]) === 'owned'
  /** Its channel is not set, and one of the candidates is on this service. */
  const mayHave = (f: Fixture, id: DestinationId) => state(f, [id]) === 'pending' && needsFor(f).options.some((o) => waysTo(o).includes(id))

  const counts = { owned: 0, free: 0, missing: 0, pending: 0, unknown: 0 }
  const missing: Fixture[] = []
  for (const f of games) {
    const is = state(f, here)
    counts[is] += 1
    if (is === 'missing' || is === 'pending') missing.push(f)
  }

  const between = awaitedLeagues(follows, playable)
  const lines = mine.map<BillLine>((id) => {
    const rest = here.filter((other) => other !== id)
    const own = games.filter((f) => has(f, id))
    const only = own.filter((f) => !['owned', 'free'].includes(state(f, rest))).length
    const maybe = games.filter((f) => mayHave(f, id)).length
    const next = later.find((f) => has(f, id) || mayHave(f, id)) ?? null
    const advice: Advice = only > 0 ? 'keep' : maybe > 0 ? 'wait' : own.length ? 'spare' : 'rest'
    return { id, price: prices[id], games: own, only, maybe, next, awaited: between.find((league) => showsLeague(id, league)) ?? null, advice }
  })
  const order: Record<Advice, number> = { keep: 0, wait: 1, spare: 2, rest: 3 }
  lines.sort((a, b) => order[a.advice] - order[b.advice] || b.games.length - a.games.length)

  const extras = providers()
    .filter((p) => isPaid(p.id) && !here.includes(p.id))
    .map<Extra>((p) => ({ id: p.id, price: prices[p.id], games: missing.filter((f) => ['owned', 'free'].includes(state(f, [...here, p.id]))).length }))
    .filter((e) => e.games > 0)
    .sort((a, b) => (a.price?.monthly ?? 1e9) / a.games - (b.price?.monthly ?? 1e9) / b.games)

  // Everything the fan follows, bought from nothing: only what is not free anyway, or on an antenna they have.
  const shop = providers().filter((p) => isPaid(p.id) && prices[p.id])
  const bit = new Map(shop.map((p, i) => [p.id, 1 << i]))
  const sellers = (outlet: DestinationId) => waysTo(outlet).reduce((set, id) => set | (bit.get(id) ?? 0), 0)
  const antenna = here.filter((id) => !isPaid(id))
  const unsold = { games: 0, on: new Set<DestinationId>() }
  const needs = games.flatMap<Need>((f) => {
    const { certain, options, free } = needsFor(f)
    if (free || ['owned', 'free', 'unknown'].includes(state(f, antenna))) return []
    const need = { certain: certain.reduce((set, id) => set | sellers(id), 0), options: options.map(sellers) }
    if (need.options.some((o) => o === 0)) need.options = []
    if (need.certain || need.options.length) return [need]
    unsold.games += 1
    for (const id of certain.length ? certain : options) unsold.on.add(id)
    return []
  })
  const set = needs.length ? cheapestSet(needs, shop.map((p) => prices[p.id]!.monthly)) : 0
  const ids = shop.filter((p) => set & bit.get(p.id)!).map((p) => p.id)

  return {
    games,
    ...counts,
    cost: sum(mine.map((id) => prices[id]?.monthly ?? 0)),
    unpriced: mine.filter((id) => !prices[id]),
    lines,
    extras,
    cheapest: ids.length ? { ids, cost: sum(ids.map((id) => prices[id]!.monthly)), games: needs.length } : null,
    unsold: { games: unsold.games, on: [...unsold.on] },
  }
}

/** Cents add up exactly. */
const sum = (amounts: number[]) => Math.round(amounts.reduce((all, one) => all + one * 100, 0)) / 100
