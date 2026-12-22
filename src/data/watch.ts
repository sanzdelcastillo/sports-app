import type { AccessState, DestinationId, Fixture, FixtureBroadcast, WatchAvailability, WatchDestination } from '../domain/types'
import { BOOKS, COUNTRIES, type Country, type Provider, type RightsBook, type Route } from './rights'

export type { Country, Provider } from './rights'

/* ---------- which country's channels ---------- */

/**
 * One fan, one country at a time: the screens, alerts and share texts all ask the same list. The choice itself is
 * kept with the fan's other settings (stores/AppState), which sets it here before anything is drawn.
 */
let book: RightsBook = BOOKS.us

export function setCountry(country: Country): void {
  book = BOOKS[country]
}

export function currentBook(): RightsBook {
  return book
}

/** Services in this country, apps first. */
export function providers(): Provider[] {
  return book.providers
}

const byId = new Map(COUNTRIES.map((c) => [c, new Map(BOOKS[c].providers.map((p) => [p.id, p]))]))

/** A service as this country knows it. */
export function providerOf(id: DestinationId): Provider | undefined {
  return byId.get(book.country)!.get(id)
}

/** True for any service in any country: a setup code may come from a phone somewhere else. */
export function isKnownService(id: string): boolean {
  return COUNTRIES.some((c) => byId.get(c)!.has(id as DestinationId))
}

/** The services a fan has ticked that exist where they are now. */
export function servicesHere(subscribed: DestinationId[]): DestinationId[] {
  return subscribed.filter((id) => byId.get(book.country)!.has(id))
}

const carriersOf = (id: DestinationId): DestinationId[] => book.carriedBy[id] ?? []

/** Every outlet the competition map can name: for the hygiene check. */
export function mappedRouteIds(): DestinationId[] {
  const ids = new Set<DestinationId>()
  for (const routes of Object.values(book.map)) for (const r of routes ?? []) ids.add(r.id)
  return [...ids]
}

/* ---------- listings ---------- */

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
  const names = ids.slice(0, max).map((id) => providerOf(id)?.name ?? id)
  if (names.length <= 1) return names.join('')
  return `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`
}

interface Reach {
  owned: boolean
  via?: Provider
}

/** A channel is watched inside the TV package that carries it; a service that came included keeps its own app. */
const inOwnApp = (id: DestinationId) => book.ownApp.includes(id)

/** The outlet's language, when it is not the one most outlets here use. */
function tongue(d: { es?: boolean; fr?: boolean }): string {
  return d.es ? ' (Spanish)' : d.fr ? ' (French)' : ''
}

/** Can the user reach this outlet — ticked directly, or through an app or TV package that carries it? */
function reach(id: DestinationId, owned: Set<DestinationId>): Reach {
  if (owned.has(id)) return { owned: true }
  const carrier = carriersOf(id).find((c) => owned.has(c))
  return carrier ? { owned: true, via: providerOf(carrier) } : { owned: false }
}

function noteFor(d: WatchDestination): string {
  const lead = d.es ? 'Spanish-language. ' : d.fr ? 'French-language. ' : ''
  if (d.some) return `${lead}Shows some games of this competition. Not confirmed for this one.`
  if (d.kind === 'free') return `${lead}No subscription needed.`
  if (d.owned && d.via && inOwnApp(d.id)) {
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
  const listed = book.perGame && Boolean(fixture.broadcasts?.length)
  let routes: (Route & { name?: string; page?: string })[]

  if (listed) {
    routes = fixture.broadcasts!.map((b) => ({ id: b.id, name: b.name, page: b.page }))
    // NBC's Premier League games also stream on Peacock, which the listing leaves out.
    if (fixture.leagueId === 'epl' && routes.some((r) => r.id === 'nbc') && !routes.some((r) => r.id === 'peacock')) {
      routes.push({ id: 'peacock' })
    }
    // A list we read by hand names the English channel only, so keep the usual Spanish ones as "selected games".
    if (fixture.broadcasts!.some((b) => b.by)) {
      for (const r of book.routes(fixture)) if (r.some && providerOf(r.id)?.es && !routes.some((x) => x.id === r.id)) routes.push(r)
    }
  } else {
    routes = book.routes(fixture)
  }

  const availability = routes.length ? availabilityFor(fixture.status) : 'unknown'
  const seen = new Set<string>()
  const destinations: WatchDestination[] = []
  for (const route of routes) {
    const key = route.id === 'other-tv' ? `other:${route.name}` : route.id
    if (seen.has(key)) continue
    seen.add(key)
    const provider = providerOf(route.id)
    const how = route.id === 'other-tv' ? { owned: false } : reach(route.id, owned)
    const dest: WatchDestination = {
      id: route.id,
      name: provider?.name ?? route.name ?? 'TV',
      shortName: provider?.shortName ?? route.name ?? 'TV',
      url: provider?.url ?? 'https://www.google.com/search?q=' + encodeURIComponent(`${route.name ?? ''} live stream`),
      app: provider?.app,
      page: route.page,
      kind: provider?.kind ?? 'linear',
      availability,
      note: '',
      owned: how.owned && !route.some,
      via: how.owned && how.via && !route.some ? { id: how.via.id, shortName: how.via.shortName, url: how.via.url, app: how.via.app, channelApps: how.via.channelApps } : undefined,
      carriers: carriersOf(route.id).map((c) => providerOf(c)?.shortName ?? c),
      es: provider?.es,
      fr: provider?.fr,
      some: route.some,
      listed: listed && !route.some,
    }
    dest.note = noteFor(dest)
    destinations.push(dest)
  }

  // Order: yours in the usual language (an app before a TV channel), free, yours in another language, the rest as
  // mapped, and outlets with selected games last.
  const rank = (d: WatchDestination) =>
    d.some ? 6 : d.owned && !tongue(d) ? (d.kind === 'linear' ? 1 : 0) : d.kind === 'free' && !tongue(d) ? 2 : d.owned ? 3 : tongue(d) ? 5 : 4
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
  note: `No channel or app in ${book.place} has been listed for this game yet.`,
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
  /** The page of this very game there, when we know it. It shows the score, so not for a fan who is hiding scores. */
  gameUrl?: string
  /** Plain words for share text and alerts, e.g. "USA Network (on YouTube TV)". */
  where: string
}

/**
 * Where a button for this outlet goes. For a fan who has it, that is the app itself: the TV package that carries the
 * channel, or the outlet's own app. For anyone else it is the page that says what the service is.
 */
function doorOf(d: WatchDestination, mine: boolean): { shortName: string; url: string; page?: string } {
  if (!mine) return { shortName: d.shortName, url: d.url }
  const inside = d.via && !d.via.channelApps && !inOwnApp(d.id) ? d.via : null
  return inside ? { shortName: inside.shortName, url: inside.app ?? inside.url } : { shortName: d.shortName, url: d.app ?? d.url, page: d.page }
}

function access(state: AccessState, destination: WatchDestination, label: string, where = destination.shortName): Access {
  const door = doorOf(destination, state === 'owned' || state === 'free')
  return { state, destination, label, openName: door.shortName, openUrl: door.url, gameUrl: door.page, where }
}

/**
 * What the user's own service list says about this fixture.
 * Self-reported: "owned" means the user ticked the service (or a TV package carrying it), nothing more.
 */
export function accessFor(fixture: Fixture, subscribed: DestinationId[]): Access {
  const { destinations, splitIds } = plan(fixture, subscribed)
  if (destinations.length === 0) {
    return access('unknown', UNKNOWN(fixture), book.noListing, 'not confirmed yet')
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
    if (!book.perGame) return access('pending', first, `${names.slice(0, 2).join(' or ')}`, either)
    return access('pending', first, `${names.slice(0, 2).join(' or ')} · not set yet`, `${either} (channel not set yet)`)
  }

  const whereOf = (d: WatchDestination) =>
    (d.via ? `${d.shortName} (${inOwnApp(d.id) ? 'with' : 'on'} ${d.via.shortName})` : d.shortName) + tongue(d)

  const mine = full.find((d) => d.owned && !tongue(d)) ?? null
  if (mine) return access('owned', mine, `In your apps · ${mine.shortName}`, whereOf(mine))
  const free = full.find((d) => d.kind === 'free' && !tongue(d))
  if (free) return access('free', free, `Free on ${free.shortName}`, free.shortName)
  const mineOther = full.find((d) => d.owned)
  if (mineOther) return access('owned', mineOther, `In your apps · ${mineOther.shortName}${tongue(mineOther)}`, whereOf(mineOther))
  const freeOther = full.find((d) => d.kind === 'free')
  if (freeOther) return access('free', freeOther, `Free on ${freeOther.shortName}${tongue(freeOther)}`, whereOf(freeOther))

  // Nothing of theirs: name what they'd need, a streaming app in the usual language first, then a channel.
  const need = full.find((d) => !tongue(d) && d.kind !== 'linear') ?? full.find((d) => !tongue(d)) ?? full[0]
  if (!need) {
    // Only "selected games" outlets are known and none is listed for this game.
    return access('unknown', UNKNOWN(fixture), book.noListing, 'not confirmed yet')
  }
  if (need.id === 'other-tv') return access('missing', need, `On ${need.shortName}`, whereOf(need))
  return access('missing', need, `Needs ${need.shortName}${tongue(need)}`, whereOf(need))
}

export function primaryDestination(fixture: Fixture, subscribed: DestinationId[]): WatchDestination {
  return accessFor(fixture, subscribed).destination
}

const shortDay = (day: string) => new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))

/** One line for the Watch tab: how sure the list is. */
export function listingNote(fixture: Fixture): string {
  if (book.perGame) {
    const read = fixture.broadcasts?.find((b) => b.by)
    if (read) return `From ${read.by}'s own schedule${read.checked ? `, read on ${shortDay(read.checked)}` : ''}.`
    if (fixture.broadcasts?.length) return 'Listed for this game.'
  }
  const routes = book.routes(fixture)
  if (!routes.length) return ''
  if (!book.perGame) {
    if (routes.some((r) => r.split)) return `These two share the competition in ${book.place}, so check which one has this game.`
    if (routes.every((r) => r.some)) return `Only some games of this competition are shown in ${book.place}. Check whether this is one of them.`
    return `${book.usual} There is no list of channels game by game here yet, so check before kickoff.`
  }
  if (routes.some((r) => r.split) && fixture.status === 'scheduled') {
    return 'The broadcaster has not said which of these gets this game yet. That usually comes about a week ahead.'
  }
  if (routes.every((r) => r.some)) return `Only some games of this competition are shown in ${book.place}, and this one is not listed yet.`
  return `${book.usual} ${fixture.status === 'scheduled' ? 'The listing for this game is not out yet.' : 'No listing named a channel for this game.'}`
}

/** Where the Watch tab's button should go for one outlet: the package carrying a channel, else the outlet itself. */
export function openTarget(d: WatchDestination): { shortName: string; url: string; page?: string } {
  return doorOf(d, Boolean(d.owned) || (d.kind === 'free' && !d.some))
}

/** Apps and TV packages that carry a channel, as a sentence fragment ("YouTube TV, Fubo or cable"). */
export function carriersText(id: DestinationId): string {
  return listNames(carriersOf(id), 6)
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
