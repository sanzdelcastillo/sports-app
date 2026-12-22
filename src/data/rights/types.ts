import type { DestinationId, DestinationKind, Fixture, LeagueId } from '../../domain/types'

/** Where a fan watches. Channels and rights are different in each. */
export type Country = 'us' | 'ca' | 'mx'

export interface Provider {
  id: DestinationId
  name: string
  shortName: string
  url: string
  kind: DestinationKind
  blurb: string
  /** An outlet in Spanish, in a country where most of the others are in English. */
  es?: boolean
  /** An outlet in French, likewise. */
  fr?: boolean
}

/** How a competition's usual home is described when the game itself is not listed. */
export interface Route {
  id: DestinationId
  /** Carries only selected games; never claims a game on its own. */
  some?: boolean
  /**
   * The rights are divided between these outlets, game by game. Until a listing says which one has this game it is
   * "one or the other", unless the fan has all of them.
   */
  split?: boolean
}

export const one = (id: DestinationId): Route => ({ id })
export const some = (id: DestinationId): Route => ({ id, some: true })
export const split = (id: DestinationId): Route => ({ id, split: true })

/** Everything the app knows about watching soccer in one country. */
export interface RightsBook {
  country: Country
  name: string
  /** For the middle of a sentence: "where to watch it in the U.S." */
  place: string
  season: string
  /** When a person last checked this list. Shown in the app, so a stale list is visible instead of silently wrong. */
  reviewedOn: string
  /** True where every game's own channel is published. Elsewhere we only know who shows the competition. */
  perGame: boolean
  noListing: string
  /** Opens the line on a game's page that says how sure the list is. */
  usual: string
  providers: Provider[]
  /** Which apps and TV packages carry each channel or service. Only firm, base-plan carriage. */
  carriedBy: Partial<Record<DestinationId, DestinationId[]>>
  /** Services still watched in their own app when they come included with a package. */
  ownApp: DestinationId[]
  routes: (fixture: Fixture) => Route[]
  /** The competitions with one answer for every game. */
  map: Partial<Record<LeagueId, Route[]>>
  /** Competitions shown here whose home depends on the game. */
  alsoShown: LeagueId[]
}
