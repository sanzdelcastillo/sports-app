import type {
  AccessState,
  DestinationId,
  DestinationKind,
  Fixture,
  FixtureBroadcast,
  LeagueId,
  WatchAvailability,
  WatchDestination,
} from '../domain/types'
import { getTeam } from './teams'

export interface Provider {
  id: DestinationId
  name: string
  shortName: string
  url: string
  kind: DestinationKind
  blurb: string
  /** Spanish-language outlet. */
  es?: boolean
}

/**
 * When a human last checked this map against U.S. rights and channel line-ups.
 * Shown in the UI so a stale map is visible instead of silently wrong.
 */
export const RIGHTS_REVIEWED_ON = '2026-12-21'
export const RIGHTS_SEASON = '2026-27'

export const PROVIDERS: Provider[] = [
  /* ---------- Streaming apps ---------- */
  {
    id: 'peacock',
    name: 'Peacock',
    shortName: 'Peacock',
    url: 'https://www.peacocktv.com/sports/premier-league',
    kind: 'subscription',
    blurb: 'About half of Premier League games live, plus every game shown on NBC. Games on USA Network are not here live.',
  },
  {
    id: 'paramount-plus',
    name: 'Paramount+',
    shortName: 'Paramount+',
    url: 'https://www.paramountplus.com/sports/',
    kind: 'subscription',
    blurb: "Champions League, Europa League, Serie A, the Carabao Cup, England's Women's Super League and the Concacaf Champions Cup.",
  },
  {
    id: 'espn-plus',
    name: 'ESPN+ (ESPN Select)',
    shortName: 'ESPN+',
    url: 'https://www.espn.com/watch/',
    kind: 'subscription',
    blurb: 'La Liga, Eredivisie, the FA Cup and Copa del Rey, in the ESPN app.',
  },
  {
    id: 'espn-unlimited',
    name: 'ESPN Unlimited',
    shortName: 'ESPN Unlimited',
    url: 'https://www.espn.com/watch/',
    kind: 'subscription',
    blurb: 'Everything in ESPN+, plus games on ESPN, ESPN2, ESPN Deportes and ABC, in the ESPN app.',
  },
  {
    id: 'apple-tv-mls',
    name: 'Apple TV',
    shortName: 'Apple TV',
    url: 'https://tv.apple.com/us/channel/mls',
    kind: 'subscription',
    blurb: 'Every MLS game and the Leagues Cup, included with a standard Apple TV subscription.',
  },
  {
    id: 'fox',
    name: 'FOX One',
    shortName: 'FOX One',
    url: 'https://www.fox.com/sports/',
    kind: 'subscription',
    blurb: 'Every game on FOX, FS1, FS2 and FOX Deportes: national-team tournaments, European qualifiers and the Concacaf Nations League.',
  },
  {
    id: 'hbo-max',
    name: 'HBO Max',
    shortName: 'HBO Max',
    url: 'https://www.hbomax.com/sports',
    kind: 'subscription',
    blurb: 'U.S. national team games shown on TNT, TBS and truTV.',
  },
  {
    id: 'univision',
    name: 'ViX',
    shortName: 'ViX',
    url: 'https://vix.com/',
    kind: 'subscription',
    es: true,
    blurb: 'In Spanish: most Liga MX clubs, plus games shown on Univision, UniMás and TUDN.',
  },
  {
    id: 'dazn',
    name: 'DAZN',
    shortName: 'DAZN',
    url: 'https://www.dazn.com/',
    kind: 'subscription',
    blurb: 'FIFA Club World Cup and selected Champions League games.',
  },
  {
    id: 'bein',
    name: 'beIN SPORTS',
    shortName: 'beIN',
    url: 'https://www.beinsports.com/us/',
    kind: 'subscription',
    blurb: 'Ligue 1, Copa Libertadores and the Turkish Süper Lig. Also inside Fubo and Fanatiz.',
  },
  {
    id: 'fanatiz',
    name: 'Fanatiz',
    shortName: 'Fanatiz',
    url: 'https://www.fanatiz.com/',
    kind: 'subscription',
    blurb: "The beIN SPORTS channels and Argentina's league, mostly in Spanish.",
  },
  {
    id: 'prime-video',
    name: 'Prime Video',
    shortName: 'Prime Video',
    url: 'https://www.amazon.com/gp/video/storefront',
    kind: 'subscription',
    blurb: 'Friday NWSL games, and a few others a season. Shown on a game when it is listed there.',
  },
  {
    id: 'netflix',
    name: 'Netflix',
    shortName: 'Netflix',
    url: 'https://www.netflix.com/',
    kind: 'subscription',
    blurb: "The Women's World Cup, June 24 to July 25, 2027.",
  },

  /* ---------- TV packages: one tick covers the channels they carry ---------- */
  {
    id: 'youtube-tv',
    name: 'YouTube TV',
    shortName: 'YouTube TV',
    url: 'https://tv.youtube.com/',
    kind: 'bundle',
    blurb: 'Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision.',
  },
  {
    id: 'hulu-live',
    name: 'Hulu + Live TV',
    shortName: 'Hulu Live',
    url: 'https://www.hulu.com/live-tv',
    kind: 'bundle',
    blurb: 'Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision. Includes ESPN+.',
  },
  {
    id: 'fubo',
    name: 'Fubo',
    shortName: 'Fubo',
    url: 'https://www.fubo.tv/',
    kind: 'bundle',
    blurb: 'Carries NBC, CBS, FOX, FS1, the ESPN channels, Telemundo and beIN SPORTS. No USA Network and no TNT.',
  },
  {
    id: 'sling-blue',
    name: 'Sling Blue',
    shortName: 'Sling Blue',
    url: 'https://www.sling.com/',
    kind: 'bundle',
    blurb: 'Carries USA Network, FS1, TNT and TBS. NBC and FOX only in some cities.',
  },
  {
    id: 'sling-orange',
    name: 'Sling Orange',
    shortName: 'Sling Orange',
    url: 'https://www.sling.com/',
    kind: 'bundle',
    blurb: 'Carries ESPN, ESPN2, TNT and TBS.',
  },
  {
    id: 'directv',
    name: 'DIRECTV',
    shortName: 'DIRECTV',
    url: 'https://www.directv.com/',
    kind: 'bundle',
    blurb: 'Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels and TNT.',
  },
  {
    id: 'cable',
    name: 'Cable or satellite TV',
    shortName: 'Cable',
    url: 'https://www.nbcsports.com/soccer/premier-league',
    kind: 'bundle',
    blurb: 'A regular TV package with the main broadcast and sports channels.',
  },

  /* ---------- Free ---------- */
  {
    id: 'fandango',
    name: 'Fandango at Home',
    shortName: 'Fandango',
    url: 'https://athome.fandango.com/',
    kind: 'free',
    blurb: 'Most Bundesliga games, free.',
  },
  {
    id: 'onefootball',
    name: 'OneFootball',
    shortName: 'OneFootball',
    url: 'https://onefootball.com/',
    kind: 'free',
    blurb: 'MLS NEXT Pro, live and free.',
  },
  {
    id: 'tubi',
    name: 'Tubi',
    shortName: 'Tubi',
    url: 'https://tubitv.com/',
    kind: 'free',
    blurb: 'Selected Ligue 1 games from beIN, free.',
  },
  {
    id: 'golazo',
    name: 'CBS Sports Golazo Network',
    shortName: 'Golazo',
    url: 'https://www.cbssports.com/watch/golazo-network/',
    kind: 'free',
    blurb: 'A free soccer channel from CBS with selected live games.',
  },

  /* ---------- TV channels ---------- */
  { id: 'nbc', name: 'NBC', shortName: 'NBC', url: 'https://www.nbcsports.com/soccer/premier-league', kind: 'linear', blurb: 'Broadcast TV. Free with an antenna. Its Premier League games also stream on Peacock.' },
  { id: 'usa-network', name: 'USA Network', shortName: 'USA Network', url: 'https://www.nbcsports.com/soccer/premier-league', kind: 'linear', blurb: 'The cable home of the Premier League: around half the games, not on Peacock live.' },
  { id: 'nbcsn', name: 'NBC Sports Network', shortName: 'NBCSN', url: 'https://www.nbcsports.com/soccer/premier-league', kind: 'linear', blurb: 'Shows some of the games that are otherwise only on Peacock.' },
  { id: 'telemundo', name: 'Telemundo', shortName: 'Telemundo', url: 'https://www.telemundo.com/deportes', kind: 'linear', es: true, blurb: 'In Spanish. Broadcast TV, free with an antenna.' },
  { id: 'universo', name: 'Universo', shortName: 'Universo', url: 'https://www.telemundo.com/deportes', kind: 'linear', es: true, blurb: 'In Spanish. Cable channel from Telemundo.' },
  { id: 'cbs', name: 'CBS', shortName: 'CBS', url: 'https://www.cbssports.com/soccer/', kind: 'linear', blurb: 'Broadcast TV. Free with an antenna.' },
  { id: 'cbs-sports', name: 'CBS Sports Network', shortName: 'CBS Sports Network', url: 'https://www.cbssports.com/soccer/', kind: 'linear', blurb: 'Cable channel with selected Champions League and Serie A games.' },
  { id: 'fox-tv', name: 'FOX', shortName: 'FOX', url: 'https://www.foxsports.com/soccer', kind: 'linear', blurb: 'Broadcast TV. Free with an antenna.' },
  { id: 'fs1', name: 'FS1', shortName: 'FS1', url: 'https://www.foxsports.com/soccer', kind: 'linear', blurb: 'FOX Sports cable channel.' },
  { id: 'fs2', name: 'FS2', shortName: 'FS2', url: 'https://www.foxsports.com/soccer', kind: 'linear', blurb: 'FOX Sports cable channel.' },
  { id: 'fox-deportes', name: 'FOX Deportes', shortName: 'FOX Deportes', url: 'https://www.foxdeportes.com/', kind: 'linear', es: true, blurb: 'In Spanish. FOX Sports cable channel.' },
  { id: 'espn', name: 'ESPN', shortName: 'ESPN', url: 'https://www.espn.com/watch/', kind: 'linear', blurb: 'Cable channel.' },
  { id: 'espn2', name: 'ESPN2', shortName: 'ESPN2', url: 'https://www.espn.com/watch/', kind: 'linear', blurb: 'Cable channel.' },
  { id: 'espn-deportes', name: 'ESPN Deportes', shortName: 'ESPN Deportes', url: 'https://www.espn.com/watch/', kind: 'linear', es: true, blurb: 'In Spanish. Cable channel.' },
  { id: 'abc', name: 'ABC', shortName: 'ABC', url: 'https://www.espn.com/watch/', kind: 'linear', blurb: 'Broadcast TV. Free with an antenna.' },
  { id: 'tnt', name: 'TNT', shortName: 'TNT', url: 'https://www.tntdrama.com/sports', kind: 'linear', blurb: 'Cable channel. Its soccer also streams on HBO Max.' },
  { id: 'tbs', name: 'TBS', shortName: 'TBS', url: 'https://www.tbs.com/sports', kind: 'linear', blurb: 'Cable channel. Its soccer also streams on HBO Max.' },
  { id: 'trutv', name: 'truTV', shortName: 'truTV', url: 'https://www.trutv.com/sports', kind: 'linear', blurb: 'Cable channel. Its soccer also streams on HBO Max.' },
  { id: 'univision-tv', name: 'Univision', shortName: 'Univision', url: 'https://www.tudn.com/', kind: 'linear', es: true, blurb: 'In Spanish. Broadcast TV, free with an antenna.' },
  { id: 'unimas', name: 'UniMás', shortName: 'UniMás', url: 'https://www.tudn.com/', kind: 'linear', es: true, blurb: 'In Spanish. Broadcast TV, free with an antenna.' },
  { id: 'tudn', name: 'TUDN', shortName: 'TUDN', url: 'https://www.tudn.com/', kind: 'linear', es: true, blurb: 'In Spanish. Cable sports channel from Univision.' },
]

export const PROVIDER_BY_ID = Object.fromEntries(PROVIDERS.map((p) => [p.id, p])) as Record<
  DestinationId,
  Provider
>

/**
 * Which apps and TV packages carry each channel or service, checked December 2026.
 * Only firm, base-plan carriage is listed: add-ons and "some cities" are left out so a tick never over-promises.
 * TV line-ups change often — the Apps screen says so.
 */
export const CARRIED_BY: Partial<Record<DestinationId, DestinationId[]>> = {
  nbc: ['youtube-tv', 'hulu-live', 'fubo', 'directv', 'cable'],
  'usa-network': ['youtube-tv', 'hulu-live', 'sling-blue', 'directv', 'cable'],
  nbcsn: ['youtube-tv', 'fubo'],
  telemundo: ['youtube-tv', 'hulu-live', 'fubo', 'cable'],
  universo: ['hulu-live', 'fubo'],
  cbs: ['youtube-tv', 'hulu-live', 'fubo', 'directv', 'cable'],
  'cbs-sports': ['youtube-tv', 'hulu-live', 'fubo'],
  'fox-tv': ['fox', 'youtube-tv', 'hulu-live', 'fubo', 'directv', 'cable'],
  fs1: ['fox', 'youtube-tv', 'hulu-live', 'fubo', 'sling-blue', 'directv', 'cable'],
  fs2: ['fox', 'youtube-tv', 'hulu-live', 'fubo'],
  'fox-deportes': ['fox'],
  espn: ['espn-unlimited', 'youtube-tv', 'hulu-live', 'fubo', 'sling-orange', 'directv', 'cable'],
  espn2: ['espn-unlimited', 'youtube-tv', 'hulu-live', 'fubo', 'sling-orange', 'directv', 'cable'],
  'espn-deportes': ['espn-unlimited'],
  abc: ['espn-unlimited', 'youtube-tv', 'hulu-live', 'fubo', 'directv', 'cable'],
  tnt: ['hbo-max', 'youtube-tv', 'hulu-live', 'sling-blue', 'sling-orange', 'directv', 'cable'],
  tbs: ['hbo-max', 'youtube-tv', 'hulu-live', 'sling-blue', 'sling-orange', 'directv', 'cable'],
  trutv: ['hbo-max', 'youtube-tv', 'hulu-live', 'sling-blue', 'directv', 'cable'],
  'univision-tv': ['univision', 'youtube-tv', 'hulu-live', 'cable'],
  unimas: ['univision', 'youtube-tv', 'hulu-live'],
  tudn: ['univision', 'youtube-tv', 'hulu-live'],
  // Services that sit inside other services.
  'espn-plus': ['espn-unlimited', 'hulu-live', 'fubo', 'directv'],
  bein: ['fubo', 'fanatiz'],
}

/** How a competition's usual home is described when the game itself is not listed yet. */
interface Route {
  id: DestinationId
  /** Carries only selected games; never claims a game on its own. */
  some?: boolean
  /**
   * The broadcaster splits each round across these outlets and names the outlet for a game
   * only a week or so ahead. Until then the game is "not set yet" unless the user has all of them.
   */
  split?: boolean
}

const one = (id: DestinationId): Route => ({ id })
const some = (id: DestinationId): Route => ({ id, some: true })
const split = (id: DestinationId): Route => ({ id, split: true })

/** FOX Sports spreads these competitions across FOX, FS1 and FS2 (all of them inside FOX One). */
const FOX_SPLIT: Route[] = [split('fs1'), split('fs2'), split('fox-tv'), some('univision')]

/**
 * U.S. rights map for the season above — used only when the game itself has no listing yet.
 * First entry is the usual home. Rights change — treat as guidance, not a guarantee.
 */
const LEAGUE_ROUTES: Partial<Record<LeagueId, Route[]>> = {
  mls: [one('apple-tv-mls'), some('fs1')],
  // NBC splits every round: roughly half on Peacock, half on USA Network, a few on NBC (which Peacock also streams).
  epl: [split('peacock'), split('usa-network'), some('nbc'), some('telemundo'), some('universo')],
  laliga: [one('espn-plus'), some('espn-deportes')],
  seriea: [one('paramount-plus'), some('cbs-sports')],
  ligue1: [one('bein'), some('tubi')],
  ucl: [one('paramount-plus'), some('cbs-sports'), some('dazn'), some('univision')],
  bundesliga: [one('fandango'), some('usa-network')],
  eredivisie: [one('espn-plus')],
  primeira: [one('paramount-plus')],
  // Cups and continental competitions
  eflcup: [one('paramount-plus')],
  facup: [one('espn-plus')],
  communityshield: [one('espn-plus')],
  uel: [one('paramount-plus'), some('cbs-sports'), some('univision')],
  uecl: [one('paramount-plus'), some('univision')],
  uefasupercup: [one('paramount-plus')],
  copadelrey: [one('espn-plus'), some('espn-deportes')],
  supercopa: [one('espn-plus')],
  coppaitalia: [one('paramount-plus')],
  supercoppa: [one('paramount-plus')],
  dfbpokal: [one('espn-plus')],
  leaguescup: [one('apple-tv-mls'), some('univision')],
  usopencup: [one('paramount-plus')],
  brasileirao: [one('paramount-plus')],
  spfl: [one('paramount-plus')],
  superlig: [one('bein')],
  argprimera: [one('paramount-plus'), some('fanatiz')],
  saudipro: [one('fubo')],
  // England's second division: selected games only, so nothing is claimed until a game is listed.
  championship: [some('paramount-plus'), some('cbs-sports')],
  // Women's competitions
  wsl: [one('paramount-plus'), some('cbs-sports')],
  wwc: [one('netflix')],
  uwcl: [one('paramount-plus'), some('cbs-sports'), some('espn-plus')],
  // National-team competitions
  worldcup: [split('fox-tv'), split('fs1'), some('telemundo')],
  euros: FOX_SPLIT,
  copaamerica: [],
  goldcup: FOX_SPLIT,
  uefanations: FOX_SPLIT,
  concacafnations: FOX_SPLIT,
  // CBS and Paramount+ hold the Champions Cup from the 2027 edition (first games in February) through 2030.
  concacafcc: [one('paramount-plus'), some('cbs'), some('cbs-sports')],
  wcquefa: FOX_SPLIT,
  wcqconcacaf: [one('paramount-plus')],
  wcqconmebol: [],
  clubworldcup: [one('dazn')],
  libertadores: [one('bein')],
}

/** Liga MX sells its U.S. rights club by club, so the home club decides. */
function ligaMxRoutes(fixture: Fixture): Route[] {
  const home = (getTeam(fixture.homeTeamId)?.name ?? '').toLowerCase()
  if (/monterrey|tijuana|santos/.test(home)) return [split('fs1'), split('fs2'), split('fox-deportes')]
  if (/guadalajara|chivas/.test(home)) return [one('telemundo'), some('universo')]
  return [one('univision'), some('tudn'), some('paramount-plus')]
}

/** National-team friendlies: only the two federations with a steady U.S. home are mapped. */
function friendlyRoutes(fixture: Fixture): Route[] {
  const names = [getTeam(fixture.homeTeamId)?.name, getTeam(fixture.awayTeamId)?.name].map((n) => (n ?? '').toLowerCase())
  if (names[0] === 'usa') return [split('tnt'), split('tbs'), split('trutv'), some('telemundo'), some('universo')]
  if (names.includes('mexico')) return [one('univision'), some('tudn')]
  return []
}

function leagueRoutes(fixture: Fixture): Route[] {
  if (fixture.leagueId === 'ligamx') return ligaMxRoutes(fixture)
  if (/^friendl/i.test(fixture.leagueName)) return friendlyRoutes(fixture)
  if (/mls next pro/i.test(fixture.leagueName)) return [one('onefootball')]
  return LEAGUE_ROUTES[fixture.leagueId] ?? []
}

/** Every outlet the competition map can name — for the hygiene check. */
export function mappedRouteIds(): DestinationId[] {
  const ids = new Set<DestinationId>()
  for (const routes of Object.values(LEAGUE_ROUTES)) for (const r of routes ?? []) ids.add(r.id)
  return [...ids]
}

/** Names the listings feed uses → our ids. Anything else is shown under its listed name. */
const LISTING_NAMES: Record<string, DestinationId> = {
  peacock: 'peacock',
  nbc: 'nbc',
  'usa net': 'usa-network',
  'usa network': 'usa-network',
  usa: 'usa-network',
  nbcsn: 'nbcsn',
  'nbc sports network': 'nbcsn',
  tele: 'telemundo',
  telemundo: 'telemundo',
  universo: 'universo',
  'paramount+': 'paramount-plus',
  cbs: 'cbs',
  cbssn: 'cbs-sports',
  'cbs sports network': 'cbs-sports',
  golazo: 'golazo',
  'cbs sports golazo network': 'golazo',
  'espn+': 'espn-plus',
  'espn select': 'espn-plus',
  'espn unlimited': 'espn-unlimited',
  'espn unlmtd': 'espn-unlimited',
  espn: 'espn',
  espn2: 'espn2',
  'espn deportes': 'espn-deportes',
  abc: 'abc',
  fox: 'fox-tv',
  fs1: 'fs1',
  fs2: 'fs2',
  'fox deportes': 'fox-deportes',
  'fox one': 'fox',
  'apple tv': 'apple-tv-mls',
  'apple tv+': 'apple-tv-mls',
  'mls season pass': 'apple-tv-mls',
  'bein sports': 'bein',
  bein: 'bein',
  fandango: 'fandango',
  tnt: 'tnt',
  tbs: 'tbs',
  trutv: 'trutv',
  'hbo max': 'hbo-max',
  max: 'hbo-max',
  univision: 'univision-tv',
  unimas: 'unimas',
  'unimás': 'unimas',
  tudn: 'tudn',
  vix: 'univision',
  dazn: 'dazn',
  'prime video': 'prime-video',
  'amazon prime video': 'prime-video',
  netflix: 'netflix',
  tubi: 'tubi',
  onefootball: 'onefootball',
  fanatiz: 'fanatiz',
  fubo: 'fubo',
  'fubo sports': 'fubo',
}

/** Turn a name from the listings feed into a broadcast entry. */
export function broadcastFromListing(name: string): FixtureBroadcast | null {
  const clean = name.trim()
  if (!clean) return null
  const id = LISTING_NAMES[clean.toLowerCase()]
  return id ? { id } : { id: 'other-tv', name: clean }
}

/** Destination badge — not the match ● LIVE pill. Live only when the match is in progress. */
export function availabilityFor(status: Fixture['status']): WatchAvailability {
  if (status === 'final') return 'replay'
  if (status === 'live') return 'live'
  if (status === 'scheduled') return 'upcoming'
  return 'unknown'
}

function listNames(ids: DestinationId[], max = 5): string {
  const names = ids.slice(0, max).map((id) => PROVIDER_BY_ID[id]?.name ?? id)
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`
}

interface Reach {
  owned: boolean
  via?: Provider
}

/**
 * A channel is watched inside the TV package that carries it. A streaming service that comes included
 * with a package (ESPN+ with Hulu + Live TV, Fubo or DIRECTV) is still watched in its own app, signed in
 * with that package — so the button keeps pointing at the service.
 */
const WATCHED_IN_OWN_APP = new Set<DestinationId>(['espn-plus'])

/** Can the user reach this outlet — ticked directly, or through an app or TV package that carries it? */
function reach(id: DestinationId, owned: Set<DestinationId>): Reach {
  if (owned.has(id)) return { owned: true }
  const carrier = (CARRIED_BY[id] ?? []).find((c) => owned.has(c))
  return carrier ? { owned: true, via: PROVIDER_BY_ID[carrier] } : { owned: false }
}

function noteFor(d: WatchDestination): string {
  const lead = d.es ? 'Spanish-language. ' : ''
  if (d.some) return `${lead}Shows some games of this competition. Not confirmed for this one.`
  if (d.kind === 'free') return `${lead}No subscription needed.`
  if (d.owned && d.via && WATCHED_IN_OWN_APP.has(d.id)) {
    return `${lead}Included with ${d.via.shortName}, which you marked as yours. Watch in the ${d.shortName.replace('+', '')} app, signed in with ${d.via.shortName}.`
  }
  if (d.owned && d.via) return `${lead}On ${d.via.shortName}, which you marked as yours. We can't check your account.`
  if (d.owned) return `${lead}On a service you marked as yours. We can't check your account.`
  if (d.carriers?.length) {
    return d.kind === 'linear'
      ? `${lead}A TV channel. Carried by ${d.carriers.join(', ')}.`
      : `${lead}Not in your apps. Also inside ${d.carriers.join(', ')}.`
  }
  if (d.id === 'other-tv') return `${lead}Named in the listing for this game. We don't know this outlet well enough to say what it costs.`
  return d.kind === 'linear' ? `${lead}A TV channel. Needs an antenna or a TV package.` : `${lead}Not in your apps.`
}

interface Plan {
  destinations: WatchDestination[]
  /** Came from the listing for this exact game. */
  listed: boolean
  /** Outlets the broadcaster will choose between; empty once the game is listed or when there is one home. */
  splitIds: DestinationId[]
}

function plan(fixture: Fixture, subscribed: DestinationId[]): Plan {
  const owned = new Set(subscribed)
  const listed = Boolean(fixture.broadcasts?.length)
  let routes: (Route & { name?: string })[]

  if (listed) {
    routes = fixture.broadcasts!.map((b) => ({ id: b.id, name: b.name }))
    // NBC's Premier League games also stream on Peacock, which the listing leaves out.
    if (fixture.leagueId === 'epl' && routes.some((r) => r.id === 'nbc') && !routes.some((r) => r.id === 'peacock')) {
      routes.push({ id: 'peacock' })
    }
    // A list we read by hand names the English channel only, so keep the usual Spanish ones as "selected games".
    if (fixture.broadcasts!.some((b) => b.by)) {
      for (const r of leagueRoutes(fixture)) if (r.some && PROVIDER_BY_ID[r.id]?.es && !routes.some((x) => x.id === r.id)) routes.push(r)
    }
  } else {
    routes = leagueRoutes(fixture)
  }

  const availability = routes.length ? availabilityFor(fixture.status) : 'unknown'
  const seen = new Set<string>()
  const destinations: WatchDestination[] = []
  for (const route of routes) {
    const key = route.id === 'other-tv' ? `other:${route.name}` : route.id
    if (seen.has(key)) continue
    seen.add(key)
    const provider = PROVIDER_BY_ID[route.id]
    const how = route.id === 'other-tv' ? { owned: false } : reach(route.id, owned)
    const dest: WatchDestination = {
      id: route.id,
      name: provider?.name ?? route.name ?? 'TV',
      shortName: provider?.shortName ?? route.name ?? 'TV',
      url: provider?.url ?? 'https://www.google.com/search?q=' + encodeURIComponent(`${route.name ?? ''} live stream`),
      kind: provider?.kind ?? 'linear',
      availability,
      note: '',
      owned: how.owned && !route.some,
      via: how.owned && how.via && !route.some ? { id: how.via.id, shortName: how.via.shortName, url: how.via.url } : undefined,
      carriers: (CARRIED_BY[route.id] ?? []).map((c) => PROVIDER_BY_ID[c].shortName),
      es: provider?.es,
      some: route.some,
      listed: listed && !route.some,
    }
    dest.note = noteFor(dest)
    destinations.push(dest)
  }

  // Order: yours in English (an app before a TV channel), free, yours in Spanish, the rest as mapped —
  // selected-games outlets last.
  const rank = (d: WatchDestination) =>
    d.some ? 6 : d.owned && !d.es ? (d.kind === 'linear' ? 1 : 0) : d.kind === 'free' && !d.es ? 2 : d.owned ? 3 : d.es ? 5 : 4
  const ordered = destinations.map((d, i) => ({ d, i })).sort((a, b) => rank(a.d) - rank(b.d) || a.i - b.i).map((x) => x.d)

  const splitIds = listed ? [] : routes.filter((r) => r.split).map((r) => r.id)
  return { destinations: ordered, listed, splitIds }
}

const UNKNOWN = (fixture: Fixture): WatchDestination => ({
  id: 'unknown',
  name: 'Unknown',
  shortName: 'Unknown',
  url: 'https://www.google.com/search?q=' + encodeURIComponent(`${fixture.leagueName} where to watch`),
  kind: 'subscription',
  availability: 'unknown',
  note: 'No U.S. channel or app has been listed for this game yet.',
})

export function destinationsForFixture(fixture: Fixture, subscribed: DestinationId[]): WatchDestination[] {
  const { destinations } = plan(fixture, subscribed)
  return destinations.length ? destinations : [UNKNOWN(fixture)]
}

export interface Access {
  state: AccessState
  /** The outlet the chip is about (the channel or app carrying the game). */
  destination: WatchDestination
  /** Short chip copy, e.g. "In your apps · Peacock" */
  label: string
  /** Where the button should take the fan: the app or TV package they have, else the outlet itself. */
  openName: string
  openUrl: string
  /** Plain words for share text and alerts, e.g. "USA Network (on YouTube TV)". */
  where: string
}

function access(state: AccessState, destination: WatchDestination, label: string, where = destination.shortName): Access {
  const open = state === 'owned' && destination.via && !WATCHED_IN_OWN_APP.has(destination.id) ? destination.via : destination
  return { state, destination, label, openName: open.shortName, openUrl: open.url, where }
}

/**
 * What the user's own service list says about this fixture.
 * Self-reported: "owned" means the user ticked the service (or a TV package carrying it), nothing more.
 */
export function accessFor(fixture: Fixture, subscribed: DestinationId[]): Access {
  const { destinations, splitIds } = plan(fixture, subscribed)
  if (destinations.length === 0) {
    return access('unknown', UNKNOWN(fixture), 'No U.S. listing yet', 'not confirmed yet')
  }
  const full = destinations.filter((d) => !d.some)

  // The broadcaster has not picked the outlet yet: only "yours" if every possible outlet is.
  const options = full.filter((d) => splitIds.includes(d.id))
  if (options.length) {
    const names = options.map((d) => d.shortName)
    const either = names.length > 2 ? `${names.slice(0, 2).join(', ')} or ${names[2]}` : names.join(' or ')
    if (options.every((d) => d.owned)) {
      // One app or package covering every outlet (FOX One for FS1/FS2/FOX) reads better than the channel list.
      const carrier = options[0].via?.shortName
      const sameCarrier = Boolean(carrier) && options.every((d) => d.via?.shortName === carrier)
      const label = sameCarrier ? carrier! : names.slice(0, 2).join(' or ')
      return access('owned', options[0], `In your apps · ${label}`, sameCarrier ? `${either} (on ${carrier})` : either)
    }
    const first = options.find((d) => d.owned) ?? options[0]
    return access('pending', first, `${names.slice(0, 2).join(' or ')} · not set yet`, `${either} (channel not set yet)`)
  }

  const spanish = (d: WatchDestination) => (d.es ? ' (Spanish)' : '')
  const whereOf = (d: WatchDestination) =>
    (d.via ? `${d.shortName} (${WATCHED_IN_OWN_APP.has(d.id) ? 'with' : 'on'} ${d.via.shortName})` : d.shortName) + spanish(d)

  const mine = full.find((d) => d.owned && !d.es) ?? null
  if (mine) return access('owned', mine, `In your apps · ${mine.shortName}`, whereOf(mine))
  const free = full.find((d) => d.kind === 'free' && !d.es)
  if (free) return access('free', free, `Free on ${free.shortName}`, free.shortName)
  const mineEs = full.find((d) => d.owned)
  if (mineEs) return access('owned', mineEs, `In your apps · ${mineEs.shortName}${spanish(mineEs)}`, whereOf(mineEs))
  const freeEs = full.find((d) => d.kind === 'free')
  if (freeEs) return access('free', freeEs, `Free on ${freeEs.shortName}${spanish(freeEs)}`, whereOf(freeEs))

  // Nothing of theirs: name what they'd need — an English streaming app first, then an English channel.
  const need = full.find((d) => !d.es && d.kind !== 'linear') ?? full.find((d) => !d.es) ?? full[0]
  if (!need) {
    // Only "selected games" outlets are known and none is listed for this game.
    return access('unknown', UNKNOWN(fixture), 'No U.S. listing yet', 'not confirmed yet')
  }
  if (need.id === 'other-tv') return access('missing', need, `On ${need.shortName}`, whereOf(need))
  return access('missing', need, `Needs ${need.shortName}${spanish(need)}`, whereOf(need))
}

export function primaryDestination(fixture: Fixture, subscribed: DestinationId[]): WatchDestination {
  return accessFor(fixture, subscribed).destination
}

const shortDay = (day: string) => new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))

/** One line for the Watch tab: how sure the list is. */
export function listingNote(fixture: Fixture): string {
  const read = fixture.broadcasts?.find((b) => b.by)
  if (read) return `From ${read.by}'s own schedule${read.checked ? `, read on ${shortDay(read.checked)}` : ''}.`
  if (fixture.broadcasts?.length) return 'Listed for this game.'
  const routes = leagueRoutes(fixture)
  if (routes.some((r) => r.split) && fixture.status === 'scheduled') {
    return 'The broadcaster has not said which of these gets this game yet. That usually comes about a week ahead.'
  }
  if (routes.length && routes.every((r) => r.some)) return 'Only some games of this competition are shown in the U.S., and this one is not listed yet.'
  if (!routes.length) return ''
  return fixture.status === 'scheduled' ? "This competition's usual U.S. home. The listing for this game is not out yet." : "This competition's usual U.S. home. No listing named a channel for this game."
}

/** Where the Watch tab's button should go for one outlet: the package carrying a channel, else the outlet itself. */
export function openTarget(d: WatchDestination): { shortName: string; url: string } {
  return d.owned && d.via && !WATCHED_IN_OWN_APP.has(d.id) ? d.via : d
}

/** Apps and TV packages that carry a channel, as a sentence fragment ("YouTube TV, Fubo or cable"). */
export function carriersText(id: DestinationId): string {
  return listNames(CARRIED_BY[id] ?? [], 6)
}

export interface Coverage {
  total: number
  owned: number
  free: number
  missing: number
  pending: number
  unknown: number
  /** Services that would cover the "missing" games, most useful first. */
  gaps: { id: DestinationId; shortName: string; games: number }[]
}

/** Roll-up for the My Week hero: how many upcoming games the user can already reach. */
export function coverageFor(fixtures: Fixture[], subscribed: DestinationId[]): Coverage {
  const counts: Record<AccessState, number> = { owned: 0, free: 0, missing: 0, pending: 0, unknown: 0 }
  const gapMap = new Map<string, { id: DestinationId; shortName: string; games: number }>()
  for (const fixture of fixtures) {
    const a = accessFor(fixture, subscribed)
    counts[a.state] += 1
    if (a.state === 'missing') {
      const key = a.destination.shortName
      const entry = gapMap.get(key) ?? { id: a.destination.id, shortName: a.destination.shortName, games: 0 }
      entry.games += 1
      gapMap.set(key, entry)
    }
  }
  const gaps = [...gapMap.values()].sort((a, b) => b.games - a.games)
  return { total: fixtures.length, ...counts, gaps }
}
