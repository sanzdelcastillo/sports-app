import type { Team } from '../domain/types'
import { FAMOUS, FAMOUS_BY_ID } from './famous'
import { canonicalLeagueFollow, isHomeLeague } from './leagues'

/** The crest as the data source sends it: small files, and one site to load them from. */
export function crest(providerId: string): string {
  return `https://media.api-sports.io/football/teams/${providerId}.png`
}

export const TEAMS: Team[] = [
  {
    id: 'mia',
    name: 'Inter Miami',
    shortName: 'MIA',
    leagueId: 'mls',
    country: 'United States',
    stadium: 'Chase Stadium',
    badgeUrl: crest('9568'),
    espnId: '20232',
    providerId: '9568',
    color: '#F7B5CD',
    colorSecondary: '#231F20',
    followable: true,
  },
  {
    id: 'la',
    name: 'LA Galaxy',
    shortName: 'LA',
    leagueId: 'mls',
    country: 'United States',
    stadium: 'Dignity Health Sports Park',
    badgeUrl: crest('1605'),
    espnId: '187',
    providerId: '1605',
    color: '#00245D',
    colorSecondary: '#FFD200',
    followable: true,
  },
  {
    id: 'rma',
    name: 'Real Madrid',
    shortName: 'RMA',
    leagueId: 'laliga',
    country: 'Spain',
    stadium: 'Santiago Bernabéu',
    badgeUrl: crest('541'),
    espnId: '86',
    providerId: '541',
    color: '#FFFFFF',
    colorSecondary: '#00529F',
    followable: true,
  },
  {
    id: 'atm',
    name: 'Atlético Madrid',
    shortName: 'ATM',
    leagueId: 'laliga',
    country: 'Spain',
    stadium: 'Riyadh Air Metropolitano',
    badgeUrl: crest('530'),
    espnId: '1068',
    providerId: '530',
    color: '#CB3524',
    colorSecondary: '#272E61',
    followable: true,
  },
  {
    id: 'bar',
    name: 'Barcelona',
    shortName: 'BAR',
    leagueId: 'laliga',
    country: 'Spain',
    stadium: 'Spotify Camp Nou',
    badgeUrl: crest('529'),
    espnId: '83',
    providerId: '529',
    color: '#004D98',
    colorSecondary: '#A50044',
    followable: true,
  },
  {
    id: 'mci',
    name: 'Manchester City',
    shortName: 'MCI',
    leagueId: 'epl',
    country: 'England',
    stadium: 'Etihad Stadium',
    badgeUrl: crest('50'),
    espnId: '382',
    providerId: '50',
    color: '#6CABDD',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'mun',
    name: 'Manchester United',
    shortName: 'MUN',
    leagueId: 'epl',
    country: 'England',
    stadium: 'Old Trafford',
    badgeUrl: crest('33'),
    espnId: '360',
    providerId: '33',
    color: '#DA291C',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'liv',
    name: 'Liverpool',
    shortName: 'LIV',
    leagueId: 'epl',
    country: 'England',
    stadium: 'Anfield',
    badgeUrl: crest('40'),
    espnId: '364',
    providerId: '40',
    color: '#C8102E',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'ars',
    name: 'Arsenal',
    shortName: 'ARS',
    leagueId: 'epl',
    country: 'England',
    stadium: 'Emirates Stadium',
    badgeUrl: crest('42'),
    espnId: '359',
    providerId: '42',
    color: '#EF0107',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'psg',
    name: 'Paris Saint-Germain',
    shortName: 'PSG',
    leagueId: 'ligue1',
    country: 'France',
    stadium: 'Parc des Princes',
    badgeUrl: crest('85'),
    espnId: '160',
    providerId: '85',
    color: '#004170',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'int',
    name: 'Inter Milan',
    shortName: 'INT',
    leagueId: 'seriea',
    country: 'Italy',
    stadium: 'San Siro',
    badgeUrl: crest('505'),
    espnId: '110',
    providerId: '505',
    color: '#010E80',
    colorSecondary: '#000000',
    followable: true,
  },
  {
    id: 'che',
    name: 'Chelsea',
    shortName: 'CHE',
    leagueId: 'epl',
    country: 'England',
    stadium: 'Stamford Bridge',
    badgeUrl: crest('49'),
    espnId: '363',
    providerId: '49',
    color: '#034694',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'tot',
    name: 'Tottenham',
    shortName: 'TOT',
    leagueId: 'epl',
    country: 'England',
    stadium: 'Tottenham Hotspur Stadium',
    badgeUrl: crest('47'),
    espnId: '367',
    providerId: '47',
    color: '#132257',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'bay',
    name: 'Bayern Munich',
    shortName: 'BAY',
    leagueId: 'bundesliga',
    country: 'Germany',
    stadium: 'Allianz Arena',
    badgeUrl: crest('157'),
    espnId: '132',
    providerId: '157',
    color: '#DC052D',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'dor',
    name: 'Borussia Dortmund',
    shortName: 'BVB',
    leagueId: 'bundesliga',
    country: 'Germany',
    stadium: 'Signal Iduna Park',
    badgeUrl: crest('165'),
    espnId: '124',
    providerId: '165',
    color: '#FDE100',
    colorSecondary: '#000000',
    followable: true,
  },
  {
    id: 'juv',
    name: 'Juventus',
    shortName: 'JUV',
    leagueId: 'seriea',
    country: 'Italy',
    stadium: 'Allianz Stadium',
    badgeUrl: crest('496'),
    espnId: '111',
    providerId: '496',
    color: '#000000',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'mil',
    name: 'AC Milan',
    shortName: 'MIL',
    leagueId: 'seriea',
    country: 'Italy',
    stadium: 'San Siro',
    badgeUrl: crest('489'),
    espnId: '103',
    providerId: '489',
    color: '#FB090B',
    colorSecondary: '#000000',
    followable: true,
  },
  {
    id: 'nyc',
    name: 'New York City FC',
    shortName: 'NYC',
    leagueId: 'mls',
    country: 'United States',
    stadium: 'Yankee Stadium',
    badgeUrl: crest('1604'),
    espnId: '17606',
    providerId: '1604',
    color: '#6CACE4',
    colorSecondary: '#F15524',
    followable: true,
  },
  {
    id: 'sea',
    name: 'Seattle Sounders',
    shortName: 'SEA',
    leagueId: 'mls',
    country: 'United States',
    stadium: 'Lumen Field',
    badgeUrl: crest('1595'),
    espnId: '9726',
    providerId: '1595',
    color: '#5D9741',
    colorSecondary: '#005595',
    followable: true,
  },
  {
    id: 'chi',
    name: 'Chicago Fire',
    shortName: 'CHI',
    leagueId: 'mls',
    country: 'United States',
    stadium: 'Soldier Field',
    badgeUrl: crest('1607'),
    espnId: '182',
    providerId: '1607',
    color: '#7CCDEF',
    colorSecondary: '#FF0000',
    followable: true,
  },
  {
    id: 'atl',
    name: 'Atlanta United',
    shortName: 'ATL',
    leagueId: 'mls',
    country: 'United States',
    stadium: 'Mercedes-Benz Stadium',
    badgeUrl: crest('1608'),
    espnId: '18418',
    providerId: '1608',
    color: '#80000A',
    colorSecondary: '#A19060',
    followable: true,
  },
  {
    id: 'van',
    name: 'Vancouver Whitecaps',
    shortName: 'VAN',
    leagueId: 'mls',
    country: 'Canada',
    stadium: 'BC Place',
    badgeUrl: crest('1603'),
    providerId: '1603',
    color: '#00245E',
    colorSecondary: '#9DC2EA',
    followable: true,
  },
  {
    id: 'ne',
    name: 'New England Revolution',
    shortName: 'NE',
    leagueId: 'mls',
    country: 'United States',
    stadium: 'Gillette Stadium',
    badgeUrl: crest('1609'),
    espnId: '189',
    providerId: '1609',
    color: '#CE0E2D',
    colorSecondary: '#0A2240',
    followable: true,
  },
  {
    id: 'nap',
    name: 'Napoli',
    shortName: 'NAP',
    leagueId: 'seriea',
    country: 'Italy',
    stadium: 'Stadio Diego Armando Maradona',
    badgeUrl: crest('492'),
    espnId: '114',
    providerId: '492',
    color: '#12A0D7',
    colorSecondary: '#003C82',
    followable: true,
  },
  {
    id: 'fey',
    name: 'Feyenoord',
    shortName: 'FEY',
    leagueId: 'eredivisie',
    country: 'Netherlands',
    stadium: 'De Kuip',
    badgeUrl: crest('209'),
    providerId: '209',
    color: '#E2001A',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'por',
    name: 'Porto',
    shortName: 'POR',
    leagueId: 'primeira',
    country: 'Portugal',
    stadium: 'Estádio do Dragão',
    badgeUrl: crest('212'),
    providerId: '212',
    color: '#00428C',
    colorSecondary: '#FFFFFF',
    followable: true,
  },
  {
    id: 'mon',
    name: 'Monaco',
    shortName: 'MON',
    leagueId: 'ligue1',
    country: 'Monaco',
    stadium: 'Stade Louis II',
    badgeUrl: crest('91'),
    espnId: '174',
    providerId: '91',
    color: '#E51B22',
    colorSecondary: '#CB9F18',
    followable: true,
  },
  {
    id: 'vlr',
    name: 'Villarreal',
    shortName: 'VIL',
    leagueId: 'laliga',
    country: 'Spain',
    stadium: 'Estadio de la Cerámica',
    badgeUrl: crest('533'),
    espnId: '102',
    providerId: '533',
    color: '#FFE667',
    colorSecondary: '#005187',
    followable: true,
  },
  {
    id: 'ray',
    name: 'Rayo Vallecano',
    shortName: 'RAY',
    leagueId: 'laliga',
    country: 'Spain',
    stadium: 'Vallecas',
    badgeUrl: crest('728'),
    espnId: '101',
    providerId: '728',
    color: '#E53027',
    colorSecondary: '#FFFFFF',
    followable: false,
  },
  {
    id: 'cvc',
    name: 'Coventry City',
    shortName: 'COV',
    leagueId: 'epl',
    country: 'England',
    stadium: 'CBS Arena',
    badgeUrl: crest('1346'),
    espnId: '388',
    providerId: '1346',
    color: '#77BBFF',
    colorSecondary: '#FFFFFF',
    followable: false,
  },
  {
    id: 'ips',
    name: 'Ipswich Town',
    shortName: 'IPS',
    leagueId: 'epl',
    country: 'England',
    stadium: 'Portman Road',
    badgeUrl: crest('57'),
    espnId: '373',
    providerId: '57',
    color: '#3A64A3',
    colorSecondary: '#DE2C37',
    followable: false,
  },
  {
    id: 'sab',
    name: 'Sabah',
    shortName: 'SAB',
    leagueId: 'other',
    country: 'Azerbaijan',
    stadium: 'Bank Respublika Arena',
    badgeUrl: crest('13976'),
    providerId: '13976',
    color: '#1B4B8A',
    colorSecondary: '#FFFFFF',
    followable: false,
  },
  {
    id: 'slb',
    name: 'Slovan Bratislava',
    shortName: 'SLO',
    leagueId: 'other',
    country: 'Slovakia',
    stadium: 'Tehelné pole',
    badgeUrl: crest('656'),
    providerId: '656',
    color: '#A0112B',
    colorSecondary: '#FFFFFF',
    followable: false,
  },
]

/**
 * Club registry. The static TEAMS above are the curated core (nice crests, short names);
 * clubs fetched from the feed are registered at runtime so any club in a supported league can be followed.
 */
const byId = new Map<string, Team>()
const byProviderId = new Map<string, Team>()
let version = 0

/** Three letters for a club without a published short form: "Real Salt Lake" → RSL, "Brentford" → BRE. */
export function initials(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .replace(/\b(FC|CF|SC|AFC|CD|UD|SD|AC|AS|SS|US|RC|RCD|Club|United|City|Women|Femenil)\b/g, '')
    .replace(/[^A-Za-z ]/g, '')
    .trim()
  const words = cleaned.split(/\s+/).filter(Boolean)
  if (words.length >= 3) return words.map((w) => w[0]).join('').toUpperCase().slice(0, 3)
  return (words[0] ?? name).slice(0, 3).toUpperCase()
}

/**
 * What we call a team the data source describes: the name fans use for the famous ones, and women's sides
 * spelled out ("Chelsea W" → "Chelsea Women", "Puebla W" → "Puebla Femenil").
 */
export function friendlyName(providerId: string, raw: string, mexican = false): { name: string; women?: boolean } {
  const famous = FAMOUS_BY_ID.get(providerId)
  if (famous) return { name: famous.name, women: famous.women || undefined }
  const side = /^(.*\S)\s+W$/.exec(raw.trim())
  if (side) return { name: `${side[1]} ${mexican ? 'Femenil' : 'Women'}`, women: true }
  return { name: raw, women: /\s(Women|Femenil)$/.test(raw) || undefined }
}

const REGISTRY_KEY = 'sfp.teamRegistry.v1'
const REGISTRY_CAP = 600
/** Feed clubs get ids like t133619; core clubs have short slugs. */
const isFeedId = (id: string): boolean => /^t\d+$/.test(id)
/** Nothing is persisted until the stored registry has been read back, so startup can't clobber it. */
let restored = false

function compact(t: Team): Partial<Team> {
  const out: Partial<Team> = {}
  for (const [k, v] of Object.entries(t) as [keyof Team, Team[keyof Team]][]) {
    if (v !== '' && v !== undefined && v !== null) (out as Record<string, unknown>)[k] = v
  }
  return out
}

/**
 * Add or update clubs. The static core always wins over feed data; among feed clubs, newer non-empty
 * fields win but the id stays stable so follows keep working. A club's league only ever changes to another
 * league it plays in all season, never to a cup.
 */
export function registerTeams(teams: Team[]): void {
  let changed = false
  for (const given of teams) {
    const existing = byProviderId.get(given.providerId)
    const famous = FAMOUS_BY_ID.get(given.providerId)
    const t: Team = isFeedId(given.id)
      ? { ...given, ...friendlyName(given.providerId, given.name, given.leagueId === 'femenil' || given.country === 'Mexico'), shortName: famous?.code ?? given.shortName, color: famous?.color ?? given.color, country: given.country || (famous?.country ?? '') }
      : given
    const settled = isHomeLeague(t.leagueId) || t.leagueId === 'national'
    const leagueId = settled ? t.leagueId : existing && existing.leagueId !== 'other' ? existing.leagueId : (famous?.leagueId ?? 'other')
    let merged: Team
    if (!existing) merged = isFeedId(t.id) ? { ...t, leagueId } : t
    else if (!isFeedId(existing.id)) merged = { ...t, ...existing, leagueId: settled ? t.leagueId : existing.leagueId, followable: true }
    else merged = { ...existing, ...compact(t), id: existing.id, leagueId }
    if (existing && JSON.stringify(existing) === JSON.stringify(merged)) continue
    byId.set(merged.id, merged)
    byProviderId.set(merged.providerId, merged)
    changed = true
  }
  if (changed) {
    version += 1
    persistRegistry()
  }
}

function persistRegistry(): void {
  if (!restored || typeof localStorage === 'undefined') return
  try {
    const dynamic = [...byId.values()].filter((t) => isFeedId(t.id)).slice(-REGISTRY_CAP)
    localStorage.setItem(REGISTRY_KEY, JSON.stringify(dynamic))
  } catch {
    /* quota / private mode */
  }
}

/** Re-register every feed club stored on this device. Safe to call before any fixture is read. */
export function restoreRegistry(): void {
  if (restored) return
  if (typeof localStorage === 'undefined') {
    restored = true
    return
  }
  try {
    const raw = localStorage.getItem(REGISTRY_KEY)
    const teams = raw ? (JSON.parse(raw) as Team[]) : []
    if (Array.isArray(teams)) registerTeams(teams.filter((t) => t && typeof t.id === 'string' && t.providerId))
  } catch {
    /* ignore */
  } finally {
    restored = true
  }
}

registerTeams(TEAMS)
// The best-known teams everywhere, so search and league lists work before anything is fetched.
registerTeams(
  FAMOUS.map((f) => ({
    id: `t${f.id}`,
    name: f.name,
    shortName: f.code ?? initials(f.name),
    leagueId: f.leagueId,
    country: f.country,
    stadium: '',
    badgeUrl: crest(f.id),
    providerId: f.id,
    color: f.color ?? '#17643F',
    colorSecondary: '#FBF8F0',
    followable: true,
    women: f.women || undefined,
  })),
)

/** Bumps whenever the registry changes — components can use it to re-render after a catalogue loads. */
export function registryVersion(): number {
  return version
}

export function getTeam(id: string): Team | undefined {
  return byId.get(id)
}

/**
 * A follow under the name we use now: an old name for a competition, or a club that has since become one the app
 * knows by heart ("t212" is "por"). Anything else passes through.
 */
export function canonicalFollow(followId: string): string {
  return isFeedId(followId) ? (byProviderId.get(followId.slice(1))?.id ?? followId) : canonicalLeagueFollow(followId)
}

/** The short form where a men's and a women's side could be mixed up: "USA", "USA W". */
export function shortLabel(team: Team): string {
  return team.women ? `${team.shortName} W` : team.shortName
}

export function teamByProviderId(providerId: string): Team | undefined {
  return byProviderId.get(providerId)
}

export function allTeams(): Team[] {
  return [...byId.values()]
}

export function followableTeams(): Team[] {
  return allTeams().filter((t) => t.followable)
}

/** Stable id for a club that only exists in the feed. */
export function dynamicTeamId(providerId: string): string {
  return `t${providerId}`
}
