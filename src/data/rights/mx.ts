import type { DestinationId, Fixture, LeagueId } from '../../domain/types'
import { getTeam } from '../teams'
import { one, some, split, type Provider, type RightsBook, type Route } from './types'

/**
 * Mexico. No listing names a channel for each game here, so this says who shows each competition.
 * Checked December 21, 2026 against FOX, Claro Sports and Concacaf announcements and Mexican rights guides from
 * August to December 2026. Liga MX clubs sell their home games one by one: the list is the one from the Apertura
 * 2026 and must be read again when the Clausura 2027 starts on January 8. Competitions nobody could be named for
 * (Copa del Rey, Liga Portugal, the Women's World Cup) are left out.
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
    blurb: 'Half of the Europa League and Conference League, free on its YouTube channel.',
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

/** The home club decides who shows a Liga MX game. */
function ligaMxRoutes(fixture: Fixture): Route[] {
  const home = (getTeam(fixture.homeTeamId)?.name ?? '').normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase()
  if (/guadalajara|chivas/.test(home)) return [one('prime-video')]
  if (/san luis/.test(home)) return [one('disney-plus'), some('univision')]
  if (/tigres|puebla|juarez/.test(home)) return [one('azteca7'), one('fox')]
  if (/atlante/.test(home)) return [one('azteca7')]
  if (/leon|necaxa|pachuca|queretaro|tijuana/.test(home)) return [one('fox')]
  if (/america|cruz azul/.test(home)) return [one('univision'), one('tudn'), some('canal5')]
  if (/toluca/.test(home)) return [one('univision'), one('tudn'), some('azteca7'), some('fox')]
  if (/pumas|u\.?n\.?a\.?m|monterrey|atlas|santos/.test(home)) return [one('univision'), one('tudn')]
  return [some('univision'), some('fox')]
}

function routes(fixture: Fixture): Route[] {
  if (fixture.leagueId === 'ligamx') return ligaMxRoutes(fixture)
  if (/^friendl/i.test(fixture.leagueName)) {
    const names = [getTeam(fixture.homeTeamId)?.name, getTeam(fixture.awayTeamId)?.name].map((n) => (n ?? '').toLowerCase())
    return names.includes('mexico') ? [one('canal5'), one('azteca7'), some('univision'), some('prime-video')] : []
  }
  return MAP[fixture.leagueId] ?? []
}

export const MX: RightsBook = {
  country: 'mx',
  name: 'Mexico',
  place: 'Mexico',
  season: '2026-27',
  reviewedOn: '2026-12-21',
  voices: [],
  perGame: false,
  noListing: 'Not listed for Mexico yet',
  usual: "This competition's usual home in Mexico.",
  providers: PROVIDERS,
  carriedBy: CARRIED_BY,
  ownApp: [],
  routes,
  map: MAP,
  alsoShown: ['ligamx', 'l10'],
}
