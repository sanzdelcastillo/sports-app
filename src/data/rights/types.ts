import type { DestinationId, DestinationKind, LeagueId } from '../../domain/types'

/** Where a fan watches. Channels and rights are different in each. */
export type Country = 'us' | 'ca' | 'mx'

/** The language of a commentary. */
export type Voice = 'en' | 'es' | 'fr'

export interface Provider {
  id: DestinationId
  name: string
  shortName: string
  /** The page that says what the service is, for a fan who does not have it. */
  url: string
  /**
   * For a fan who has it: an address that opens the service's own app on a phone that has the app, and its signed-in
   * page anywhere else. Every service publishes which addresses do that, and `npm run check:doors` reads those lists.
   * Left out where `url` already does it, or where nothing is published.
   */
  app?: string
  /** A TV package without an app of its own: each channel opens in the channel's app, signed in with the package. */
  channelApps?: boolean
  kind: DestinationKind
  blurb: string
  /** An outlet in Spanish, in a country where most of the others are in English. */
  es?: boolean
  /** An outlet in French, likewise. */
  fr?: boolean
  /** Competitions it shows in Spanish only, on a service whose other games are in English. */
  esIn?: LeagueId[]
  /** Broadcast TV: free for anyone with an antenna. */
  antenna?: boolean
  /** Competitions it shows with a choice of English or Spanish commentary on every game. */
  both?: LeagueId[]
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
  /** Has every game, by contract, whatever else a listing names: listings often give the TV channel and leave the app out. */
  every?: boolean
}

/** The usual home of a competition. Nobody promises every game of it, so a game that no listing names reads "usually". */
export const one = (id: DestinationId): Route => ({ id })
export const some = (id: DestinationId): Route => ({ id, some: true })
export const split = (id: DestinationId): Route => ({ id, split: true })
export const every = (id: DestinationId): Route => ({ id, every: true })

/** Rights that are sold club by club: the clubs at home decide who shows the game. */
export interface ByClub {
  /** Their names as fans say them. Empty for "every other club". */
  clubs: string[]
  /** Matches the home club's name, in small letters and without accents. */
  match: RegExp
  routes: Route[]
}

/** Friendlies between national teams: nobody shows all of them, so only the sides with a steady home are here. */
export interface Friendlies {
  label: string
  covers: (home: string, away: string) => boolean
  routes: Route[]
}

/** Everything the app knows about watching soccer in one country. */
export interface RightsBook {
  country: Country
  name: string
  /** For the middle of a sentence: "where to watch it in the U.S." */
  place: string
  season: string
  /** When a person last checked this list. Shown in the app, so a stale list is visible instead of silently wrong. */
  reviewedOn: string
  /** The commentary a fan can choose between here. Empty where everything comes in one language. */
  voices: Voice[]
  /** True where every game's own channel is published. Elsewhere we only know who shows the competition. */
  perGame: boolean
  /** The exceptions elsewhere: competitions whose games do name their channel, because the broadcaster says so. */
  named: LeagueId[]
  noListing: string
  /** Opens the line on a game's page that says how sure the list is. */
  usual: string
  providers: Provider[]
  /** Which apps and TV packages carry each channel or service. Only firm, base-plan carriage. */
  carriedBy: Partial<Record<DestinationId, DestinationId[]>>
  /** Services still watched in their own app when they come included with a package. */
  ownApp: DestinationId[]
  /** The competitions with one answer for every game. */
  map: Partial<Record<LeagueId, Route[]>>
  /** Those where the home club decides. The last entry of each is for every other club. */
  byClub: Partial<Record<LeagueId, ByClub[]>>
  friendlies: Friendlies[]
  /** Competitions shown here whose home depends on the game. */
  alsoShown: LeagueId[]
  /**
   * The last day of a contract, where it is known. After that day the list claims nothing about the competition by
   * itself, and two weeks before it the morning check asks who has it next.
   */
  ends: Partial<Record<LeagueId, string>>
  /**
   * Where a claim was read, and when, for competitions whose games no listing names. Nothing else would ever contradict
   * a mistake there: until December 29, 2026 this list had Portugal's league on Paramount+, and nobody noticed before a
   * fan did. The morning check reports a claim that has neither a listing nor a fresh line here.
   */
  vouched: Partial<Record<LeagueId, { on: string; by: string }>>
}
