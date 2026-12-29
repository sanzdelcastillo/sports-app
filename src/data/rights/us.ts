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
    blurb: 'Every game on FOX, FS1, FS2 and FOX Deportes: national-team tournaments, European qualifiers, the Concacaf Nations League and selected Saudi Pro League games.',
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
    blurb: 'In Spanish: most Liga MX games of fourteen clubs, Copa Libertadores from 2027, and games shown on Univision and UniMás. Some are only on the TUDN channel.',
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
    url: 'https://www.beinsports.com/en-us',
    kind: 'subscription',
    blurb: "The TV channel, in English and in Spanish: the big games of Ligue 1, Portugal's league and the Turkish Süper Lig. Also inside Fubo and Fanatiz.",
  },
  {
    // Its own app. It has the TV channel too, and every game that finds no room there. Anyone whose TV package has the
    // channel signs in with that (beIN's help pages, October 1, 2026).
    id: 'bein-connect',
    name: 'beIN SPORTS CONNECT',
    shortName: 'beIN CONNECT',
    url: 'https://connect.beinsports.com/',
    kind: 'subscription',
    blurb: "beIN's app: every game of Ligue 1, Portugal's league and the Turkish Süper Lig, also those that are not on TV. Included with the beIN SPORTS channel.",
  },
  {
    id: 'fanatiz',
    name: 'Fanatiz',
    shortName: 'Fanatiz',
    url: 'https://www.fanatiz.com/',
    kind: 'subscription',
    blurb: "Argentina's and Brazil's leagues, and the beIN SPORTS channels.",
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
  'bein-connect': ['bein', 'fubo', 'fanatiz'],
}

/** FOX Sports spreads these competitions across FOX, FS1 and FS2 (all of them inside FOX One). */
const FOX_SPLIT: Route[] = [split('fs1'), split('fs2'), split('fox-tv'), some('univision')]

/**
 * TelevisaUnivision has South America's cups in Spanish from 2027 to 2030, and beIN's rights ended with 2026 (TUDN's own
 * announcement of the draw, December 14, 2026). Nobody has been named for them in English yet.
 */
const CONMEBOL_CUPS: Route[] = [one('univision'), some('tudn'), some('univision-tv'), some('unimas')]

/**
 * beIN shows the big games on its TV channel and all of them in its app. Its own TV guide says which are which
 * (scripts/read-schedules.mjs), about a week ahead.
 */
const ON_BEIN: Route[] = [every('bein-connect'), some('bein')]

/**
 * U.S. rights map for the season above — used only when the game itself has no listing yet.
 *
 * `every` is a promise, and needs a contract for every game or a listing that bears it out week after week. `one` is the
 * usual home: a game that no listing names then reads "usually", because nobody has said that it is there. When in
 * doubt, `some`: it claims nothing. Read over on December 29, 2026 against what the listings named for each competition
 * since November.
 */
const LEAGUE_ROUTES: Partial<Record<LeagueId, Route[]>> = {
  mls: [every('apple-tv-mls'), some('fs1')],
  // NBC splits every round: roughly half on Peacock, half on USA Network, a few on NBC (which Peacock also streams).
  epl: [split('peacock'), split('usa-network'), some('nbc'), some('telemundo'), some('universo')],
  laliga: [every('espn-plus'), some('espn-deportes')],
  // Telemundo has Italy and Germany in Spanish through 2029, and Peacock streams every one of those league games.
  seriea: [every('paramount-plus'), every('peacock'), some('cbs-sports'), some('telemundo'), some('universo')],
  ligue1: [...ON_BEIN, some('tubi')],
  ucl: [every('paramount-plus'), some('cbs-sports'), some('dazn'), some('univision')],
  // Nearly all of them, but USA Network has some to itself.
  bundesliga: [one('fandango'), every('peacock'), some('usa-network'), some('telemundo'), some('universo')],
  eredivisie: [one('espn-plus')],
  // Every game, from the 2026-27 season (beIN's announcement of July 23, 2026).
  primeira: ON_BEIN,
  // Cups and continental competitions
  eflcup: [one('paramount-plus')],
  facup: [one('espn-plus')],
  communityshield: [every('espn-plus')],
  uel: [every('paramount-plus'), some('cbs-sports'), some('univision')],
  uecl: [every('paramount-plus'), some('univision')],
  uefasupercup: [every('paramount-plus')],
  copadelrey: [one('espn-plus'), some('espn-deportes')],
  supercopa: [one('espn-plus')],
  coppaitalia: [one('paramount-plus'), some('peacock'), some('telemundo')],
  supercoppa: [one('paramount-plus'), some('peacock'), some('telemundo')],
  // Germany's cup: ESPN's contract ended with 2025-26 and no U.S. service has all of it since.
  dfbpokal: [],
  leaguescup: [every('apple-tv-mls'), some('univision')],
  // CBS had it through 2026. Nobody has been named for 2027.
  usopencup: [some('paramount-plus'), some('cbs-sports')],
  brasileirao: [one('fanatiz')],
  // CBS shows a game or two a round, not all six.
  spfl: [some('paramount-plus'), some('cbs-sports')],
  superlig: ON_BEIN,
  argprimera: [one('fanatiz'), some('paramount-plus'), some('univision'), some('tudn'), some('fox-deportes')],
  // FOX shows about three games a round. Fubo only carries FOX's channels.
  saudipro: [some('fox'), some('fs2'), some('fox-deportes')],
  // MLS NEXT Pro.
  l909: [one('onefootball')],
  // England's second division: selected games only, so nothing is claimed until a game is listed.
  championship: [some('paramount-plus'), some('cbs-sports')],
  // Women's competitions
  wsl: [every('paramount-plus'), some('cbs-sports')],
  wwc: [every('netflix')],
  uwcl: [every('paramount-plus'), some('cbs-sports'), some('espn-plus')],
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
  libertadores: CONMEBOL_CUPS,
  sudamericana: CONMEBOL_CUPS,
}

/** Contracts whose last season is known. MLS, La Liga, UEFA's cups and the rest run beyond 2027. */
const ENDS: Partial<Record<LeagueId, string>> = {
  seriea: '2027-06-30',
  coppaitalia: '2027-06-30',
  supercoppa: '2027-06-30',
  copadelrey: '2027-06-30',
  supercopa: '2027-06-30',
}

/** The listings name nobody for these, so somebody has to read it up now and then. */
const VOUCHED: RightsBook['vouched'] = {
  argprimera: { on: '2026-12-29', by: 'https://www.clarosports.com/us/cuanto-cuesta-ver-futbol-internacional-desde-ee-uu-en-espanol/' },
  brasileirao: { on: '2026-12-29', by: 'https://www.goal.com/en-us/news/watch-live-stream-brasileirao-soccer/blt3b329dda1f01d285' },
  libertadores: { on: '2026-12-29', by: 'https://www.tudn.com/futbol/copa-libertadores/copa-libertadores-2027-cuando-es-y-donde-ver-el-sorteo-de-fases-preliminares' },
  sudamericana: { on: '2026-12-29', by: 'https://www.tudn.com/futbol/copa-libertadores/copa-libertadores-2027-cuando-es-y-donde-ver-el-sorteo-de-fases-preliminares' },
  superlig: { on: '2026-12-29', by: 'https://www.fubo.tv/news/soccer/turkish-super-lig/what-channel-is-turkish-super-lig-on/' },
  primeira: { on: '2026-12-29', by: 'https://news.agencymargot.com/465994-bein-sports-acquires-exclusive-us-media-rights-to-liga-portugal-strengthening-its-position-as-the-home-of-global-soccer' },
  l909: { on: '2026-12-29', by: 'https://www.revolutionsoccer.net/news/onefootball-becomes-the-new-home-of-mls-next-pro-matches-in-2026' },
}

export const US: RightsBook = {
  country: 'us',
  name: 'United States',
  place: 'the U.S.',
  season: '2026-27',
  reviewedOn: '2026-12-29',
  voices: ['en', 'es'],
  perGame: true,
  named: [],
  noListing: 'No U.S. listing yet',
  usual: "This competition's usual U.S. home.",
  providers: PROVIDERS,
  carriedBy: CARRIED_BY,
  // A streaming service that comes included with a package (ESPN+ with Hulu + Live TV, Fubo or DIRECTV) is still
  // watched in its own app, signed in with that package, so the button keeps pointing at the service.
  ownApp: ['espn-plus', 'bein-connect'],
  map: LEAGUE_ROUTES,
  // Liga MX sells its U.S. rights club by club. Checked December 22, 2026 for the Clausura 2027 against Telemundo's own
  // calendar (December 13), TelevisaUnivision's list of fourteen clubs and its weekly schedules, and FOX One's games.
  byClub: {
    ligamx: [
      { clubs: ['Chivas', 'Tigres', 'Juárez'], match: /guadalajara|chivas|tigres|juarez/, routes: [every('peacock'), split('telemundo'), split('universo')] },
      { clubs: ['Necaxa'], match: /necaxa/, routes: [every('fox-deportes')] },
      // TelevisaUnivision has the other fourteen, and puts each game on ViX, on TUDN, or on both. CBS adds some in English.
      { clubs: [], match: /./, routes: [split('univision'), split('tudn'), some('univision-tv'), some('unimas'), some('golazo'), some('cbs-sports')] },
    ],
  },
  friendlies: [
    { label: 'USA friendlies at home', covers: (home) => home === 'usa', routes: [split('tnt'), split('tbs'), split('trutv'), some('telemundo'), some('universo')] },
    { label: "Mexico's friendlies", covers: (home, away) => home === 'mexico' || away === 'mexico', routes: [one('univision'), some('tudn')] },
  ],
  // Homes that the listings name game by game.
  alsoShown: ['ligamx', 'nwsl', 'wusl', 'femenil', 'l10', 'l667'],
  ends: ENDS,
  vouched: VOUCHED,
}
