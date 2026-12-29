import type { AccessState, DestinationId, Fixture, FixtureBroadcast, LeagueId, WatchAvailability, WatchDestination } from '../domain/types'
import { monthAndDay } from '../lib/time'
import { andList, language, orList, said, t } from '../lib/words'
import { BOOKS, COUNTRIES, type Country, type Provider, type RightsBook, type Route, type Voice, type VoiceChoice } from './rights'
import { some } from './rights/types'
import { getTeam } from './teams'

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

/**
 * The commentary the fan picked, set the same way. Null until they pick one: then it is the language the app speaks.
 */
let picked: VoiceChoice | null = null

export function setVoice(choice: VoiceChoice | null): void {
  picked = choice
}

export function pickedVoice(): VoiceChoice | null {
  return picked
}

/** What to put first right now. A choice that does not exist in this country (French in the U.S.) is left aside. */
export function voiceNow(): VoiceChoice {
  if (picked && (picked === 'any' || book.voices.includes(picked))) return picked
  return book.voices.includes(language()) ? language() : 'en'
}

/** True where a game of this competition says itself which channel it is on, and not only who has the competition. */
export function namesChannels(leagueId: LeagueId): boolean {
  return book.perGame || book.named.includes(leagueId)
}

/** The country, for the middle of a sentence: "the U.S.". */
export function placeName(): string {
  return said(book.place)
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

/** Every outlet the lists can name: for the hygiene check. */
export function mappedRouteIds(): DestinationId[] {
  const all = [...Object.values(book.map), ...Object.values(book.byClub).flatMap((clubs) => clubs!.map((c) => c.routes)), ...book.friendlies.map((f) => f.routes)]
  return [...new Set(all.flatMap((routes) => routes ?? []).map((r) => r.id))]
}

const plainName = (teamId: string) => (getTeam(teamId)?.name ?? '').normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase()

/** Who usually shows a game like this one here: by competition, by the home club, or by who plays a friendly. */
function usualRoutes(fixture: Fixture): Route[] {
  if (/^friendl/i.test(fixture.leagueName)) return book.friendlies.find((f) => f.covers(plainName(fixture.homeTeamId), plainName(fixture.awayTeamId)))?.routes ?? []
  const clubs = book.byClub[fixture.leagueId]
  if (clubs) return clubs.find((c) => c.match.test(plainName(fixture.homeTeamId)))?.routes ?? clubs[clubs.length - 1].routes
  const routes = book.map[fixture.leagueId] ?? []
  // Once a contract is over it promises nothing: the list then only says where the games used to be.
  const last = book.ends[fixture.leagueId]
  return last && fixture.kickoffUtc.slice(0, 10) > last ? routes.map(({ id }) => some(id)) : routes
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
  'telemundo deportes ahora': 'telemundo-ahora',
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
  'bein sports en español': 'bein',
  'bein sports connect': 'bein-connect',
  'bein connect': 'bein-connect',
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
  // Canada
  tsn: 'tsn',
  'tsn premium': 'tsn-plus',
  'tsn+': 'tsn-plus',
  sportsnet: 'sportsnet',
  'sportsnet+': 'sportsnet',
  onesoccer: 'onesoccer',
  rds: 'rds',
  // Mexico
  'vix premium': 'univision',
  'disney+': 'disney-plus',
  'disney+ premium': 'disney-plus',
  'canal 5': 'canal5',
  'azteca 7': 'azteca7',
  'claro sports': 'claro-sports',
  'sky sports': 'sky-mx',
}

/** Turn a name from the listings feed into a broadcast entry. */
export function broadcastFromListing(name: string): FixtureBroadcast | null {
  const clean = name.trim()
  if (!clean) return null
  // TSN is five channels, and a fan with a TV box wants the number.
  if (/^TSN ?[1-5](\/[1-5])*$/i.test(clean)) return { id: 'tsn', name: clean.toUpperCase().replace(' ', '') }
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

interface Reach {
  owned: boolean
  via?: Provider
}

/** A channel is watched inside the TV package that carries it; a service that came included keeps its own app. */
const inOwnApp = (id: DestinationId) => book.ownApp.includes(id)

interface Tongue {
  es?: boolean
  fr?: boolean
  both?: boolean
}

const spokenIn = (d: Tongue): Voice => (d.es ? 'es' : d.fr ? 'fr' : 'en')

/** The language a service shows a competition in: Peacock has the Premier League in English and Serie A in Spanish. */
export function tongueFor(provider: Provider | undefined, leagueId?: LeagueId): Pick<Tongue, 'es' | 'fr'> {
  return { es: provider?.es || (leagueId !== undefined && provider?.esIn?.includes(leagueId)) || undefined, fr: provider?.fr }
}

/** The outlet's language when it is not the one most outlets here use, for texts someone else will read. */
export function tongueOf(d: Tongue): string {
  return d.es ? ` (${t('Spanish|audio')})` : d.fr ? ` (${t('French|audio')})` : ''
}
/** Coverage in the language the fan wants, where most of the rest is in English: it comes first, and needs no note. */
const inTheirs = (d: Tongue) => {
  const voice = voiceNow()
  return voice !== 'en' && (spokenIn(d) === voice || (voice === 'es' && Boolean(d.both)))
}
/** Coverage in a language the fan did not ask for: offered after the rest. */
const foreign = (d: Tongue) => spokenIn(d) !== 'en' && voiceNow() !== 'any' && !inTheirs(d)
const tongue = (d: Tongue) => (inTheirs(d) ? '' : tongueOf(d))

/** Can the user reach this outlet — ticked directly, or through an app or TV package that carries it? */
function reach(id: DestinationId, owned: Set<DestinationId>): Reach {
  if (owned.has(id)) return { owned: true }
  const carrier = carriersOf(id).find((c) => owned.has(c))
  return carrier ? { owned: true, via: providerOf(carrier) } : { owned: false }
}

/** True when the fan ticked this outlet, or something that carries it. */
export function isMine(id: DestinationId, subscribed: DestinationId[]): boolean {
  return reach(id, new Set(subscribed)).owned
}

function noteFor(d: WatchDestination): string {
  return (d.usual ? `${t('Usually here. Not confirmed for this game.')} ` : '') + tongueNote(d) + whatItTakes(d)
}

function tongueNote(d: WatchDestination): string {
  return d.both ? `${t('Commentary in English or Spanish.')} ` : d.es ? `${t('Spanish-language.')} ` : d.fr ? `${t('French-language.')} ` : ''
}

/** What a fan needs to watch there, as far as we can know. */
function whatItTakes(d: WatchDestination): string {
  if (d.some) return t('Shows some games of this competition. Not confirmed for this one.')
  if (d.kind === 'free') return t('No subscription needed.')
  if (d.owned && d.via && inOwnApp(d.id)) {
    return t('Included with {package}, which you marked as yours. Watch in the {app} app, signed in with {package}.', { package: d.via.shortName, app: d.shortName.replace('+', '') })
  }
  if (d.owned && d.via) return t("On {package}, which you marked as yours. We can't check your account.", { package: d.via.shortName })
  if (d.owned) return t("On a service you marked as yours. We can't check your account.")
  if (d.carriers?.length) {
    const list = andList(d.carriers)
    return d.kind === 'linear' ? t('A TV channel. Carried by {list}.', { list }) : t('Not in your apps. Also inside {list}.', { list })
  }
  if (d.id === 'other-tv') return t("Named in the listing for this game. We don't know this outlet well enough to say what it costs.")
  return d.kind === 'linear' ? t('A TV channel. Needs an antenna or a TV package.') : t('Not in your apps.')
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
  const listed = namesChannels(fixture.leagueId) && Boolean(fixture.broadcasts?.length)
  let routes: (Route & { name?: string; page?: string })[]

  if (listed) {
    routes = fixture.broadcasts!.map((b) => ({ id: b.id, name: b.name, page: b.page }))
    // NBC's Premier League games also stream on Peacock, which the listing leaves out.
    if (fixture.leagueId === 'epl' && routes.some((r) => r.id === 'nbc') && !routes.some((r) => r.id === 'peacock')) {
      routes.push({ id: 'peacock' })
    }
    const spoken = (id: DestinationId) => tongueFor(providerOf(id), fixture.leagueId).es
    // A list we read by hand names the English channel only, so keep the usual Spanish ones as "selected games".
    const english = fixture.broadcasts!.some((b) => b.by) && !routes.some((r) => spoken(r.id))
    for (const r of usualRoutes(fixture)) if ((r.every || (r.some && english && spoken(r.id))) && !routes.some((x) => x.id === r.id)) routes.push(r)
  } else {
    routes = usualRoutes(fixture)
  }

  // Where every game gets named (the U.S.), a usual home says nothing certain about one that has not been. Elsewhere the
  // list is all anyone has, and the game's page says so.
  const unsure = !listed && book.perGame
  const availability = routes.length ? availabilityFor(fixture.status) : 'unknown'
  const seen = new Set<string>()
  const destinations: WatchDestination[] = []
  for (const route of routes) {
    const key = route.id === 'other-tv' ? `other:${route.name}` : route.id
    if (seen.has(key)) continue
    seen.add(key)
    const provider = providerOf(route.id)
    const { es, fr } = tongueFor(provider, fixture.leagueId)
    const how = route.id === 'other-tv' ? { owned: false } : reach(route.id, owned)
    // "TSN4" for a fan who has TSN; "TSN" for one who would need it.
    const number = provider ? route.name : undefined
    const dest: WatchDestination = {
      id: route.id,
      name: said(number ?? provider?.name ?? route.name ?? 'TV'),
      shortName: said((how.owned ? number : undefined) ?? provider?.shortName ?? route.name ?? 'TV'),
      url: provider?.url ?? 'https://www.google.com/search?q=' + encodeURIComponent(`${route.name ?? ''} live stream`),
      app: provider?.app,
      page: route.page,
      kind: provider?.kind ?? 'linear',
      availability,
      note: '',
      owned: how.owned && !route.some,
      via: how.owned && how.via && !route.some ? { id: how.via.id, shortName: said(how.via.shortName), url: how.via.url, app: how.via.app, channelApps: how.via.channelApps } : undefined,
      carriers: carriersOf(route.id).map((c) => said(providerOf(c)?.shortName ?? c)),
      es,
      fr,
      both: provider?.both?.includes(fixture.leagueId),
      antenna: provider?.antenna,
      some: route.some,
      usual: (unsure && !route.some && !route.split && !route.every) || undefined,
      listed: listed && !route.some && !route.every,
    }
    dest.note = noteFor(dest)
    destinations.push(dest)
  }

  // Order: yours (an app before a TV channel), free, yours in another language, the rest as mapped, and outlets with
  // selected games last. Within each, coverage in the Spanish or French the fan asked for before the rest.
  const rank = (d: WatchDestination) =>
    (d.some ? 6 : d.owned && !foreign(d) ? (d.kind === 'linear' ? 1 : 0) : d.kind === 'free' && !foreign(d) ? 2 : d.owned ? 3 : foreign(d) ? 5 : 4) -
    (inTheirs(d) ? (d.owned ? 2 : 0.5) : 0)
  const ordered = destinations.map((d, i) => ({ d, i })).sort((a, b) => rank(a.d) - rank(b.d) || a.i - b.i).map((x) => x.d)

  const splitIds = listed ? [] : routes.filter((r) => r.split).map((r) => r.id)
  return { destinations: ordered, listed, splitIds }
}

const UNKNOWN = (fixture: Fixture): WatchDestination => ({
  id: 'unknown',
  name: t('Unknown'),
  shortName: t('Unknown'),
  url: 'https://www.google.com/search?q=' + encodeURIComponent(t('{competition} where to watch', { competition: fixture.leagueName })),
  kind: 'subscription',
  availability: 'unknown',
  note: t('No channel or app in {place} has been listed for this game yet.', { place: placeName() }),
})

export function destinationsForFixture(fixture: Fixture, subscribed: DestinationId[]): WatchDestination[] {
  const { destinations } = plan(fixture, subscribed)
  return destinations.length ? destinations : [UNKNOWN(fixture)]
}

/** The outlet itself, and every app or TV package that has it inside. */
export function waysTo(id: DestinationId): DestinationId[] {
  return [id, ...carriersOf(id)]
}

/**
 * What it takes to be sure of a game: any one of `certain`, or else every one of `options`, because nobody has said yet
 * which of those will have it. In the commentary the fan wants, where there is any.
 */
export function needsFor(fixture: Fixture): { certain: DestinationId[]; options: DestinationId[]; free: boolean } {
  const { destinations, splitIds } = plan(fixture, [])
  const every = destinations.filter((d) => !d.some && d.id !== 'other-tv')
  const theirs = every.filter((d) => !foreign(d))
  const pool = theirs.length ? theirs : every
  const certain = pool.filter((d) => !splitIds.includes(d.id))
  return { certain: certain.map((d) => d.id), options: pool.filter((d) => splitIds.includes(d.id)).map((d) => d.id), free: certain.some((d) => d.kind === 'free') }
}

/** The outlets that have this game for certain: not those a broadcaster still has to choose between, nor a usual home. */
export function sureDestinations(fixture: Fixture): WatchDestination[] {
  const { destinations, splitIds } = plan(fixture, [])
  return destinations.filter((d) => !d.some && !d.usual && !splitIds.includes(d.id))
}

/**
 * Every outlet that has this game for certain, for something others will read: "NBC, Peacock, Telemundo (Spanish)".
 * One channel picked for the fan would give away which apps they pay for. Nothing while nobody has said.
 */
export function sureOutlets(fixture: Fixture, most = 4): string {
  const access = accessFor(fixture, [])
  if (access.state === 'unknown') return ''
  if (access.state === 'pending') return access.where
  return [...new Set(sureDestinations(fixture).map((d) => d.shortName + tongueOf(d)))].slice(0, most).join(', ')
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
  /** True when `where` names several outlets and only one of them will have the game. */
  either: boolean
  /** True when this is only where the competition usually is: nobody has said that this game is there. */
  usual: boolean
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

function access(state: AccessState, destination: WatchDestination, label: string, where = destination.shortName, either = false): Access {
  const door = doorOf(destination, state === 'owned' || state === 'free')
  return { state, destination, label, openName: door.shortName, openUrl: door.url, gameUrl: door.page, where, either, usual: false }
}

/** One outlet by itself, for a list that is about that outlet: the free games name the free one, whatever else a fan has. */
export function accessVia(destination: WatchDestination): Access {
  return access('free', destination, freeLabel(destination.shortName + tongue(destination)), destination.shortName + tongue(destination))
}

const mineLabel = (service: string) => t('In your apps · {service}', { service })
const freeLabel = (service: string) => t('Free on {service}', { service })

/**
 * What the user's own service list says about this fixture.
 * Self-reported: "owned" means the user ticked the service (or a TV package carrying it), nothing more.
 * `trusting` takes a competition's usual home at its word, for sums about the weeks ahead ("My soccer bill").
 */
export function accessFor(fixture: Fixture, subscribed: DestinationId[], { trusting = false } = {}): Access {
  const { destinations, splitIds } = plan(fixture, subscribed)
  if (destinations.length === 0) {
    return access('unknown', UNKNOWN(fixture), said(book.noListing), t('not confirmed yet'))
  }
  const every = destinations.filter((d) => !d.some)

  // The broadcaster has not picked the outlet yet: only "yours" if every possible outlet is. An app that has the game
  // whichever channel gets it settles the matter, for a fan who has that app or has none of the channels.
  const options = every.filter((d) => splitIds.includes(d.id))
  const certain = every.filter((d) => !options.includes(d))
  const settled = certain.some((d) => d.owned || d.kind === 'free') || (certain.length > 0 && !options.some((d) => d.owned))
  const full = settled ? certain : every
  if (options.length && !settled) {
    const names = options.map((d) => d.shortName)
    const either = orList(names.slice(0, 3))
    const two = orList(names.slice(0, 2))
    if (options.every((d) => d.owned)) {
      // The one that has the rest inside it is the one to open: TSN Premium for the TSN channels too.
      const whole = options.find((d) => !d.via && options.every((x) => x === d || x.via?.id === d.id))
      if (whole) return access('owned', whole, mineLabel(whole.shortName), whole.shortName)
      // One app or package covering every outlet (FOX One for FS1/FS2/FOX) reads better than the channel list.
      const carrier = options[0].via?.shortName
      const sameCarrier = Boolean(carrier) && options.every((d) => d.via?.shortName === carrier)
      return access('owned', options[0], mineLabel(sameCarrier ? carrier! : two), sameCarrier ? t('{channel} (on {package})', { channel: either, package: carrier! }) : either, true)
    }
    const first = options.find((d) => d.owned) ?? options[0]
    if (!namesChannels(fixture.leagueId)) return access('pending', first, two, either, true)
    return access('pending', first, t('{either} · not set yet', { either: two }), t('{either} (channel not set yet)', { either }), true)
  }

  // Only the usual home is known, and nobody has said that this game is there: say so. A service with every game settles
  // it for a fan who has that one, and so does one in their language, unless the usual home is free.
  const usual = trusting ? [] : full.filter((d) => d.usual)
  const firm = trusting ? full : full.filter((d) => !d.usual)
  if (usual.length && !firm.some((d) => (d.owned || d.kind === 'free') && !foreign(d)) && (usual.some((d) => d.kind === 'free') || !firm.some((d) => !foreign(d)))) {
    const home = usual.find((d) => d.owned) ?? usual[0]
    const service = home.shortName + tongue(home)
    return { ...access('pending', home, t('Usually on {service}', { service }), t('{service} (not confirmed)', { service })), usual: true }
  }

  const whereOf = (d: WatchDestination) => {
    const blanks = { channel: d.shortName, package: d.via?.shortName ?? '' }
    return (d.via ? (inOwnApp(d.id) ? t('{channel} (with {package})', blanks) : t('{channel} (on {package})', blanks)) : d.shortName) + tongue(d)
  }

  // The list is in order of what suits this fan best, so the first of each kind is the one to name.
  const mine = firm.find((d) => d.owned && !foreign(d)) ?? null
  if (mine) return access('owned', mine, mineLabel(mine.shortName + tongue(mine)), whereOf(mine))
  const free = firm.find((d) => d.kind === 'free' && !foreign(d))
  if (free) return access('free', free, freeLabel(free.shortName + tongue(free)), free.shortName + tongue(free))
  const mineOther = firm.find((d) => d.owned)
  if (mineOther) return access('owned', mineOther, mineLabel(mineOther.shortName + tongue(mineOther)), whereOf(mineOther))
  const freeOther = firm.find((d) => d.kind === 'free')
  if (freeOther) return access('free', freeOther, freeLabel(freeOther.shortName + tongue(freeOther)), whereOf(freeOther))

  // Nothing of theirs: name what they'd need. In their own language first, then a streaming app, then a channel.
  const need = firm.find((d) => inTheirs(d) && d.kind !== 'linear') ?? firm.find(inTheirs) ?? firm.find((d) => !foreign(d) && d.kind !== 'linear') ?? firm.find((d) => !foreign(d)) ?? firm[0]
  if (!need) {
    // Only "selected games" outlets are known and none is listed for this game.
    return access('unknown', UNKNOWN(fixture), said(book.noListing), t('not confirmed yet'))
  }
  if (need.id === 'other-tv') return access('missing', need, t('On {channel}', { channel: need.shortName }), whereOf(need))
  return access('missing', need, t('Needs {service}', { service: need.shortName + tongue(need) }), whereOf(need))
}

export function primaryDestination(fixture: Fixture, subscribed: DestinationId[]): WatchDestination {
  return accessFor(fixture, subscribed).destination
}

/** One line for the Watch tab: how sure the list is. */
export function listingNote(fixture: Fixture): string {
  const named = namesChannels(fixture.leagueId)
  if (named) {
    const read = fixture.broadcasts?.find((b) => b.by)
    if (read) {
      const who = read.by!
      return read.checked ? t('From the {who} schedule, read on {day}.', { who, day: monthAndDay(read.checked) }) : t('From the {who} schedule.', { who })
    }
    if (fixture.broadcasts?.length) return t('Listed for this game.')
  }
  const routes = usualRoutes(fixture)
  if (!routes.length) return ''
  const place = placeName()
  const usual = said(book.usual)
  if (!named) {
    if (routes.some((r) => r.split)) return t('These two share the competition in {place}, so check which one has this game.', { place })
    if (routes.every((r) => r.some)) return t('Only some games of this competition are shown in {place}. Check whether this is one of them.', { place })
    return `${usual} ${t('There is no list of channels game by game here yet, so check before kickoff.')}`
  }
  if (routes.some((r) => r.split) && fixture.status === 'scheduled') {
    const sure = routes.filter((r) => r.every).map((r) => said(providerOf(r.id)?.shortName ?? r.id))
    if (sure.length) return t('{app} has this game whatever happens. The TV channel usually comes about a week ahead.', { app: andList(sure) })
    return t('The broadcaster has not said which of these gets this game yet. That usually comes about a week ahead.')
  }
  if (routes.every((r) => r.some)) return t('Only some games of this competition are shown in {place}, and this one is not listed yet.', { place })
  const whole = routes.every((r) => r.every || r.some) ? routes.find((r) => r.every) : undefined
  if (whole) return t('{app} has every game of this competition.', { app: said(providerOf(whole.id)?.name ?? whole.id) })
  return `${usual} ${fixture.status === 'scheduled' ? t('The listing for this game is not out yet.') : t('No listing named a channel for this game.')}`
}

/** Where the Watch tab's button should go for one outlet: the package carrying a channel, else the outlet itself. */
export function openTarget(d: WatchDestination): { shortName: string; url: string; page?: string } {
  return doorOf(d, Boolean(d.owned) || (d.kind === 'free' && !d.some))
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
