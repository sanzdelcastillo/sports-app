/**
 * Checks what only happens inside the iPhone and Android apps, with a pretend phone: the fan's choices survive the
 * phone clearing the app's storage, "erase everything" erases both copies, and kickoff alerts follow the schedule.
 * Run: npm test
 */
import type { Fixture } from '../src/domain/types'

/** The phone's own settings store, which survives when an iPhone clears the app's web storage. */
const store = new Map<string, string>()
interface Note {
  id: number
  title: string
  body: string
  schedule: { at: Date }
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

console.log('Erase everything')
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
