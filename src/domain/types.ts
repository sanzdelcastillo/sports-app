export type WatchAvailability = 'live' | 'replay' | 'upcoming' | 'unknown'

export type FixtureStatus = 'scheduled' | 'live' | 'final' | 'postponed' | 'unknown'

/** Known league ids, plus any league the feed knows about (`l<idLeague>`). */
export type KnownLeagueId =
  | 'mls'
  | 'epl'
  | 'laliga'
  | 'seriea'
  | 'ligue1'
  | 'ucl'
  | 'bundesliga'
  | 'eredivisie'
  | 'primeira'
  | 'eflcup'
  | 'facup'
  | 'communityshield'
  | 'uel'
  | 'uecl'
  | 'uefasupercup'
  | 'copadelrey'
  | 'supercopa'
  | 'coppaitalia'
  | 'supercoppa'
  | 'dfbpokal'
  | 'leaguescup'
  | 'usopencup'
  | 'worldcup'
  | 'euros'
  | 'copaamerica'
  | 'goldcup'
  | 'uefanations'
  | 'concacafnations'
  | 'clubworldcup'
  | 'libertadores'
  | 'concacafcc'
  | 'wcqconcacaf'
  | 'wcqconmebol'
  | 'wcquefa'
  | 'ligamx'
  | 'brasileirao'
  | 'spfl'
  | 'superlig'
  | 'argprimera'
  | 'saudipro'
  | 'championship'
  | 'canpl'
  | 'uslc'
  | 'sudamericana'
  | 'asiancup'
  | 'afcon'
  // Women's competitions
  | 'wwc'
  | 'nwsl'
  | 'wsl'
  | 'uwcl'
  | 'ligaf'
  | 'femenil'
  | 'wusl'
  | 'nsl'
  | 'wcc'
  | 'other'

export type LeagueId = KnownLeagueId | (string & {})

/**
 * Everywhere a game can be watched in the U.S., Canada and Mexico. A name that exists in several countries keeps one id.
 * Ids are stable: saved "my apps" lists and setup codes refer to them.
 * ('fox' is the FOX One app, 'univision' is the ViX app, 'cbs-sports' is CBS Sports Network — kept from earlier versions.)
 */
export type DestinationId =
  // Streaming apps
  | 'apple-tv-mls'
  | 'peacock'
  | 'espn-plus'
  | 'espn-unlimited'
  | 'paramount-plus'
  | 'fox'
  | 'hbo-max'
  | 'univision'
  | 'dazn'
  | 'bein'
  | 'bein-connect'
  | 'fanatiz'
  | 'prime-video'
  | 'netflix'
  // Free
  | 'fandango'
  | 'onefootball'
  | 'tubi'
  | 'golazo'
  | 'telemundo-ahora'
  // TV packages that carry channels
  | 'youtube-tv'
  | 'hulu-live'
  | 'fubo'
  | 'sling-blue'
  | 'sling-orange'
  | 'directv'
  | 'cable'
  // TV channels
  | 'nbc'
  | 'usa-network'
  | 'nbcsn'
  | 'telemundo'
  | 'universo'
  | 'cbs'
  | 'cbs-sports'
  | 'fox-tv'
  | 'fs1'
  | 'fs2'
  | 'fox-deportes'
  | 'espn'
  | 'espn2'
  | 'espn-deportes'
  | 'abc'
  | 'tnt'
  | 'tbs'
  | 'trutv'
  | 'univision-tv'
  | 'unimas'
  | 'tudn'
  // Canada
  | 'dazn-plus'
  | 'tsn'
  | 'tsn-plus'
  | 'onesoccer'
  | 'sportsnet'
  | 'rds'
  | 'cable-ca'
  // Mexico
  | 'disney-plus'
  | 'sky-mx'
  | 'cable-mx'
  | 'canal5'
  | 'azteca7'
  | 'claro-sports'
  /** A channel the listing names that we have no entry for; shown by its listed name. */
  | 'other-tv'
  | 'unknown'

/**
 * How a destination is reached: a paid streaming app, a free service, a TV channel,
 * or a TV package (YouTube TV, Fubo, cable…) that carries channels.
 */
export type DestinationKind = 'subscription' | 'free' | 'linear' | 'bundle'

/**
 * What the user's own service list says about a fixture's primary destination.
 * Self-reported only — never a verified entitlement.
 *  - owned: the destination is on a service the user marked as theirs
 *  - free: the destination needs no subscription
 *  - missing: we know the destination and the user has not marked it
 *  - pending: the broadcaster has not said which of its outlets gets this game yet
 *  - unknown: we have no confident destination in the fan's country
 */
export type AccessState = 'owned' | 'free' | 'missing' | 'pending' | 'unknown'

export interface Team {
  id: string
  name: string
  shortName: string
  leagueId: LeagueId
  country: string
  stadium: string
  badgeUrl: string
  espnId?: string
  providerId: string
  color: string
  colorSecondary: string
  seedFollow?: boolean
  followable?: boolean
  /** A women's side. Clubs often have both, so the name says so too. */
  women?: boolean
}

export interface League {
  id: LeagueId
  name: string
  shortName: string
  accent: string
  providerId?: string
  /** Short badge text for tiles (UCL, UEL); shortName is the readable label. */
  code?: string
  /** Season year the provider is currently serving for this league. */
  currentSeason?: number
  country?: string
  /** What the data source calls it: a league played all season, or a cup. */
  kind?: 'League' | 'Cup'
}

export interface WatchDestination {
  id: DestinationId
  name: string
  shortName: string
  url: string
  /** Opens the service's own app for a fan who has it. */
  app?: string
  /** The page of this very game on the service, where we know it. It shows the score. */
  page?: string
  kind: DestinationKind
  availability: WatchAvailability
  note: string
  /** The user can reach this: they ticked it, or ticked an app or TV package that carries it. */
  owned?: boolean
  /** The ticked app or TV package that carries this channel for the user. */
  via?: { id: DestinationId; shortName: string; url: string; app?: string; channelApps?: boolean }
  /** Apps and TV packages known to carry this channel. */
  carriers?: string[]
  /** Coverage in Spanish, or in French, where most of the rest is in English. */
  es?: boolean
  fr?: boolean
  /** This game can be heard in English or in Spanish there. */
  both?: boolean
  /** Broadcast TV: free for anyone with an antenna. */
  antenna?: boolean
  /** Carries only selected games of this competition, and we have no listing for this one. */
  some?: boolean
  /** The competition's usual home, in a country where every game gets named and nobody has named this one. */
  usual?: boolean
  /** True when this came from the listing for this exact game rather than the competition's usual home. */
  listed?: boolean
}

/** One outlet named in the listing for a specific game. */
export interface FixtureBroadcast {
  id: DestinationId
  /** The listed name, kept for outlets we have no entry for, and for the number of a channel: "TSN4". */
  name?: string
  /** The page of this very game on the outlet's own site and in its app. It shows the score. */
  page?: string
  /** Set when a person read the channel from the broadcaster's own list: who published it, and the day we read it. */
  by?: string
  checked?: string
}

export interface Fixture {
  id: string
  leagueId: LeagueId
  leagueName: string
  kickoffUtc: string
  venue: string
  homeTeamId: string
  awayTeamId: string
  homeScore: number | null
  awayScore: number | null
  homeRecord?: string
  awayRecord?: string
  status: FixtureStatus
  statusDetail?: string
  /** Live clock: the minute the source last reported, when we saw it, and the period (1H, HT, 2H, ET, PEN). */
  liveMinute?: number
  liveMinuteAt?: string
  livePeriod?: string
  mustWatch?: boolean
  /** Season label from the data source, e.g. "2026". */
  season?: string
  /** Round or stage label from the source, e.g. "Regular Season - 5" or "Round of 32". */
  round?: string
  /** Outlets listed for this exact game in the fan's country. Absent until the broadcaster assigns it. */
  broadcasts?: FixtureBroadcast[]
}

/** Compact record of a fixture as last seen, used to spot schedule changes between visits. */
export interface SeenFixture {
  kickoffUtc: string
  status: FixtureStatus
  statusDetail?: string
}

export type SeenMap = Record<string, SeenFixture>

export type ChangeKind = 'moved' | 'postponed'

export interface FixtureChange {
  fixtureId: string
  kind: ChangeKind
  /** Previous kickoff (ISO UTC) for a move. */
  from?: string
  /** New kickoff (ISO UTC) for a move. */
  to?: string
  detectedAt: string
  /** Who plays, so the note still makes sense after the game has moved out of this week. */
  homeTeamId?: string
  awayTeamId?: string
}

/** Where the week on screen came from: just fetched, saved on the phone, some of each, or nowhere yet. */
export type DataSource = 'live' | 'cached' | 'mixed' | 'none'

/** A score call for a game. */
export interface Prediction {
  home: number
  away: number
}
