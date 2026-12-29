/**
 * TV and streaming listings, game by game: every competition in the U.S., and the few in Canada and Mexico whose
 * broadcasters say it themselves (the `named` ones in data/rights).
 * The competition map in data/watch.ts says where a league usually lives; this says where one game actually is
 * (USA Network or Peacock? ESPN Deportes too?). Listings come through /api/broadcasts, are kept on the device,
 * and are matched to our fixtures by league, kickoff and club names. A game with no match simply has no listing.
 */
import { getTeam } from '../data/teams'
import { broadcastFromListing, currentBook, namesChannels } from '../data/watch'
import type { Fixture, FixtureBroadcast, LeagueId } from '../domain/types'
import { askServer } from '../lib/ask'
import { readJson, writeJson } from '../lib/storage'
import { API_ORIGIN } from './apiFootball'

/** Our competitions → the listings feed's league codes. Leagues not here use the competition map only. */
const SLUGS: Partial<Record<LeagueId, string>> = {
  epl: 'eng.1',
  laliga: 'esp.1',
  seriea: 'ita.1',
  bundesliga: 'ger.1',
  ligue1: 'fra.1',
  mls: 'usa.1',
  eredivisie: 'ned.1',
  primeira: 'por.1',
  ucl: 'uefa.champions',
  uel: 'uefa.europa',
  uecl: 'uefa.europa.conf',
  uefasupercup: 'uefa.super_cup',
  eflcup: 'eng.league_cup',
  facup: 'eng.fa',
  communityshield: 'eng.charity',
  copadelrey: 'esp.copa_del_rey',
  supercopa: 'esp.super_cup',
  coppaitalia: 'ita.coppa_italia',
  supercoppa: 'ita.super_cup',
  dfbpokal: 'ger.dfb_pokal',
  leaguescup: 'concacaf.leagues.cup',
  usopencup: 'usa.open',
  ligamx: 'mex.1',
  brasileirao: 'bra.1',
  argprimera: 'arg.1',
  spfl: 'sco.1',
  superlig: 'tur.1',
  saudipro: 'ksa.1',
  worldcup: 'fifa.world',
  euros: 'uefa.euro',
  copaamerica: 'conmebol.america',
  goldcup: 'concacaf.gold',
  uefanations: 'uefa.nations',
  concacafnations: 'concacaf.nations.league',
  clubworldcup: 'fifa.cwc',
  libertadores: 'conmebol.libertadores',
  concacafcc: 'concacaf.champions',
  wcqconcacaf: 'fifa.worldq.concacaf',
  wcqconmebol: 'fifa.worldq.conmebol',
  wcquefa: 'fifa.worldq.uefa',
  championship: 'eng.2',
  sudamericana: 'conmebol.sudamericana',
  asiancup: 'afc.asian.cup',
  afcon: 'caf.nations',
  nwsl: 'usa.nwsl',
  wsl: 'eng.w.1',
  uwcl: 'uefa.wchampions',
  wwc: 'fifa.wwc',
  ligaf: 'esp.w.1',
  femenil: 'mex.w.1',
  wusl: 'usa.w.usl.1',
  wcc: 'concacaf.w.champions_cup',
  // Followed through "All leagues", so known by the data source's number.
  l41: 'eng.3',
  l42: 'eng.4',
  l64: 'fra.w.1',
  l73: 'bra.copa_do_brazil',
  l79: 'ger.2',
  l136: 'ita.2',
  l141: 'esp.2',
  l188: 'aus.1',
  l190: 'aus.w.1',
  l541: 'conmebol.recopa',
  l697: 'eng.w.league_cup',
  l698: 'eng.w.fa',
  l743: 'uefa.weuro',
  l927: 'concacaf.womens.championship',
  l1040: 'uefa.w.nations',
  l1057: 'concacaf.w.gold',
  l1168: 'fifa.intercontinental_cup',
  l1191: 'uefa.w.europa',
  l1217: 'fifa.w.champions_cup',
}

/** Only in the lists we keep ourselves, for Canada. The feed does not know them. */
const OURS: Partial<Record<LeagueId, string>> = { nsl: 'can.nsl', canpl: 'can.cpl' }

/** The feed's code for one of our competitions, where it has one. */
export const feedCodeOf = (id: LeagueId): string | undefined => SLUGS[id]

/** Every competition the listings feed covers. */
export function listedCompetitions(): LeagueId[] {
  return Object.keys(SLUGS)
}

/** The listings feed's codes for a game's competition. Usually one; women's friendlies are split over two. */
export function listingSlugs(fixture: Pick<Fixture, 'leagueId' | 'leagueName'>): string[] {
  if (!namesChannels(fixture.leagueId)) return []
  const known = SLUGS[fixture.leagueId] ?? (currentBook().perGame ? undefined : OURS[fixture.leagueId])
  if (known) return [known]
  const name = fixture.leagueName.toLowerCase()
  if (/^friendlies women/.test(name)) return ['fifa.friendly.w', 'fifa.shebelieves']
  if (/women/.test(name)) return []
  if (/^friendlies clubs|^club friendl/.test(name)) return ['club.friendly']
  if (/^friendl/.test(name)) return ['fifa.friendly']
  return []
}

const ET_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' })

/** The feed files games under the U.S. Eastern calendar day. */
export function easternDay(iso: string): string {
  return ET_DAY.format(new Date(iso)).replace(/-/g, '')
}

export interface ListingEvent {
  date: string
  home: string
  homeShort?: string
  away: string
  awayShort?: string
  names: string[]
  /** The feed's own number for the game, which is also its page at ESPN. */
  id?: string
  /** Set when the channel was read by hand from the broadcaster's own list. */
  by?: string
  checked?: string
}

/* ---------- name matching ---------- */

const NOISE = new Set(['fc', 'cf', 'afc', 'sc', 'ac', 'as', 'cd', 'ud', 'sd', 'rc', 'rcd', 'ca', 'club', 'de', 'la', 'el', 'the', 'and', 'of', 'fk', 'sk', 'bk', 'if', 'sv', 'vfl', 'vfb', 'tsg', 'ssc', 'us', 'calcio'])
const ALIAS: Record<string, string> = {
  man: 'manchester',
  utd: 'united',
  spurs: 'tottenham',
  wolves: 'wolverhampton',
  internazionale: 'inter',
  munchen: 'munich',
  koln: 'cologne',
  psg: 'paris',
  st: 'saint',
  lafc: 'los',
  nycfc: 'york',
  usa: 'united',
  lyonnais: 'lyon',
  rennais: 'rennes',
  brestois: 'brest',
}

/** Club name → comparable words: no accents, punctuation, or filler like "FC". */
export function nameWords(name: string): string[] {
  return name
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    // The feed files women's games under a women's league and leaves the word out of the club's name.
    .filter((w) => w && !NOISE.has(w) && w !== 'women' && w !== 'femenil' && !/^\d+$/.test(w))
    .map((w) => ALIAS[w] ?? w)
}

/** 0–1: share of the shorter name's words found in the other. */
export function nameScore(a: string, b: string): number {
  const wa = nameWords(a)
  const wb = nameWords(b)
  if (!wa.length || !wb.length) return 0
  const set = new Set(wb)
  const hits = wa.filter((w) => set.has(w)).length
  return hits / Math.min(wa.length, wb.length)
}

const CLOSE_MS = 20 * 60 * 1000

/**
 * Pair our fixtures with the feed's events for one league-day.
 * Kickoff must agree within 20 minutes; then the best club-name match wins. A lone fixture and a lone event
 * at the same kickoff are paired even when the names share no words (the feed spells some clubs its own way).
 */
export function matchListings(fixtures: Fixture[], events: ListingEvent[]): Map<string, ListingEvent> {
  const out = new Map<string, ListingEvent>()
  const takenEvents = new Set<number>()
  const teamName = (id: string) => getTeam(id)?.name ?? id
  const pairs: { fixture: Fixture; index: number; score: number }[] = []
  for (const fixture of fixtures) {
    const kick = new Date(fixture.kickoffUtc).getTime()
    events.forEach((ev, index) => {
      if (Math.abs(new Date(ev.date).getTime() - kick) > CLOSE_MS) return
      const best = (ours: string, theirs: string, short?: string) => Math.max(nameScore(ours, theirs), short ? nameScore(ours, short) : 0)
      const home = best(teamName(fixture.homeTeamId), ev.home, ev.homeShort)
      const away = best(teamName(fixture.awayTeamId), ev.away, ev.awayShort)
      // Both clubs must look right; one good name and one stranger is not a match.
      pairs.push({ fixture, index, score: home >= 0.5 && away >= 0.5 ? home + away : 0 })
    })
  }
  pairs.sort((a, b) => b.score - a.score)
  for (const p of pairs) {
    if (p.score < 1.5 || out.has(p.fixture.id) || takenEvents.has(p.index)) continue
    out.set(p.fixture.id, events[p.index])
    takenEvents.add(p.index)
  }
  // Leftovers: one unmatched fixture and one unmatched event sharing a kickoff slot.
  for (const fixture of fixtures) {
    if (out.has(fixture.id)) continue
    const kick = new Date(fixture.kickoffUtc).getTime()
    const near = (t: string) => Math.abs(new Date(t).getTime() - kick) <= CLOSE_MS
    const freeEvents = events.map((ev, index) => ({ ev, index })).filter((x) => !takenEvents.has(x.index) && near(x.ev.date))
    const freeFixtures = fixtures.filter((f) => !out.has(f.id) && near(f.kickoffUtc))
    if (freeEvents.length === 1 && freeFixtures.length === 1) {
      out.set(fixture.id, freeEvents[0].ev)
      takenEvents.add(freeEvents[0].index)
    }
  }
  return out
}

/** Outlets whose games have a page of their own under the feed's number, on the web and in the ESPN app. */
const AT_ESPN = new Set(['espn-plus', 'espn-unlimited', 'espn', 'espn2', 'espn-deportes', 'abc'])

export function broadcastsFromNames(names: string[], by?: string, checked?: string, gameId?: string): FixtureBroadcast[] {
  const out: FixtureBroadcast[] = []
  for (const n of names) {
    const b = broadcastFromListing(n)
    if (!b) continue
    if (out.some((x) => x.id === b.id && x.name === b.name)) continue
    const page = gameId && AT_ESPN.has(b.id) ? { page: `https://www.espn.com/soccer/match/_/gameId/${gameId}` } : {}
    out.push({ ...b, ...page, ...(by ? { by, checked } : {}) })
  }
  return out
}

/* ---------- device cache + fetch ---------- */

const CACHE_KEY = 'sfp.tv.v2'
const FRESH_MS = 20 * 60 * 1000
const KEEP_MS = 10 * 24 * 60 * 60 * 1000

interface DayEntry {
  at: string
  events: ListingEvent[]
}
type Cache = Record<string, DayEntry>

/** The same game is on other channels in another country, so each country has a shelf of its own. */
const shelf = (key: string) => (currentBook().country === 'us' ? key : `${currentBook().country}:${key}`)

/** Listings read this visit for games the fan does not follow: far too many to keep on the phone. */
const thisVisit: Cache = {}

function readCache(): Cache {
  return { ...thisVisit, ...readJson<Cache>(CACHE_KEY, {}) }
}

/** Keep these league-days on the phone, and drop what is older than ten days. */
function keepOnPhone(found: Cache): void {
  const cutoff = Date.now() - KEEP_MS
  const all = { ...readJson<Cache>(CACHE_KEY, {}), ...found }
  writeJson(CACHE_KEY, Object.fromEntries(Object.entries(all).filter(([, v]) => new Date(v.at).getTime() >= cutoff)))
}

const inflight = new Map<string, Promise<Record<string, ListingEvent[]>>>()

/** Every competition asked for on one day, in one trip. Competitions without an answer are simply absent. */
async function fetchDay(day: string, slugs: string[]): Promise<Record<string, ListingEvent[]>> {
  const asked = [...slugs].sort().join(',')
  const { country } = currentBook()
  const key = `${country}|${day}|${asked}`
  const running = inflight.get(key)
  if (running) return running
  const job = (async () => {
    try {
      const { body } = await askServer<{ leagues?: Record<string, ListingEvent[]> }>(`${API_ORIGIN}/api/broadcasts?leagues=${asked}&date=${day}${country === 'us' ? '' : `&country=${country}`}`)
      return body?.leagues ?? {}
    } catch {
      return {}
    } finally {
      inflight.delete(key)
    }
  })()
  inflight.set(key, job)
  return job
}

/** The server takes at most this many competitions per trip. */
const PER_TRIP = 60

function groupByDay(fixtures: Fixture[]): Map<string, { slug: string; day: string; fixtures: Fixture[] }> {
  const groups = new Map<string, { slug: string; day: string; fixtures: Fixture[] }>()
  for (const fixture of fixtures) {
    if (fixture.status === 'postponed') continue
    const day = easternDay(fixture.kickoffUtc)
    for (const slug of listingSlugs(fixture)) {
      const key = `${slug}|${day}`
      const g = groups.get(key) ?? { slug, day, fixtures: [] }
      g.fixtures.push(fixture)
      groups.set(key, g)
    }
  }
  return groups
}

/** The channels of `fixtures`, read out of league-days we have. */
function resolve(groups: ReturnType<typeof groupByDay>, cache: Cache, on: (key: string) => string = shelf): Record<string, FixtureBroadcast[]> {
  const out: Record<string, FixtureBroadcast[]> = {}
  for (const [key, g] of groups) {
    const entry = cache[on(key)]
    if (!entry) continue
    for (const [fixtureId, ev] of matchListings(g.fixtures, entry.events)) {
      const list = broadcastsFromNames(ev.names, ev.by, ev.checked, /^\d+$/.test(ev.id ?? '') ? ev.id : undefined)
      if (list.length) out[fixtureId] = list
    }
  }
  return out
}

/** Which league-days hold the channels of these games, and a way to read them once they are in. For the server. */
export function listingsNeeded(fixtures: Fixture[]): { days: { slug: string; day: string }[]; read: (events: Record<string, ListingEvent[]>) => Record<string, FixtureBroadcast[]> } {
  const groups = groupByDay(fixtures)
  return {
    days: [...groups.values()].map(({ slug, day }) => ({ slug, day })),
    read: (events) => resolve(groups, Object.fromEntries(Object.entries(events).map(([key, list]) => [key, { at: '', events: list }])), (key) => key),
  }
}

/** Listings already on the device for these fixtures — instant, may be a little old. */
export function cachedBroadcasts(fixtures: Fixture[]): Record<string, FixtureBroadcast[]> {
  return resolve(groupByDay(fixtures), readCache())
}

/**
 * Fetch whatever is missing or older than 20 minutes, then return listings for these fixtures.
 * The fan's own week is kept on the phone for the next visit; anything else only for this one.
 */
export async function loadBroadcasts(fixtures: Fixture[], { keep = true } = {}): Promise<Record<string, FixtureBroadcast[]>> {
  const groups = groupByDay(fixtures)
  const cache = readCache()
  const now = Date.now()
  const stale = [...groups.entries()].filter(([key, g]) => {
    const entry = cache[shelf(key)]
    if (!entry) return true
    const age = now - new Date(entry.at).getTime()
    // A finished day's listing does not change; keep it instead of asking again.
    const allDone = g.fixtures.every((f) => f.status === 'final')
    return allDone ? false : age > FRESH_MS
  })
  const byDay = new Map<string, string[]>()
  for (const [, g] of stale) byDay.set(g.day, [...(byDay.get(g.day) ?? []), g.slug])
  const found: Cache = {}
  const { country } = currentBook()
  await Promise.all(
    [...byDay].flatMap(([day, slugs]) =>
      Array.from({ length: Math.ceil(slugs.length / PER_TRIP) }, (_, i) => slugs.slice(i * PER_TRIP, (i + 1) * PER_TRIP)).map(async (some) => {
        const answer = await fetchDay(day, some)
        for (const [slug, events] of Object.entries(answer)) if (Array.isArray(events)) found[shelf(`${slug}|${day}`)] = { at: new Date().toISOString(), events }
      }),
    ),
  )
  // The fan chose another country while this was on its way: these channels are not theirs any more.
  if (currentBook().country !== country) return {}
  if (keep && Object.keys(found).length) keepOnPhone(found)
  if (!keep) Object.assign(thisVisit, found)
  return resolve(groups, { ...cache, ...found })
}

/** Attach listings to fixtures; untouched fixtures keep their identity so React can skip work. */
export function attachBroadcasts(fixtures: Fixture[], tv: Record<string, FixtureBroadcast[]>): Fixture[] {
  let changed = false
  const next = fixtures.map((f) => {
    const list = tv[f.id]
    if (!list) return f
    changed = true
    return { ...f, broadcasts: list }
  })
  return changed ? next : fixtures
}
