import type { DestinationId, LeagueId } from '../../domain/types'
import { every, one, some, split, type Provider, type RightsBook, type Route } from './types'

/** The United States. The only country here where each game's own channel is published (services/broadcasts.ts). */

const PROVIDERS: Provider[] = [
  /* ---------- Streaming apps ---------- */
  {
    id: 'peacock',
    name: 'Peacock',
    shortName: 'Peacock',
    url: 'https://www.peacocktv.com/sports/premier-league',
    app: 'https://www.peacocktv.com/watch/home',
    kind: 'subscription',
    esIn: ['seriea', 'bundesliga', 'coppaitalia', 'supercoppa', 'ligamx'],
    blurb: 'About half of Premier League games live, plus every game shown on NBC, but not those on USA Network. In Spanish: every Serie A and Bundesliga game, and Chivas, Tigres and Juárez at home.',
  },
  {
    id: 'paramount-plus',
    name: 'Paramount+',
    shortName: 'Paramount+',
    url: 'https://www.paramountplus.com/sports/',
    app: 'https://www.paramountplus.com/',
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
    both: ['laliga'],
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
    both: ['mls'],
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
    app: 'https://vix.com/deportes',
    kind: 'subscription',
    es: true,
    blurb: 'In Spanish: most Liga MX games of fourteen clubs, and games shown on Univision and UniMás. Some are only on the TUDN channel.',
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
    app: 'https://www.primevideo.com/',
    kind: 'subscription',
    blurb: 'Friday NWSL games, and a few others a season. Shown on a game when it is listed there.',
  },
  {
    id: 'netflix',
    name: 'Netflix',
    shortName: 'Netflix',
    url: 'https://www.netflix.com/',
    app: 'https://www.netflix.com/browse',
    kind: 'subscription',
    blurb: "The Women's World Cup, June 24 to July 25, 2027.",
  },

  /* ---------- TV packages: one tick covers the channels they carry ---------- */
  {
    id: 'youtube-tv',
    name: 'YouTube TV',
    shortName: 'YouTube TV',
    url: 'https://tv.youtube.com/',
    app: 'https://tv.youtube.com/live',
    kind: 'bundle',
    blurb: 'Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels, TNT, Telemundo and Univision.',
  },
  {
    id: 'hulu-live',
    name: 'Hulu + Live TV',
    shortName: 'Hulu Live',
    url: 'https://www.hulu.com/live-tv',
    app: 'https://www.hulu.com/hub/sports',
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
    app: 'https://watch.sling.com/',
    kind: 'bundle',
    blurb: 'Carries USA Network, FS1, TNT and TBS. NBC and FOX only in some cities.',
  },
  {
    id: 'sling-orange',
    name: 'Sling Orange',
    shortName: 'Sling Orange',
    url: 'https://www.sling.com/',
    app: 'https://watch.sling.com/',
    kind: 'bundle',
    blurb: 'Carries ESPN, ESPN2, TNT and TBS.',
  },
  {
    id: 'directv',
    name: 'DIRECTV',
    shortName: 'DIRECTV',
    url: 'https://www.directv.com/',
    app: 'https://stream.directv.com/',
    kind: 'bundle',
    blurb: 'Carries NBC, USA Network, CBS, FOX, FS1, the ESPN channels and TNT.',
  },
  {
    id: 'cable',
    name: 'Cable or satellite TV',
    shortName: 'Cable',
    url: 'https://www.nbcsports.com/soccer/premier-league',
    channelApps: true,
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
    app: 'https://onefootball.com/en/matches',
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
    blurb: 'A free soccer channel from CBS with selected live games, some Liga MX in English among them.',
  },
  {
    id: 'telemundo-ahora',
    name: 'Telemundo Deportes Ahora',
    shortName: 'Telemundo Deportes Ahora',
    url: 'https://www.telemundo.com/deportes',
    kind: 'free',
    es: true,
    blurb: 'In Spanish: a free sports channel from Telemundo with a Serie A or Bundesliga game on some weekends.',
  },

  /* ---------- TV channels ---------- */
  { id: 'nbc', name: 'NBC', shortName: 'NBC', url: 'https://www.nbcsports.com/soccer/premier-league', app: 'https://www.nbc.com/live', kind: 'linear', antenna: true, blurb: 'Broadcast TV. Free with an antenna. Its Premier League games also stream on Peacock.' },
  { id: 'usa-network', name: 'USA Network', shortName: 'USA Network', url: 'https://www.nbcsports.com/soccer/premier-league', app: 'https://www.usanetwork.com/', kind: 'linear', blurb: 'The cable home of the Premier League: around half the games, not on Peacock live.' },
  { id: 'nbcsn', name: 'NBC Sports Network', shortName: 'NBCSN', url: 'https://www.nbcsports.com/soccer/premier-league', kind: 'linear', blurb: 'Shows some of the games that are otherwise only on Peacock.' },
  { id: 'telemundo', name: 'Telemundo', shortName: 'Telemundo', url: 'https://www.telemundo.com/deportes', kind: 'linear', antenna: true, es: true, blurb: 'In Spanish. Broadcast TV, free with an antenna. Premier League, Serie A, Bundesliga and Liga MX games.' },
  { id: 'universo', name: 'Universo', shortName: 'Universo', url: 'https://www.telemundo.com/deportes', kind: 'linear', es: true, blurb: 'In Spanish. Cable channel from Telemundo.' },
  { id: 'cbs', name: 'CBS', shortName: 'CBS', url: 'https://www.cbssports.com/soccer/', kind: 'linear', antenna: true, blurb: 'Broadcast TV. Free with an antenna.' },
  { id: 'cbs-sports', name: 'CBS Sports Network', shortName: 'CBS Sports Network', url: 'https://www.cbssports.com/soccer/', kind: 'linear', blurb: 'Cable channel with selected Champions League and Serie A games.' },
  { id: 'fox-tv', name: 'FOX', shortName: 'FOX', url: 'https://www.foxsports.com/soccer', app: 'https://www.foxsports.com/live/fox', kind: 'linear', antenna: true, blurb: 'Broadcast TV. Free with an antenna.' },
  { id: 'fs1', name: 'FS1', shortName: 'FS1', url: 'https://www.foxsports.com/soccer', app: 'https://www.foxsports.com/live/fs1', kind: 'linear', blurb: 'FOX Sports cable channel.' },
  { id: 'fs2', name: 'FS2', shortName: 'FS2', url: 'https://www.foxsports.com/soccer', app: 'https://www.foxsports.com/live/fs2', kind: 'linear', blurb: 'FOX Sports cable channel.' },
  { id: 'fox-deportes', name: 'FOX Deportes', shortName: 'FOX Deportes', url: 'https://www.foxdeportes.com/', kind: 'linear', es: true, blurb: 'In Spanish. FOX Sports cable channel.' },
  { id: 'espn', name: 'ESPN', shortName: 'ESPN', url: 'https://www.espn.com/watch/', kind: 'linear', blurb: 'Cable channel.' },
  { id: 'espn2', name: 'ESPN2', shortName: 'ESPN2', url: 'https://www.espn.com/watch/', kind: 'linear', blurb: 'Cable channel.' },
  { id: 'espn-deportes', name: 'ESPN Deportes', shortName: 'ESPN Deportes', url: 'https://www.espn.com/watch/', kind: 'linear', es: true, blurb: 'In Spanish. Cable channel.' },
  { id: 'abc', name: 'ABC', shortName: 'ABC', url: 'https://www.espn.com/watch/', kind: 'linear', antenna: true, blurb: 'Broadcast TV. Free with an antenna.' },
  { id: 'tnt', name: 'TNT', shortName: 'TNT', url: 'https://www.tntdrama.com/sports', kind: 'linear', blurb: 'Cable channel. Its soccer also streams on HBO Max.' },
  { id: 'tbs', name: 'TBS', shortName: 'TBS', url: 'https://www.tbs.com/sports', kind: 'linear', blurb: 'Cable channel. Its soccer also streams on HBO Max.' },
  { id: 'trutv', name: 'truTV', shortName: 'truTV', url: 'https://www.trutv.com/sports', kind: 'linear', blurb: 'Cable channel. Its soccer also streams on HBO Max.' },
  { id: 'univision-tv', name: 'Univision', shortName: 'Univision', url: 'https://www.tudn.com/', kind: 'linear', antenna: true, es: true, blurb: 'In Spanish. Broadcast TV, free with an antenna.' },
  { id: 'unimas', name: 'UniMás', shortName: 'UniMás', url: 'https://www.tudn.com/', kind: 'linear', antenna: true, es: true, blurb: 'In Spanish. Broadcast TV, free with an antenna.' },
  { id: 'tudn', name: 'TUDN', shortName: 'TUDN', url: 'https://www.tudn.com/', kind: 'linear', es: true, blurb: 'In Spanish. Cable sports channel from Univision.' },
]

/**
 * Which apps and TV packages carry each channel or service, checked December 2026.
 * Only firm, base-plan carriage is listed: add-ons and "some cities" are left out so a tick never over-promises.
 * TV line-ups change often — the Apps screen says so.
 */
const CARRIED_BY: Partial<Record<DestinationId, DestinationId[]>> = {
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
  'fox-deportes': ['fox', 'fubo'],
  espn: ['espn-unlimited', 'youtube-tv', 'hulu-live', 'fubo', 'sling-orange', 'directv', 'cable'],
  espn2: ['espn-unlimited', 'youtube-tv', 'hulu-live', 'fubo', 'sling-orange', 'directv', 'cable'],
  'espn-deportes': ['espn-unlimited'],
  abc: ['espn-unlimited', 'youtube-tv', 'hulu-live', 'fubo', 'directv', 'cable'],
  tnt: ['hbo-max', 'youtube-tv', 'hulu-live', 'sling-blue', 'sling-orange', 'directv', 'cable'],
  tbs: ['hbo-max', 'youtube-tv', 'hulu-live', 'sling-blue', 'sling-orange', 'directv', 'cable'],
  trutv: ['hbo-max', 'youtube-tv', 'hulu-live', 'sling-blue', 'directv', 'cable'],
  'univision-tv': ['univision', 'youtube-tv', 'hulu-live', 'cable'],
  unimas: ['univision', 'youtube-tv', 'hulu-live'],
  // Not inside ViX: TelevisaUnivision's own schedules name games that are on TUDN alone.
  tudn: ['youtube-tv', 'hulu-live'],
  // Services that sit inside other services.
  'espn-plus': ['espn-unlimited', 'hulu-live', 'fubo', 'directv'],
  bein: ['fubo', 'fanatiz'],
}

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
  // Telemundo has Italy and Germany in Spanish through 2029, and Peacock streams every one of those league games.
  seriea: [one('paramount-plus'), every('peacock'), some('cbs-sports'), some('telemundo'), some('universo')],
  ligue1: [one('bein'), some('tubi')],
  ucl: [one('paramount-plus'), some('cbs-sports'), some('dazn'), some('univision')],
  bundesliga: [one('fandango'), every('peacock'), some('usa-network'), some('telemundo'), some('universo')],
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
  coppaitalia: [one('paramount-plus'), some('peacock'), some('telemundo')],
  supercoppa: [one('paramount-plus'), some('peacock'), some('telemundo')],
  dfbpokal: [one('espn-plus')],
  leaguescup: [one('apple-tv-mls'), some('univision')],
  usopencup: [one('paramount-plus')],
  brasileirao: [one('paramount-plus')],
  spfl: [one('paramount-plus')],
  superlig: [one('bein')],
  argprimera: [one('paramount-plus'), some('fanatiz')],
  saudipro: [one('fubo')],
  // MLS NEXT Pro.
  l909: [one('onefootball')],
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

export const US: RightsBook = {
  country: 'us',
  name: 'United States',
  place: 'the U.S.',
  season: '2026-27',
  reviewedOn: '2026-12-22',
  voices: ['en', 'es'],
  perGame: true,
  named: [],
  noListing: 'No U.S. listing yet',
  usual: "This competition's usual U.S. home.",
  providers: PROVIDERS,
  carriedBy: CARRIED_BY,
  // A streaming service that comes included with a package (ESPN+ with Hulu + Live TV, Fubo or DIRECTV) is still
  // watched in its own app, signed in with that package, so the button keeps pointing at the service.
  ownApp: ['espn-plus'],
  map: LEAGUE_ROUTES,
  // Liga MX sells its U.S. rights club by club. Checked December 22, 2026 for the Clausura 2027 against Telemundo's own
  // calendar (December 13), TelevisaUnivision's list of fourteen clubs and its weekly schedules, and FOX One's games.
  byClub: {
    ligamx: [
      { clubs: ['Chivas', 'Tigres', 'Juárez'], match: /guadalajara|chivas|tigres|juarez/, routes: [every('peacock'), split('telemundo'), split('universo')] },
      { clubs: ['Necaxa'], match: /necaxa/, routes: [one('fox-deportes')] },
      // TelevisaUnivision has the other fourteen, and puts each game on ViX, on TUDN, or on both. CBS adds some in English.
      { clubs: [], match: /./, routes: [split('univision'), split('tudn'), some('univision-tv'), some('unimas'), some('golazo'), some('cbs-sports')] },
    ],
  },
  friendlies: [
    { label: 'USA friendlies at home', covers: (home) => home === 'usa', routes: [split('tnt'), split('tbs'), split('trutv'), some('telemundo'), some('universo')] },
    { label: "Mexico's friendlies", covers: (home, away) => home === 'mexico' || away === 'mexico', routes: [one('univision'), some('tudn')] },
  ],
  // Homes that the listings name game by game.
  alsoShown: ['ligamx', 'nwsl', 'wusl', 'femenil', 'sudamericana', 'l10', 'l667'],
}
