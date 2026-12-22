import { allLeagues, dynamicLeagueId, getLeague, isDynamicLeagueId, isMappedProviderId, leagueFromProvider, registerLeagues, shortLeagueName } from '../data/leagues'
import type { League, LeagueId } from '../domain/types'
import { countryLabel, leagueName as spokenName } from '../lib/names'
import { readJson, writeJson } from '../lib/storage'
import { searchWords } from '../lib/text'
import { fetchLeagueDirectory } from './apiFootball'

const DIRECTORY_KEY = 'sfp.leagueDirectory.v4'
const DIRECTORY_TTL_MS = 7 * 24 * 60 * 60 * 1000

interface DirectoryEntry {
  id: string // provider id
  name: string
  country?: string
  type?: 'League' | 'Cup'
  season?: number | null
  alt?: string
  /** Has a table to show. */
  table?: boolean
}

interface Directory {
  leagues: DirectoryEntry[]
  fetchedAt: string
}

/** Demonyms the feed uses in league names → the country a fan would type. */
const DEMONYMS: Record<string, string> = {
  argentinian: 'argentina', argentine: 'argentina', brazilian: 'brazil', mexican: 'mexico', scottish: 'scotland',
  turkish: 'turkey türkiye', danish: 'denmark', dutch: 'netherlands holland', portuguese: 'portugal', belgian: 'belgium',
  swedish: 'sweden', norwegian: 'norway', swiss: 'switzerland', austrian: 'austria', greek: 'greece', russian: 'russia',
  ukrainian: 'ukraine', polish: 'poland', czech: 'czechia czech republic', croatian: 'croatia', serbian: 'serbia',
  japanese: 'japan', korean: 'korea', chinese: 'china', australian: 'australia', american: 'usa united states',
  canadian: 'canada', colombian: 'colombia', chilean: 'chile', peruvian: 'peru', uruguayan: 'uruguay',
  ecuadorian: 'ecuador', paraguayan: 'paraguay', bolivian: 'bolivia', venezuelan: 'venezuela', egyptian: 'egypt',
  moroccan: 'morocco', nigerian: 'nigeria', qatari: 'qatar', 'saudi-arabian': 'saudi arabia', 'saudi arabian': 'saudi arabia',
  indian: 'india', indonesian: 'indonesia', thai: 'thailand', irish: 'ireland', welsh: 'wales', english: 'england',
  spanish: 'spain', italian: 'italy', german: 'germany', french: 'france', finnish: 'finland', icelandic: 'iceland',
  romanian: 'romania', bulgarian: 'bulgaria', hungarian: 'hungary', slovak: 'slovakia', slovenian: 'slovenia',
  israeli: 'israel', emirati: 'uae united arab emirates', iranian: 'iran', 'south african': 'south africa',
  'costa rican': 'costa rica', honduran: 'honduras', guatemalan: 'guatemala', salvadoran: 'el salvador', panamanian: 'panama',
  jamaican: 'jamaica', cypriot: 'cyprus', maltese: 'malta', luxembourgish: 'luxembourg', kazakh: 'kazakhstan',
  azerbaijani: 'azerbaijan', georgian: 'georgia', armenian: 'armenia', vietnamese: 'vietnam', malaysian: 'malaysia',
  singaporean: 'singapore', 'new zealand': 'new zealand', algerian: 'algeria', tunisian: 'tunisia', ghanaian: 'ghana',
}

/** Provider ids of leagues worth surfacing before anyone types (Liga MX, NWSL, Championship, Brasileirão, Argentina, Saudi, SPFL, Süper Lig, WSL, USL, Canada, Liga MX Femenil, Liga F, Belgium, Denmark, Sweden, Norway, Switzerland, Austria, Greece, J1, K League, A-League, Colombia, Chile, Uruguay, Serie B). */
export const POPULAR_LEAGUE_FEED_IDS = ['262', '254', '40', '71', '128', '307', '179', '203', '44', '255', '479', '673', '142', '144', '119', '113', '103', '207', '218', '197', '98', '292', '188', '239', '265', '268', '136']

/** Our own name where we have one ("NWSL Women" → "National Women's Soccer League"), the source's otherwise. */
function leagueName(id: string, name: string): string {
  return isMappedProviderId(id) ? leagueFromProvider(id, name).name : name
}

/** What fans type that the league's name does not contain. */
const OTHER_NAMES: Record<string, string> = {
  '1': 'world cup fifa mundial', '8': 'women world cup wwc fifa', '39': 'epl english premier league prem england', '40': 'efl england second division', '44': 'wsl women england fa', '48': 'carabao cup league cup england', '142': 'liga f femenina women spain españa',
  '2': 'ucl champions', '3': 'uel', '848': 'uecl', '253': 'mls usa', '254': 'nwsl women usa', '255': 'usl', '262': 'liga mx mexico', '479': 'cpl canpl canada', '525': 'uwcl women champions league uefa',
  '673': 'liga mx femenil women mexico', '1130': 'usl super league women usa', '1136': 'concacaf women champions cup', '1182': 'nsl women canada', '64': 'première ligue women france d1 arkema', '82': 'women germany', '139': 'women italy',
}

/** The name in the fan's language. */
const nameOf = (entry: DirectoryEntry) => spokenName({ id: entry.id, name: entry.name, shortName: entry.name, accent: '', providerId: entry.id })

function searchText(entry: DirectoryEntry): string {
  const base = `${entry.name} ${entry.country ?? ''} ${entry.alt ?? ''} ${nameOf(entry)} ${countryLabel(entry.country)}`.toLowerCase()
  const extras = Object.entries(DEMONYMS)
    .filter(([demonym]) => base.includes(demonym))
    .map(([, country]) => country)
  return searchWords(`${base} ${extras.join(' ')}`)
}

/** Every league the provider knows (~1,200, with country and current season), from the device cache when fresh. */
export async function loadLeagueDirectory(): Promise<DirectoryEntry[]> {
  const cached = readJson<Directory | null>(DIRECTORY_KEY, null)
  if (cached && Date.now() - new Date(cached.fetchedAt).getTime() < DIRECTORY_TTL_MS) return cached.leagues
  try {
    const leagues = (await fetchLeagueDirectory())
      .filter((l) => !/\b(U-?\d\d|Reserves?|Youth)\b/i.test(l.name))
      .map<DirectoryEntry>((l) => ({ id: l.id, name: leagueName(l.id, l.name), country: l.country, type: l.type, season: l.season, alt: OTHER_NAMES[l.id], table: l.table }))
    if (leagues.length === 0) return cached?.leagues ?? []
    writeJson<Directory>(DIRECTORY_KEY, { leagues, fetchedAt: new Date().toISOString() })
    return leagues
  } catch {
    return cached?.leagues ?? []
  }
}

/** The competitions most fans mean, best known first: Premier League, MLS, Liga MX, La Liga, Champions League, NWSL… */
const BEST_KNOWN = ['39', '253', '262', '140', '2', '254', '135', '78', '61', '40', '3', '71', '128', '479', '525', '44', '88', '94', '1', '8']

/**
 * Lower is better: the competitions we map by hand, then the popular list, then the rest. Within each, how well it answers
 * what was typed, then how well known it is. The source gives a country's main leagues its lowest numbers.
 */
function rankOf(entry: DirectoryEntry, q: string): number {
  const names = [entry.name, nameOf(entry)].map(searchWords)
  const countries = [entry.country ?? '', countryLabel(entry.country)].map(searchWords)
  const group = isMappedProviderId(entry.id) ? 0 : POPULAR_LEAGUE_FEED_IDS.includes(entry.id) ? 1 : 2
  const exact = names.includes(q) || countries.includes(q) || ` ${entry.alt ?? ''} `.includes(` ${q} `)
  const match = exact ? 0 : [...names, ...countries].some((one) => one.startsWith(q)) ? 1 : names.some((name) => ` ${name}`.includes(` ${q}`)) ? 2 : 3
  const known = BEST_KNOWN.indexOf(entry.id)
  return group * 1e8 + match * 1e7 + (known === -1 ? 100 + Number(entry.id) : known)
}

export function searchLeagues(directory: DirectoryEntry[], query: string, limit = 40): DirectoryEntry[] {
  const q = searchWords(query)
  if (!q) return []
  const terms = q.split(' ')
  return directory
    .filter((e) => {
      const text = searchText(e)
      return terms.every((t) => text.includes(t))
    })
    .sort((a, b) => rankOf(a, q) - rankOf(b, q))
    .slice(0, limit)
}

export function popularLeagues(directory: DirectoryEntry[]): DirectoryEntry[] {
  const byId = new Map(directory.map((e) => [e.id, e]))
  return POPULAR_LEAGUE_FEED_IDS.map((id) => byId.get(id)).filter((e): e is DirectoryEntry => Boolean(e))
}

/** A result's name without the country, which is written under it: "Liga F · Spain" → "Liga F". */
export function entryTitle(entry: DirectoryEntry): string {
  const name = nameOf(entry)
  const tail = ` · ${countryLabel(entry.country)}`
  return name.endsWith(tail) ? name.slice(0, -tail.length) : name
}

/** The app-side league for a directory entry — a known one when we map it by hand, otherwise registered from the provider. */
export function leagueForEntry(entry: DirectoryEntry): League {
  return leagueFromProvider(entry.id, entry.name, entry.country, entry.season ?? undefined, entry.type)
}

export { allLeagues, dynamicLeagueId, getLeague, isDynamicLeagueId, registerLeagues, shortLeagueName }
export type { DirectoryEntry, LeagueId }
