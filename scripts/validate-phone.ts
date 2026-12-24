/**
 * Checks what only happens inside the iPhone and Android apps, with a pretend phone: the fan's choices survive the
 * phone clearing the app's storage, "erase everything" erases both copies, kickoff alerts follow the schedule, and the
 * widget is left the right games.
 * Run: npm test
 */
import { readdirSync, readFileSync } from 'node:fs'
import type { Fixture } from '../src/domain/types'

/** The phone's own settings store, which survives when an iPhone clears the app's web storage. */
const store = new Map<string, string>()
interface Note {
  id: number
  title: string
  body: string
  schedule: { at: Date }
  sound?: string
  extra?: { fixtureId?: string; at?: string; matchup?: string }
}
const notes = new Map<number, Note>()
let storeWorks = true
let storeTakes = 0

type Method = (options: never) => Promise<unknown>
const plugins: Record<string, Record<string, Method>> = {
  Preferences: {
    keys: async () => {
      if (!storeWorks) throw new Error('not available')
      if (storeTakes) await new Promise((done) => setTimeout(done, storeTakes))
      return { keys: [...store.keys()] }
    },
    get: async ({ key }: { key: string }) => ({ value: store.get(key) ?? null }),
    set: async ({ key, value }: { key: string; value: string }) => void store.set(key, value),
    remove: async ({ key }: { key: string }) => void store.delete(key),
  },
  LocalNotifications: {
    getPending: async () => ({ notifications: [...notes.values()] }),
    cancel: async ({ notifications }: { notifications: { id: number }[] }) => notifications.forEach((n) => notes.delete(n.id)),
    schedule: async ({ notifications }: { notifications: Note[] }) => notifications.forEach((n) => notes.set(n.id, n)),
  },
  PushNotifications: {
    register: async () => {
      asksApple += 1
      setTimeout(() => ears.get('registration')?.({ value: ADDRESS }), 10)
    },
    addListener: async () => undefined,
    removeListener: async () => undefined,
  },
  LiveScore: {
    about: async () => ({ test: false, lockScreen: true, showing: [] }),
    send: async (note: Sent) => {
      sent.push(note)
      await new Promise((done) => setTimeout(done, 5))
      return { ok: serverHears }
    },
    show: async (shown: Shown) => void onLock.push(shown),
  },
}
/** What Apple calls this phone, how often it was asked, and what the phone has told our server. */
const ADDRESS = 'ab'.repeat(32)
interface Sent {
  url: string
  body: { token?: string; clubs?: string[]; kinds?: string[]; forget?: boolean }
}
interface Shown {
  game: string
  tell: { url: string; lock: object }
}
let asksApple = 0
let serverHears = true
const sent: Sent[] = []
const onLock: Shown[] = []
const ears = new Map<string, (news: object) => void>()

/** What Capacitor finds on a real iPhone: the bridge, the list of plug-ins, and one door to call them through. */
const phone = globalThis as unknown as Record<string, unknown>
phone.webkit = { messageHandlers: { bridge: {} } }
phone.Capacitor = {
  PluginHeaders: Object.entries(plugins).map(([name, methods]) => ({ name, methods: Object.keys(methods).map((m) => ({ name: m, rtype: m === 'addListener' ? 'callback' : 'promise' })) })),
  nativePromise: (plugin: string, method: string, options: never) => plugins[plugin][method](options),
  nativeCallback: async (_plugin: string, _method: string, { eventName }: { eventName: string }, heard: (news: object) => void) => {
    ears.set(eventName, heard)
    return eventName
  },
}

class MemoryStorage {
  [key: string]: unknown
  getItem(key: string): string | null {
    return Object.prototype.hasOwnProperty.call(this, key) ? String(this[key]) : null
  }
  setItem(key: string, value: string): void {
    this[key] = value
  }
  removeItem(key: string): void {
    delete this[key]
  }
}
const cleared = () => {
  phone.localStorage = new MemoryStorage()
}
cleared()

let failures = 0
function expect(condition: boolean, message: string): void {
  if (!condition) failures += 1
  console.log(`  ${condition ? 'ok  ' : 'FAIL'} ${message}`)
}
const settle = () => new Promise((resolve) => setTimeout(resolve, 5))

const { isNative } = await import('../src/native/platform')
const storage = await import('../src/lib/storage')
const alerts = await import('../src/native/alerts')

console.log("A phone that clears the app's storage")
expect(isNative(), 'the pretend phone counts as a phone')
storage.migrateProvider()
storage.writeJson('sfp.follows.v1', ['ars', 'league:ucl'])
storage.writeJson('sfp.players.v1', [{ id: '154' }])
storage.writeJson('sfp.fixtures.cache', { big: true })
await settle()
expect(store.get('sfp.follows.v1') === '["ars","league:ucl"]' && store.has('sfp.players.v1'), "the fan's choices are kept in two places")
expect(!store.has('sfp.fixtures.cache'), 'things that can be fetched again are kept in one')

cleared()
await storage.hydrate()
storage.migrateProvider()
expect(storage.readJson<string[]>('sfp.follows.v1', []).join() === 'ars,league:ucl', 'after the phone clears the storage, the teams come back')
expect(store.get('sfp.follows.v1') === '["ars","league:ucl"]', 'and the good copy is not overwritten with an empty one')

storage.writeJson('sfp.follows.v1', ['liv'])
await settle()
await storage.hydrate()
expect(storage.readJson<string[]>('sfp.follows.v1', []).join() === 'liv', 'a newer choice on the screen is never replaced by an older copy')

console.log('Kickoff alerts')
const now = Date.now()
const game = (id: string, hours: number, status: Fixture['status'] = 'scheduled'): Fixture => ({
  id,
  leagueId: 'epl',
  leagueName: 'Premier League',
  kickoffUtc: new Date(now + hours * 3_600_000).toISOString(),
  venue: '',
  homeTeamId: 'ars',
  awayTeamId: 'che',
  homeScore: null,
  awayScore: null,
  status,
  broadcasts: [{ id: 'usa-network' }],
})
const kickoffs = { kickoffs: true, evenings: false }
await alerts.scheduleAlerts([game('1', 5), game('2', 30), game('3', -1, 'live')], ['youtube-tv'], kickoffs)
expect(notes.size === 2, 'one alert for each game still to come')
const alert = notes.get(alerts.notificationId('1'))
expect(alert?.schedule.at.getTime() === now + 5 * 3_600_000 - alerts.ALERT_LEAD_MINUTES * 60_000, 'fifteen minutes before kickoff')
expect(Boolean(alert?.body.includes('USA Network (on YouTube TV)')), 'and it names the channel and the app that has it')
await alerts.scheduleAlerts([game('1', 8), game('2', 30, 'postponed')], ['youtube-tv'], kickoffs)
expect(notes.size === 1 && notes.get(alerts.notificationId('1'))?.schedule.at.getTime() === now + 8 * 3_600_000 - alerts.ALERT_LEAD_MINUTES * 60_000, 'a moved game rings at its new time, a postponed one not at all')

const moved = notes.get(alerts.notificationId('1'))
expect(Boolean(moved?.sound), 'the alert makes a sound: without a name for one, an iPhone stays silent')
expect(moved?.extra?.at === moved?.schedule.at.toISOString() && moved?.extra?.matchup === 'Arsenal vs Chelsea', 'it carries its own time, so the iPhone can tell later that the game moved')

console.log('The evening before an early game')
{
  const { eveningNotes } = await import('../src/lib/alertText')
  const { setZone } = await import('../src/lib/time')
  setZone('America/New_York')
  const noon = Date.parse('2026-12-24T17:00:00Z')
  const on = (id: string, kickoffUtc: string, more: Partial<Fixture> = {}): Fixture => ({ ...game(id, 1), kickoffUtc, ...more })
  const early = [on('21', '2026-12-26T15:00:00.000Z', { homeTeamId: 'liv', awayTeamId: 'mci' }), on('20', '2026-12-26T12:30:00.000Z'), on('22', '2026-12-26T17:30:00.000Z'), on('23', '2026-12-28T16:00:00.000Z')]
  const [note, ...rest] = eveningNotes(early, ['youtube-tv'], noon)
  expect(rest.length === 0 && note.at.toISOString() === '2026-12-26T01:00:00.000Z' && note.fixtureId === '20', 'at eight the evening before, for games that start before eleven')
  expect(note.title === 'Early games tomorrow' && note.body === '7:30 AM: Arsenal vs Chelsea. On USA Network (on YouTube TV). Plus 1 more that morning.', 'the first game, where it is, and how many more')
  expect(eveningNotes([on('20', '2026-12-26T12:30:00.000Z')], [], noon)[0].title === 'Early game tomorrow' && eveningNotes(early, [], Date.parse('2026-12-26T02:00:00Z')).length === 0, 'one game, one word; nothing once the evening has passed')
  setZone('America/Los_Angeles')
  expect(eveningNotes([on('24', '2026-12-26T17:30:00.000Z')], [], noon)[0].at.toISOString() === '2026-12-26T04:00:00.000Z', "on the fan's own clock")
  const ids = new Set(Array.from({ length: 400 }, (_, i) => eveningNotes([on('20', new Date(Date.parse('2027-01-02T17:00:00Z') + i * 86_400_000).toISOString())], [], noon)[0].id))
  expect(ids.size === 400 && Math.min(...ids) > 2_000_000_000 && Math.max(...ids) < 2_147_483_647, "one number a day, apart from every game's own")
  setZone(null)

  notes.clear()
  const tomorrow = new Date(now + 3 * 86_400_000).toISOString().slice(0, 10)
  setZone('UTC')
  const soon = on('30', `${tomorrow}T08:00:00.000Z`)
  await alerts.scheduleAlerts([soon], [], { kickoffs: true, evenings: true })
  const both = [...notes.keys()]
  await alerts.scheduleAlerts([soon], [], { kickoffs: false, evenings: true })
  expect(both.length === 2 && notes.size === 1 && [...notes.keys()][0] > 2_000_000_000, 'either kind of alert by itself, or both')
  await alerts.scheduleAlerts([{ ...soon, kickoffUtc: `${tomorrow}T15:00:00.000Z` }], [], { kickoffs: false, evenings: true })
  expect(notes.size === 0, 'a game that moves to the afternoon takes its note with it')
  setZone(null)

  // The iPhone writes the note by itself when a game moves, so both halves must keep the same hours and numbers.
  const swift = readFileSync(new URL('../ios/App/App/KickoffRefresh.swift', import.meta.url), 'utf8')
  const { EARLY_BEFORE, EVENING, eveningWords } = await import('../src/lib/alertText')
  expect(swift.includes(`earlyBefore = ${EARLY_BEFORE}`) && swift.includes(`eveningHour = ${EVENING}`) && swift.includes('firstEveningNote = 2_000_000_100'), 'the app and the iPhone keep the same hours and numbers')
  expect(Object.keys(eveningWords()).every((word) => new RegExp(`let ${word}: String`).test(swift)) && ['{time}', '{matchup}', '{where}'].every((blank) => eveningWords().one.includes(blank) && swift.includes(blank)), 'and call the words by the same names')
}

console.log('Alerts that follow moved games while the app is closed')
const feed = await import('../src/native/alertsFeed')
await feed.setAlertsFeed(kickoffs, ['liv', 'ars', 'league:ucl'], 'us')
const address = JSON.parse(store.get('sfp.alertsFeed.v1') ?? '{}') as { url?: string; whole?: boolean; kickoffs?: boolean; evenings?: boolean }
expect(/^https:\/\/[^/]+\/api\/kickoffs\?teams=40,42&leagues=2&country=us$/.test(address.url ?? '') && address.whole === true && address.kickoffs === true && address.evenings === false, 'the iPhone knows where to read the next two weeks, and which alerts the fan wants')
store.set('sfp.alertsChecked.v1', '"2026-12-21T12:00:00.000Z"')
expect((await feed.lastChecked()) === '2026-12-21T12:00:00.000Z', 'and Settings can say when it last did')
await feed.setAlertsFeed({ kickoffs: false, evenings: false }, ['liv'], 'us')
expect(!store.has('sfp.alertsFeed.v1'), 'alerts off: nothing left to read')

console.log('The widget on the Home Screen')
{
  const { gameInLink, setWidget } = await import('../src/native/widget')
  type Plan = import('../src/lib/widgetPlan').WidgetPlan
  const plan = () => JSON.parse(store.get('sfp.widget.v1') ?? '{}') as Plan
  const listed = (f: Fixture, id: 'peacock' | 'usa-network'): Fixture => ({ ...f, broadcasts: [{ id }] })
  await setWidget([game('1', -1, 'live'), listed(game('2', 5), 'peacock'), game('3', 30), game('4', -9, 'final'), game('5', 40, 'postponed')], ['peacock'], ['ars'], 'us', 'Europe/Madrid')
  const { games, feed: look, zone, locale } = plan()
  expect(games.map((g) => g.id).join() === '1,2,3', 'the game under way and the ones to come, not the finished or postponed ones')
  expect(games[1].home === 'Arsenal' && games[1].channel === 'Peacock' && games[1].mine && !games[2].mine && games[2].channel === 'USA Network', 'each with its channel, and whether the fan has it')
  expect(zone === 'Europe/Madrid' && locale === 'en-US' && /\/api\/kickoffs\?teams=42&country=us$/.test(look?.url ?? '') && look?.whole === true, "on the fan's clock, with the address to ask for moved kickoffs")
  expect(!/score/i.test(store.get('sfp.widget.v1') ?? ''), 'and never a score')
  await setWidget([game('2', 5)], [], [], 'us', null)
  expect(plan().games.length === 0 && plan().feed === undefined && plan().words.pick.includes('Pitchside'), 'a fan with no teams is asked to pick some')
  expect(gameInLink('pitchside://game/f1557517') === 'f1557517' && gameInLink('https://example.com/game/f1') === null, 'a tap on the widget opens that game')

  // The widget is written in another language, so the two halves can only agree by name.
  const swift = readFileSync(new URL('../ios/App/Widget/WidgetPlan.swift', import.meta.url), 'utf8')
  const names = (struct: string) => [...(new RegExp(`struct ${struct}: [^{]*\\{([\\s\\S]*?)\\n {4,8}\\}`).exec(swift)?.[1] ?? '').matchAll(/^\s*(?:let|var) (\w+): (?:String\??|Bool|\[String\])$/gm)].map((m) => m[1]).sort().join()
  await setWidget([game('2', 5)], [], ['ars'], 'us', null)
  const { words, games: [one] } = plan()
  expect(names('Game') === Object.keys(one).sort().join() && names('Words') === Object.keys(words).sort().join(), 'the app and the widget call everything by the same names')
}

console.log('Goal alerts and the lock screen: what the phone tells our server')
{
  const { myAddress, tellGoals } = await import('../src/native/goals')
  const { showOnLock } = await import('../src/native/lockScreen')
  const { lockOf, wishOf } = (await import('../api/_phones.js')) as { lockOf: (body: object) => object | null; wishOf: (body: object) => { clubs: string[]; kinds: string[]; quiet: string[] } | null }
  const want = { kinds: ['goals'] as ('goals' | 'cards' | 'ends')[], follows: ['liv', 'ars'], quiet: ['77'], hideScores: false, country: 'us' as const, voice: null, language: 'en' as const }
  await Promise.all([myAddress(), myAddress()])
  await tellGoals(want)
  expect(sent.length === 1 && sent[0].url.endsWith('/api/goals') && sent[0].body.token === ADDRESS, 'it says who it is and what the fan wants, once', JSON.stringify(sent))
  const wish = wishOf(sent[0].body)
  expect(wish?.clubs.join() === '40,42' && wish.kinds.join() === 'goals' && wish.quiet.join() === '77', 'in words that our server understands', JSON.stringify(wish))
  await tellGoals(want)
  expect(sent.length === 1, 'and not again while nothing changes')
  // The fan leaves the app a moment after the last tap: the change is told on the way out and once more by the clock.
  const more = { ...want, kinds: ['goals' as const, 'cards' as const] }
  await Promise.all([tellGoals(more), tellGoals(more)])
  expect(sent.length === 2 && asksApple === 1, 'a change goes out once, also when two moments want to tell it, and Apple is asked for the address once')
  serverHears = false
  await tellGoals(want)
  serverHears = true
  await tellGoals(want)
  expect(sent.length === 4, 'what did not arrive is told again')
  await tellGoals({ ...want, kinds: [] })
  await tellGoals({ ...want, kinds: [] })
  expect(sent.length === 5 && sent[4].body.forget === true && sent[4].body.token === ADDRESS, 'with every switch off it asks to be forgotten')

  await showOnLock(game('9001', 0.1), ['usa-network'], true, 'ca')
  const [{ tell }] = onLock
  expect(tell.url.endsWith('/api/goals') && lockOf(tell.lock) === null, 'a score on the lock screen waits for the address that Apple makes for it')
  expect(JSON.stringify(lockOf({ ...tell.lock, token: ADDRESS })) === JSON.stringify({ token: ADDRESS, game: '9001', test: false, hide: true, language: 'en', country: 'ca', voice: null }), 'and then our server knows all it needs', JSON.stringify(tell.lock))
}

console.log('What Siri says')
{
  const read = (name: string) => readFileSync(new URL(`../ios/App/App/${name}`, import.meta.url), 'utf8')
  const swift = read('SiriAnswers.swift')
  const pairs = (name: string) => new Map([...read(name).matchAll(/^"((?:[^"\\]|\\.)*)" = "((?:[^"\\]|\\.)*)";$/gm)].map((m) => [m[1], m[2]]))
  // The way Apple turns a Swift sentence into the name of its translation: numbers are %lld, everything else %@.
  const blanks = (text: string) => text.replace(/\\\(((?:[^()]|\([^()]*\))*)\)/g, (_, inside: string) => (/count/.test(inside) ? '%lld' : '%@'))
  const said = [...swift.matchAll(/String\(localized: "((?:[^"\\]|\\\((?:[^()]|\([^()]*\))*\))*)"/g)].map((m) => blanks(m[1]))
  const shown = [...swift.matchAll(/(?:LocalizedStringResource = |IntentDescription\(|shortTitle: )"([^"]+)"/g)].map((m) => m[1])
  const asked = [...swift.matchAll(/^ +"(.*\\\(\.applicationName\).*)",$/gm)].map((m) => m[1].replace('\\(.applicationName)', '${applicationName}'))
  const tongues = ['en', 'es', 'fr'].map((language) => ({ words: pairs(`${language}.lproj/Localizable.strings`), questions: pairs(`${language}.lproj/AppShortcuts.strings`), widget: pairs(`../Widget/${language}.lproj/Localizable.strings`) }))
  const [english, spanish, french] = tongues
  const keys = [...said, ...shown].sort().join('|')
  expect(said.length === 9 && tongues.every(({ words }) => [...words.keys()].sort().join('|') === keys), 'every sentence of the answer is there in each language, and no other')
  expect(tongues.every(({ widget }) => widget.size === 10 && [...widget.keys()].join('|') === [...english.widget.keys()].join('|')), 'and every word of the widget')
  expect(asked.length === 5 && tongues.every(({ questions }) => [...questions.keys()].sort().join('|') === [...asked].sort().join('|') && [...questions.values()].every((q) => q.includes('${applicationName}'))), "so is every question, each with the app's name, as Apple wants")
  const holes = (text: string) => (text.match(/%(?:\d\$)?(?:@|lld)/g) ?? []).length
  expect([spanish, french].every(({ words }) => [...words].every(([key, own]) => holes(key) === holes(own))), 'and no sentence loses a team or an hour on the way')
  // Settings tells a fan what to say, so it has to be one of the questions Siri knows.
  const { SPANISH } = await import('../src/words/es')
  const { FRENCH } = await import('../src/words/fr')
  const tip = 'Say “What soccer is on tonight with Pitchside?” and Siri reads out your games, their time and the app.'
  const knows = (questions: Map<string, string>, sentence: string) => [...questions.values()].some((q) => sentence.includes(q.replace('${applicationName}', 'Pitchside')))
  expect(knows(english.questions, tip) && knows(spanish.questions, SPANISH.phrases[tip]) && knows(french.questions, FRENCH.phrases[tip]), 'the question Settings suggests is one Siri knows, in each language')
}

console.log('The version for the stores')
{
  const { EDITIONS } = await import('../src/lib/edition')
  expect(!EDITIONS.store.news && !EDITIONS.store.photos && EDITIONS.store.crests, 'the store version leaves out News and player photos, and keeps the crests')
  expect(Object.values(EDITIONS.full).every(Boolean) && !Object.values(EDITIONS.plain).some(Boolean), 'the full app has everything, the plain one nothing that belongs to somebody else')
  const files = (folder: string): string[] => readdirSync(new URL(`../src/${folder}/`, import.meta.url)).filter((f) => f.endsWith('.tsx')).map((f) => `${folder}/${f}`)
  const all = [...files('components'), ...files('screens')].map((name) => ({ name, code: readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8') }))
  const loose = (uses: RegExp, asks: string, itself: string[] = []) => all.filter(({ name, code }) => uses.test(code) && !code.includes(asks) && !itself.includes(name)).map(({ name }) => name)
  expect(loose(/src=\{player\.(photo|cutoutUrl)\}/, 'shows.photos').length === 0, 'every place that draws a player photo asks first', loose(/src=\{player\.(photo|cutoutUrl)\}/, 'shows.photos').join(', '))
  expect(loose(/<HeadlineRow|fetchHeadlines\(/, 'shows.news', ['screens/News.tsx']).length === 0, 'so does every place with headlines; the News page itself is closed by its address', loose(/<HeadlineRow|fetchHeadlines\(/, 'shows.news', ['screens/News.tsx']).join(', '))
  expect(/path="\/news" element=\{shows\.news \?/.test(readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')), 'and it is closed')
}

console.log('Erase everything')
await feed.setAlertsFeed(kickoffs, ['liv'], 'us')
await storage.forgetEverything()
expect(store.size === 0 && storage.readJson('sfp.follows.v1', null) === null, 'both copies are gone')
storage.writeJson('sfp.follows.v1', [])
await settle()
expect(store.size === 0, 'and nothing writes itself back while the app restarts')

console.log('A settings store that cannot be read')
store.set('sfp.follows.v1', '["rma"]')
storeWorks = false
cleared()
await storage.hydrate()
storage.writeJson('sfp.follows.v1', [])
await settle()
expect(store.get('sfp.follows.v1') === '["rma"]', 'the good copy is left alone')

console.log('A settings store that does not answer in time')
storeWorks = true
storeTakes = 120
cleared()
const asked = Date.now()
await storage.hydrate(30)
expect(Date.now() - asked < 100, 'the first screen does not wait for it')
await new Promise((done) => setTimeout(done, 150))
expect(storage.readJson('sfp.follows.v1', null) === null, 'and an answer that comes too late changes nothing on the screen')
storeTakes = 0

console.log('A connection that hangs or breaks')
{
  const { askServer, NoAnswer } = await import('../src/lib/ask')
  const { loadFollowedWeek } = await import('../src/services/fixtures')
  const realFetch = globalThis.fetch
  let questions: string[] = []
  /** What the pretend connection does with the first question, the second, and all after. */
  const connection = (...does: ('hangs' | 'breaks' | 'nonsense' | number)[]) => {
    questions = []
    globalThis.fetch = (async (url: string, { signal }: RequestInit) => {
      const now = does[Math.min(questions.length, does.length - 1)]
      questions.push(String(url))
      if (now === 'hangs') return new Promise((_, stop) => signal!.addEventListener('abort', () => stop(new DOMException('Aborted', 'AbortError'))))
      if (now === 'breaks') throw new TypeError('Load failed')
      return new Response(now === 'nonsense' ? '<html>' : '{"response":[]}', { status: typeof now === 'number' ? now : 200 })
    }) as typeof fetch
  }
  const outcome = async () => {
    try {
      return (await askServer('/x', [0.03, 0.03])).status
    } catch (error) {
      return error instanceof NoAnswer ? 'no answer' : 'other'
    }
  }
  connection('hangs', 200)
  expect((await outcome()) === 200 && questions.length === 2, 'a question that hangs is asked again, and that answer counts')
  connection('hangs')
  expect((await outcome()) === 'no answer' && questions.length === 2, 'two silences are no connection, and nobody waits any longer')
  connection('breaks', 200)
  expect((await outcome()) === 200, 'a connection that breaks gets a second try too')
  connection(500)
  expect((await outcome()) === 500 && questions.length === 1, 'an answer that says no is an answer')
  connection('nonsense')
  expect((await outcome()) === 'other' && questions.length === 1, 'and so is one that makes no sense')

  cleared()
  connection('breaks')
  const dead = await loadFollowedWeek(['ars', 'liv', 'mci'], ['ars', 'liv', 'mci'])
  expect(Boolean(dead.error) && questions.every((u) => u.includes('/api/week')), 'without a connection the week is not asked for club by club as well')
  connection(500)
  await loadFollowedWeek(['ars', 'liv', 'mci'], ['ars', 'liv', 'mci'])
  expect(questions.some((u) => u.includes('/fixtures?team=')), 'but it is when our server says no')
  globalThis.fetch = realFetch
}

if (failures) {
  console.log(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nAll phone checks passed')
