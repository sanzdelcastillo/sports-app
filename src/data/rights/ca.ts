import type { DestinationId, Fixture, LeagueId } from '../../domain/types'
import { getTeam } from '../teams'
import { one, some, type Provider, type RightsBook, type Route } from './types'

/**
 * Canada. No listing names a channel for each game here, so this says who shows each competition.
 * Checked December 21, 2026 against DAZN's own Canadian list, Concacaf and Canada Soccer announcements, FIFA and
 * Netflix (Women's World Cup), and Canadian rights guides from the autumn of 2026. Competitions nobody could be
 * named for (the Women's Champions League, Copa del Rey, Coppa Italia, Liga MX, Copa Libertadores) are left out.
 */
const PROVIDERS: Provider[] = [
  {
    id: 'dazn',
    name: 'DAZN',
    shortName: 'DAZN',
    url: 'https://www.dazn.com/en-CA/',
    app: 'https://www.dazn.com/',
    kind: 'subscription',
    blurb: "Champions League, Europa League, Conference League, Bundesliga, the Carabao Cup, England's Championship and the UEFA Nations League.",
  },
  {
    id: 'dazn-plus',
    name: 'DAZN+ (with Fubo Sports)',
    shortName: 'DAZN+',
    url: 'https://www.dazn.com/en-CA/',
    app: 'https://www.dazn.com/',
    kind: 'subscription',
    blurb: 'Everything on DAZN, plus the Premier League and Serie A through Fubo Sports.',
  },
  {
    id: 'fubo',
    name: 'Fubo',
    shortName: 'Fubo',
    url: 'https://www.fubo.tv/ca',
    kind: 'subscription',
    blurb: 'Every Premier League game, and Serie A.',
  },
  {
    id: 'tsn',
    name: 'TSN',
    shortName: 'TSN',
    url: 'https://www.tsn.ca/soccer',
    app: 'https://www.tsn.ca/live/',
    kind: 'subscription',
    blurb: "La Liga, NWSL and the Northern Super League, plus selected Champions League, MLS and Canada national-team games. On TV or in TSN's own app.",
  },
  {
    id: 'onesoccer',
    name: 'OneSoccer',
    shortName: 'OneSoccer',
    url: 'https://onesoccer.ca/',
    app: 'https://app.onesoccer.ca/',
    kind: 'subscription',
    blurb: "The Canadian Premier League, Canada's national teams, the Concacaf Champions Cup, Nations League and Gold Cup, plus selected Bundesliga and NWSL games.",
  },
  {
    id: 'apple-tv-mls',
    name: 'Apple TV',
    shortName: 'Apple TV',
    url: 'https://tv.apple.com/ca',
    kind: 'subscription',
    blurb: 'Every MLS game and the Leagues Cup.',
  },
  {
    id: 'sportsnet',
    name: 'Sportsnet+',
    shortName: 'Sportsnet',
    url: 'https://www.sportsnet.ca/soccer/',
    kind: 'subscription',
    blurb: "England's Women's Super League, plus selected FA Cup and Eredivisie games. On TV or in Sportsnet's own app.",
  },
  {
    id: 'bein',
    name: 'beIN SPORTS',
    shortName: 'beIN',
    url: 'https://www.beinsports.com/',
    kind: 'subscription',
    blurb: 'Ligue 1, the Turkish Süper Lig and Liga Portugal.',
  },
  {
    id: 'rds',
    name: 'RDS',
    shortName: 'RDS',
    url: 'https://www.rds.ca/soccer',
    kind: 'subscription',
    fr: true,
    blurb: 'In French: selected La Liga, MLS, Northern Super League and Canada national-team games.',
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
  {
    id: 'cable-ca',
    name: 'Cable or satellite TV',
    shortName: 'Cable',
    url: 'https://www.tsn.ca/soccer',
    channelApps: true,
    kind: 'bundle',
    blurb: 'A TV package with the TSN, RDS and Sportsnet channels.',
  },
]

const CARRIED_BY: Partial<Record<DestinationId, DestinationId[]>> = {
  dazn: ['dazn-plus'],
  fubo: ['dazn-plus'],
  tsn: ['cable-ca'],
  rds: ['cable-ca'],
  sportsnet: ['cable-ca'],
}

const MAP: Partial<Record<LeagueId, Route[]>> = {
  epl: [one('fubo')],
  seriea: [one('fubo')],
  laliga: [one('tsn'), some('rds')],
  bundesliga: [one('dazn'), some('onesoccer')],
  ligue1: [one('bein')],
  superlig: [one('bein')],
  primeira: [one('bein')],
  mls: [one('apple-tv-mls'), some('tsn'), some('rds')],
  leaguescup: [one('apple-tv-mls')],
  canpl: [one('onesoccer')],
  saudipro: [one('dazn')],
  eredivisie: [some('sportsnet')],
  // Cups and continental competitions
  ucl: [one('dazn'), some('tsn'), some('onesoccer')],
  uel: [one('dazn'), some('tsn'), some('onesoccer')],
  uecl: [one('dazn')],
  uefasupercup: [one('dazn')],
  eflcup: [one('dazn')],
  championship: [one('dazn')],
  dfbpokal: [one('dazn')],
  facup: [some('sportsnet')],
  concacafcc: [one('onesoccer')],
  // Women's competitions
  wwc: [one('netflix')],
  wsl: [one('sportsnet')],
  nwsl: [some('tsn'), some('onesoccer')],
  nsl: [one('tsn'), some('rds')],
  wusl: [one('dazn')],
  wcc: [one('onesoccer')],
  // National teams
  uefanations: [one('dazn')],
  concacafnations: [one('onesoccer'), some('tsn')],
  goldcup: [one('onesoccer')],
}

/** Canada's friendlies at home are on OneSoccer. Nobody shows all of the others. */
function routes(fixture: Fixture): Route[] {
  if (/^friendl/i.test(fixture.leagueName)) {
    const home = (getTeam(fixture.homeTeamId)?.name ?? '').toLowerCase()
    return home.startsWith('canada') ? [one('onesoccer'), some('tsn')] : []
  }
  return MAP[fixture.leagueId] ?? []
}

export const CA: RightsBook = {
  country: 'ca',
  name: 'Canada',
  place: 'Canada',
  season: '2026-27',
  reviewedOn: '2026-12-21',
  voices: ['en', 'fr'],
  perGame: false,
  noListing: 'Not listed for Canada yet',
  usual: "This competition's usual home in Canada.",
  providers: PROVIDERS,
  carriedBy: CARRIED_BY,
  ownApp: [],
  routes,
  map: MAP,
  alsoShown: ['l10', 'l41', 'l42', 'l79'],
}
