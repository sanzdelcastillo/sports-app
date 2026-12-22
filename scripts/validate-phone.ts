/**
 * Checks what only happens inside the iPhone and Android apps, with a pretend phone: the fan's choices survive the
 * phone clearing the app's storage, "erase everything" erases both copies, kickoff alerts follow the schedule, and the
 * widget is left the right games.
 * Run: npm test
 */
import { readFileSync } from 'node:fs'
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

type Method = (options: never) => Promise<unknown>
const plugins: Record<string, Record<string, Method>> = {
  Preferences: {
    keys: async () => {
      if (!storeWorks) throw new Error('not available')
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
}

/** What Capacitor finds on a real iPhone: the bridge, the list of plug-ins, and one door to call them through. */
const phone = globalThis as unknown as Record<string, unknown>
phone.webkit = { messageHandlers: { bridge: {} } }
phone.Capacitor = {
  PluginHeaders: Object.entries(plugins).map(([name, methods]) => ({ name, methods: Object.keys(methods).map((m) => ({ name: m, rtype: 'promise' })) })),
  nativePromise: (plugin: string, method: string, options: never) => plugins[plugin][method](options),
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
await alerts.scheduleKickoffAlerts([game('1', 5), game('2', 30), game('3', -1, 'live')], ['youtube-tv'])
expect(notes.size === 2, 'one alert for each game still to come')
const alert = notes.get(alerts.notificationId('1'))
expect(alert?.schedule.at.getTime() === now + 5 * 3_600_000 - alerts.ALERT_LEAD_MINUTES * 60_000, 'fifteen minutes before kickoff')
expect(Boolean(alert?.body.includes('USA Network (on YouTube TV)')), 'and it names the channel and the app that has it')
await alerts.scheduleKickoffAlerts([game('1', 8), game('2', 30, 'postponed')], ['youtube-tv'])
expect(notes.size === 1 && notes.get(alerts.notificationId('1'))?.schedule.at.getTime() === now + 8 * 3_600_000 - alerts.ALERT_LEAD_MINUTES * 60_000, 'a moved game rings at its new time, a postponed one not at all')

const moved = notes.get(alerts.notificationId('1'))
expect(Boolean(moved?.sound), 'the alert makes a sound: without a name for one, an iPhone stays silent')
expect(moved?.extra?.at === moved?.schedule.at.toISOString() && moved?.extra?.matchup === 'Arsenal vs Chelsea', 'it carries its own time, so the iPhone can tell later that the game moved')

console.log('Alerts that follow moved games while the app is closed')
const feed = await import('../src/native/alertsFeed')
await feed.setAlertsFeed(true, ['liv', 'ars', 'league:ucl'], 'us')
const address = JSON.parse(store.get('sfp.alertsFeed.v1') ?? '{}') as { url?: string; whole?: boolean }
expect(/^https:\/\/[^/]+\/api\/kickoffs\?teams=40,42&leagues=2&country=us$/.test(address.url ?? '') && address.whole === true, 'the iPhone knows where to read the next two weeks')
store.set('sfp.alertsChecked.v1', '"2026-12-21T12:00:00.000Z"')
expect((await feed.lastChecked()) === '2026-12-21T12:00:00.000Z', 'and Settings can say when it last did')
await feed.setAlertsFeed(false, ['liv'], 'us')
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
  const names = (struct: string) => [...(new RegExp(`struct ${struct}: [^{]*\\{([\\s\\S]*?)\\n {4,8}\\}`).exec(swift)?.[1] ?? '').matchAll(/^\s*(?:let|var) (\w+): (?:String|Bool|\[String\])$/gm)].map((m) => m[1]).sort().join()
  await setWidget([game('2', 5)], [], ['ars'], 'us', null)
  const { words, games: [one] } = plan()
  expect(names('Game') === Object.keys(one).sort().join() && names('Words') === Object.keys(words).sort().join(), 'the app and the widget call everything by the same names')
}

console.log('Erase everything')
await feed.setAlertsFeed(true, ['liv'], 'us')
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

if (failures) {
  console.log(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nAll phone checks passed')
