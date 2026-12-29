import type { DestinationId, LeagueId } from '../../domain/types'
import { one, some, split, type Provider, type RightsBook, type Route } from './types'

/**
 * Mexico. This says who shows each competition. Liga MX games name their own channels once these are out, copied from
 * the broadcasters' announcements each week (api/_listings.js). Checked December 21 and 22, 2026 against FOX, Claro Sports and Concacaf announcements and Mexican rights guides from
 * August to December 2026. Liga MX clubs sell their home games one by one: Récord (August 21), Informador (October 22)
 * and the guides for the Clausura 2027 (December 22) agree on who has whom. Competitions nobody could be named for
 * (Copa del Rey, the Women's World Cup) are left out. Read over on December 29, 2026 against Récord, Publimetro, Selectra
 * and Playbook.
 */
const PROVIDERS: Provider[] = [
  {
    id: 'univision',
    name: 'ViX Premium',
    shortName: 'ViX',
    url: 'https://vix.com/',
    app: 'https://vix.com/deportes',
    kind: 'subscription',
    blurb: 'Home games of América, Cruz Azul, Pumas, Monterrey, Toluca, Atlas and Santos Laguna, also shown on TUDN.',
  },
  {
    id: 'fox',
    name: 'FOX One',
    shortName: 'FOX One',
    url: 'https://www.fox.com/',
    kind: 'subscription',
    blurb: 'Half of the Champions League and the Premier League, the Bundesliga, Ligue 1, the Concacaf Champions Cup, and Liga MX home games of nine clubs.',
  },
  {
    id: 'hbo-max',
    name: 'HBO Max',
    shortName: 'HBO Max',
    url: 'https://www.hbomax.com/',
    app: 'https://www.hbomax.com/sports',
    kind: 'subscription',
    blurb: 'The other half of the Champions League and the Premier League, and the FA Cup. Some games are also on TNT.',
  },
  {
    id: 'disney-plus',
    name: 'Disney+ Premium (ESPN)',
    shortName: 'Disney+',
    url: 'https://www.disneyplus.com/es-mx',
    app: 'https://www.disneyplus.com/',
    kind: 'subscription',
    blurb: 'Serie A, the Eredivisie, the Carabao Cup, Copa Libertadores, half of the Europa League, and home games of Atlético San Luis.',
  },
  {
    id: 'prime-video',
    name: 'Prime Video',
    shortName: 'Prime Video',
    url: 'https://www.primevideo.com/',
    kind: 'subscription',
    blurb: 'Every home game of Chivas, and selected games of the Mexico national team.',
  },
  {
    id: 'apple-tv-mls',
    name: 'Apple TV',
    shortName: 'Apple TV',
    url: 'https://tv.apple.com/mx',
    kind: 'subscription',
    blurb: 'Every MLS game and most of the Leagues Cup.',
  },
  {
    id: 'netflix',
    name: 'Netflix',
    shortName: 'Netflix',
    url: 'https://www.netflix.com/',
    app: 'https://www.netflix.com/browse',
    kind: 'subscription',
    blurb: 'The 2027 Gold Cup and the Concacaf Nations League finals.',
  },
  {
    id: 'sky-mx',
    name: 'Sky Sports (Sky or izzi)',
    shortName: 'Sky Sports',
    url: 'https://www.sky.com.mx/',
    kind: 'subscription',
    blurb: 'Every La Liga game. It comes with Sky and izzi; no streaming app sells it on its own.',
  },
  {
    id: 'cable-mx',
    name: 'Pay TV (izzi, Totalplay, Megacable…)',
    shortName: 'Pay TV',
    url: 'https://www.tudn.com/mx',
    channelApps: true,
    kind: 'bundle',
    blurb: 'A TV package with the TUDN, ESPN, FOX and TNT channels. Packages differ, so check yours.',
  },
  {
    id: 'canal5',
    name: 'Canal 5',
    shortName: 'Canal 5',
    url: 'https://www.tudn.com/mx',
    kind: 'free',
    blurb: 'Mexico national team games, and selected Liga MX and La Liga games. Free on open TV.',
  },
  {
    id: 'azteca7',
    name: 'Azteca 7',
    shortName: 'Azteca 7',
    url: 'https://www.tvazteca.com/aztecadeportes/',
    kind: 'free',
    blurb: 'Home games of Tigres, Puebla, Juárez and Atlante, and Mexico national team games. Free on open TV.',
  },
  {
    id: 'claro-sports',
    name: 'Claro Sports',
    shortName: 'Claro Sports',
    url: 'https://www.clarosports.com/',
    kind: 'free',
    blurb: "Half of the Europa League and Conference League, and three games a round of Portugal's league, free on its YouTube channel.",
  },
  {
    id: 'tubi',
    name: 'Tubi',
    shortName: 'Tubi',
    url: 'https://tubitv.com/',
    kind: 'free',
    blurb: 'Selected Liga MX Femenil games.',
  },
  { id: 'tudn', name: 'TUDN', shortName: 'TUDN', url: 'https://www.tudn.com/mx', kind: 'linear', blurb: 'Pay-TV channel. Its Liga MX games are also on ViX Premium.' },
  { id: 'tnt', name: 'TNT', shortName: 'TNT', url: 'https://www.hbomax.com/', app: 'https://www.hbomax.com/sports', kind: 'linear', blurb: "Pay-TV channel with some of HBO Max's games." },
]

const CARRIED_BY: Partial<Record<DestinationId, DestinationId[]>> = {
  tudn: ['cable-mx', 'sky-mx'],
  tnt: ['cable-mx'],
}

const MAP: Partial<Record<LeagueId, Route[]>> = {
  epl: [split('hbo-max'), split('fox'), some('tnt')],
  ucl: [split('hbo-max'), split('fox'), some('tnt')],
  laliga: [one('sky-mx'), some('canal5')],
  seriea: [one('disney-plus')],
  bundesliga: [one('fox')],
  ligue1: [one('fox')],
  eredivisie: [one('disney-plus')],
  // Three games a round, free (Posta, August 14, 2026).
  primeira: [some('claro-sports')],
  mls: [one('apple-tv-mls')],
  leaguescup: [one('apple-tv-mls')],
  // Cups and continental competitions
  uel: [split('disney-plus'), split('claro-sports')],
  uecl: [split('disney-plus'), split('claro-sports')],
  facup: [one('hbo-max')],
  eflcup: [one('disney-plus')],
  championship: [some('disney-plus')],
  dfbpokal: [some('disney-plus')],
  argprimera: [some('disney-plus')],
  concacafcc: [one('fox')],
  libertadores: [one('disney-plus')],
  sudamericana: [one('disney-plus')],
  // National teams
  goldcup: [one('netflix')],
  concacafnations: [some('netflix')],
  // Women's competitions
  femenil: [some('univision'), some('disney-plus'), some('tubi')],
}

export const MX: RightsBook = {
  country: 'mx',
  name: 'Mexico',
  place: 'Mexico',
  season: '2026-27',
  reviewedOn: '2026-12-29',
  voices: [],
  perGame: false,
  named: ['ligamx'],
  noListing: 'Not listed for Mexico yet',
  usual: "This competition's usual home in Mexico.",
  providers: PROVIDERS,
  carriedBy: CARRIED_BY,
  ownApp: [],
  map: MAP,
  byClub: {
    ligamx: [
      { clubs: ['Chivas'], match: /guadalajara|chivas/, routes: [one('prime-video')] },
      { clubs: ['Atlético San Luis'], match: /san luis/, routes: [one('disney-plus'), some('univision')] },
      { clubs: ['Tigres', 'Puebla', 'Juárez'], match: /tigres|puebla|juarez/, routes: [one('azteca7'), one('fox')] },
      { clubs: ['Atlante'], match: /atlante/, routes: [one('azteca7')] },
      { clubs: ['León', 'Necaxa', 'Pachuca', 'Querétaro', 'Tijuana'], match: /leon|necaxa|pachuca|queretaro|tijuana/, routes: [one('fox')] },
      { clubs: ['América', 'Cruz Azul'], match: /america|cruz azul/, routes: [one('univision'), one('tudn'), some('canal5')] },
      { clubs: ['Toluca'], match: /toluca/, routes: [one('univision'), one('tudn'), some('azteca7'), some('fox')] },
      { clubs: ['Pumas', 'Monterrey', 'Atlas', 'Santos Laguna'], match: /pumas|u\.?n\.?a\.?m|monterrey|atlas|santos/, routes: [one('univision'), one('tudn'), some('canal5')] },
      { clubs: [], match: /./, routes: [some('univision'), some('fox')] },
    ],
  },
  friendlies: [{ label: "Mexico's friendlies", covers: (home, away) => home === 'mexico' || away === 'mexico', routes: [one('canal5'), one('azteca7'), some('univision'), some('prime-video')] }],
  alsoShown: ['ligamx', 'l10'],
  // From 2027-28 ESPN with Disney+, and Paramount+, share the Champions League.
  ends: { ucl: '2027-06-30' },
  vouched: {},
}
