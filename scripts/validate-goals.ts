/**
 * Checks goal alerts without Apple, without a database and without a game: whole matches are played through the lookout,
 * and what each pretend phone would hear is compared with what its owner asked for.
 * Run: npm test
 */
import { createPublicKey, generateKeyPairSync, verify } from 'node:crypto'
import { createServer } from 'node:http2'
import type { AddressInfo } from 'node:net'
import { goalNote, gone, lineupsNote, liveState, look, type News, type PlayedEvent, type PlayedRow, type Seen } from '../src/server'
import { mapFixture } from '../src/services/apiFootball'
// @ts-expect-error plain JS module
import { followersOf, forget, remember, showOnLock, wishOf } from '../api/_phones.js'
// @ts-expect-error plain JS module
import { alertPush, applePass, isDead, livePush, push } from '../api/_push.js'
// @ts-expect-error plain JS module
import { watch } from '../api/_watch.js'

let failures = 0
function expect(condition: boolean, label: string) {
  if (condition) console.log(`  ok   ${label}`)
  else {
    failures += 1
    console.log(`  FAIL ${label}`)
  }
}

const KICKOFF = Date.parse('2026-12-26T17:30:00Z')
const HULL = 64
const LIVERPOOL = 40
const ARSENAL = 42

interface Moment {
  status: string
  elapsed?: number | null
  score?: [number, number]
  events?: PlayedEvent[]
  penalties?: [number, number]
}
const event = (type: string, detail: string, team: number, player: string | null, elapsed: number, extra: number | null = null, comments: string | null = null): PlayedEvent => ({ type, detail, team: { id: team }, player: { name: player }, time: { elapsed, extra }, comments })
const goal = (team: number, player: string | null, elapsed: number, detail = 'Normal Goal', extra: number | null = null) => event('Goal', detail, team, player, elapsed, extra)

function row({ status, elapsed = null, score = [0, 0], events = [], penalties }: Moment, id = 1001, home = HULL, away = LIVERPOOL, kickoff = KICKOFF): PlayedRow {
  const name = (n: number) => ({ [HULL]: 'Hull City', [LIVERPOOL]: 'Liverpool', [ARSENAL]: 'Arsenal' })[n] ?? `Club ${n}`
  return {
    fixture: { id, date: new Date(kickoff).toISOString(), periods: { first: kickoff / 1000, second: status === '2H' ? kickoff / 1000 + 62 * 60 : null }, status: { long: '', short: status, elapsed, extra: null } },
    league: { id: 39, name: 'Premier League', country: 'England', season: 2026, round: 'Regular Season - 18' },
    teams: { home: { id: home, name: name(home) }, away: { id: away, name: name(away) } },
    goals: { home: score[0], away: score[1] },
    score: { penalty: penalties ? { home: penalties[0], away: penalties[1] } : { home: null, away: null } },
    events,
  }
}
const FAN = { country: 'us' as const, language: 'en' as const, voice: null }
const LISTED = { 'eng.1|20261226': [{ id: '', date: new Date(KICKOFF).toISOString(), home: 'Hull City', homeShort: '', away: 'Liverpool', awayShort: '', names: ['NBC', 'Peacock'] }] }

console.log('The lookout')
{
  /** Plays moments a quarter of a minute apart, and returns the news of each look. */
  const play = (moments: (Moment | null)[], { from = KICKOFF, first = from - 15_000 as number | null, every = 15_000 } = {}) => {
    let seen: Record<string, Seen> = {}
    let last = first
    let now = from
    return moments.map((m) => {
      const { seen: next, news } = look(seen, m ? [row(m)] : [], now, last)
      seen = next
      last = now
      now += every
      return news.map((n) => [n.kind, n.side, n.player, n.minute, n.how].filter(Boolean).join(' '))
    })
  }
  const flat = (...args: Parameters<typeof play>) => play(...args).map((n) => n.join(' + '))

  expect(flat([{ status: '1H', elapsed: 1 }, { status: '1H', elapsed: 12, score: [1, 0], events: [goal(HULL, 'McBurnie', 12)] }, { status: '1H', elapsed: 13, score: [1, 0], events: [goal(HULL, 'McBurnie', 12)] }]).join('|') === '|goal home McBurnie 12|', 'a goal is told once, with its scorer')
  expect(flat([{ status: '1H', elapsed: 12 }, { status: '1H', elapsed: 12, score: [1, 0] }, { status: '1H', elapsed: 13, score: [1, 0], events: [goal(HULL, 'McBurnie', 12)] }]).join('|') === '||goal home McBurnie 12', 'when the score comes before the name, the alert waits a quarter of a minute for it')
  expect(flat([{ status: '1H', elapsed: 12 }, { status: '1H', elapsed: 12, score: [1, 0] }, { status: '1H', elapsed: 12, score: [1, 0] }, { status: '1H', elapsed: 13, score: [1, 0] }]).join('|') === '|||goal home 13', 'but not for ever')
  expect(flat([{ status: '1H', elapsed: 30, score: [1, 0], events: [goal(HULL, 'A', 12)] }], { first: null }).join('|') === '' && flat([{ status: '1H', elapsed: 30, score: [1, 0], events: [goal(HULL, 'A', 12)] }]).join('|') === '', 'a game that was already going when the lookout woke up, or that turns up late, brings no old goals')
  expect(flat([{ status: '1H', elapsed: 2, score: [0, 1], events: [goal(LIVERPOOL, 'Salah', 1)] }]).join('|') === 'goal away Salah 1', 'a goal in the first minute counts, although nobody had seen the game before')
  expect(flat([{ status: '1H', elapsed: 20 }, { status: '1H', elapsed: 21, score: [1, 0], events: [goal(HULL, 'A', 21)] }, { status: '1H', elapsed: 23 }, { status: '1H', elapsed: 40, score: [1, 0], events: [goal(HULL, 'B', 40)] }]).join('|') === '|goal home A 21|undone home 23|goal home B 40', 'a goal that is taken back is told, and the next one again')
  expect(flat([{ status: '1H', elapsed: 20 }, { status: '1H', elapsed: 44, events: [event('Card', 'Red Card', LIVERPOOL, 'Van Dijk', 44)] }, { status: 'HT', elapsed: 45, events: [event('Card', 'Red Card', LIVERPOOL, 'Van Dijk', 44)] }, { status: 'HT', elapsed: 45 }, { status: '2H', elapsed: 46, events: [event('Card', 'Red Card', LIVERPOOL, 'Van Dijk', 44)] }]).join('|') === '|red away Van Dijk 44|break||', 'a red card and half-time are told once, even when the source wavers')
  expect(flat([{ status: '1H', elapsed: 20 }, { status: '1H', elapsed: 23, score: [1, 0], events: [goal(HULL, 'Konaté', 23, 'Own Goal')] }, { status: '1H', elapsed: 30, score: [1, 1], events: [goal(HULL, 'Konaté', 23, 'Own Goal'), goal(LIVERPOOL, 'Salah', 30, 'Penalty')] }]).join('|') === '|goal home Konaté 23 own|goal away Salah 30 penalty', 'an own goal goes to the side that gets it, and a penalty is called one')
  expect(flat([{ status: '1H', elapsed: 20 }, { status: '1H', elapsed: 21, events: [event('Goal', 'Missed Penalty', HULL, 'A', 21)] }]).join('|') === '|', 'a missed penalty is no goal')
  expect(flat([{ status: 'ET', elapsed: 119, score: [1, 1] }, { status: 'P', elapsed: 120, score: [1, 1], events: [event('Goal', 'Penalty', HULL, 'A', 120, 1, 'Penalty Shootout')] }, { status: 'PEN', elapsed: 120, score: [1, 1], penalties: [3, 4] }, { status: 'PEN', elapsed: 120, score: [1, 1], penalties: [3, 4] }], { from: KICKOFF + 9e6 }).join('|') === '||over|', 'the kicks of a shoot-out are no goals, and the end is told once')
  expect(flat([{ status: '2H', elapsed: 8 }, null, null, { status: '2H', elapsed: 9 }]).join('|') === '|||', 'a game that is missing from the list for a moment is not over')
  expect(play([{ status: '1H', elapsed: 5 }, { status: 'SUSP', elapsed: 6 }, { status: 'ABD', elapsed: 6 }, { status: '1H', elapsed: 7 }]).flat().length === 0, 'nor is one that is stopped')
  expect(flat([{ status: '1H', elapsed: 5 }, { status: '1H', elapsed: 25, score: [2, 0], events: [goal(HULL, 'A', 12), goal(HULL, 'B', 24)] }], { every: 10 * 60_000 }).join('|') === '|', 'after ten minutes of sleep nothing old is told')
  const before = { 1: { s: '2H', g: [0, 0], r: [0, 0], on: KICKOFF }, 2: { s: 'FT', g: [0, 0], r: [0, 0], on: KICKOFF } } as unknown as Record<string, Seen>
  expect(gone(before, [row({ status: '1H' }, 3)]).join() === '1', 'only games that were in play are asked after when they leave the list')
}

console.log('What the alert says')
{
  const say = (news: Partial<News> & { kind: News['kind']; row: PlayedRow }, fan: object = {}) => goalNote(news as News, mapFixture(news.row)!, { ...FAN, ...fan }, LISTED)
  const one = row({ status: '1H', elapsed: 23, score: [1, 0] })
  const words = (n: { title: string; body: string }) => `${n.title} / ${n.body}`
  expect(words(say({ kind: 'goal', row: one, side: 'home', player: 'O. McBurnie', minute: '23' })) === "Goal for Hull City / Hull City 1–0 Liverpool. O. McBurnie, 23'. On Peacock.", 'who scored, the score and where it is on')
  expect(/^Goal for Hull City \/ Hull City 1–0 Liverpool\. 23'\. On /.test(words(say({ kind: 'goal', row: one, side: 'home', minute: '23' }))), 'without a name it says the minute')
  expect(/Own goal by Konaté, 23'\./.test(say({ kind: 'goal', row: one, side: 'home', player: 'Konaté', minute: '23', how: 'own' }).body) && /Salah, 30', from the penalty spot\./.test(say({ kind: 'goal', row: one, side: 'away', player: 'Salah', minute: '30', how: 'penalty' }).body), 'own goals and penalties are named')
  const back = say({ kind: 'undone', row: row({ status: '1H', elapsed: 25 }), side: 'home', minute: '25' })
  expect(words(back) === 'No goal / The goal for Hull City does not count. Hull City 0–0 Liverpool.' && back.name === say({ kind: 'goal', row: one, side: 'home' }).name, 'a goal that is taken back takes the place of its alert')
  expect(words(say({ kind: 'red', row: one, side: 'away', player: 'Van Dijk', minute: '44' })) === "Red card for Liverpool / Van Dijk, 44'. Hull City 1–0 Liverpool.", 'a red card')
  expect(words(say({ kind: 'over', row: row({ status: 'PEN', score: [1, 1], penalties: [3, 4] }) })) === 'Full time / Hull City 1–1 Liverpool. Penalties: 4–3 to Liverpool.' && words(say({ kind: 'over', row: row({ status: 'AET', score: [2, 1] }) })) === 'Full time / Hull City 2–1 Liverpool. After extra time.', 'the end, with extra time or penalties')
  const spanish = say({ kind: 'goal', row: one, side: 'home', player: 'O. McBurnie', minute: '23' }, { language: 'es' })
  expect(spanish.title === '¡Gol de Hull City!' && /^Hull City 1–0 Liverpool\. O\. McBurnie, 23'\. En /.test(spanish.body), `the same in Spanish: ${words(spanish)}`)
  const ahead = row({ status: 'NS' })
  expect(/^Lineups are out \/ Hull City vs Liverpool\. Kickoff in 58 minutes\. On /.test(words(lineupsNote(mapFixture(ahead)!, FAN, LISTED, KICKOFF - 58 * 60_000))), 'the lineups')
  const live = (m: Moment, hide = false, now = KICKOFF + 23 * 60_000) => liveState(row(m), FAN, hide, now)
  expect(JSON.stringify(live({ status: '1H', elapsed: 23, score: [1, 0], events: [goal(HULL, 'McBurnie', 12)] })) === JSON.stringify({ over: false, h: 1, a: 0, last: "McBurnie 12'", from: KICKOFF / 1000 }), 'the lock screen gets the score, the last goal and when the clock started')
  expect(live({ status: '2H', elapsed: 50 }, false, KICKOFF + 67 * 60_000).from === KICKOFF / 1000 + 17 * 60, 'in the second half the clock goes on from 45')
  expect(live({ status: '1H', elapsed: 20 }, false, KICKOFF + 40 * 60_000).from === KICKOFF / 1000 + 20 * 60, 'when the source is wrong about the start, its minute counts')
  const secret = live({ status: 'HT', elapsed: 45, score: [1, 0], events: [goal(HULL, 'McBurnie', 12)] }, true)
  expect(secret.h === undefined && secret.last === undefined && secret.label === 'Half-time' && secret.from === undefined, 'with scores hidden it shows neither score nor scorer')
}

/* ---------- a whole evening, from the source to the phones ---------- */

/** Just enough of a Redis database. */
function pretendRedis() {
  const values = new Map<string, unknown>()
  const set = (k: string) => (values.get(k) as Set<string> | undefined) ?? new Set<string>()
  const hash = (k: string) => (values.get(k) as Map<string, string> | undefined) ?? new Map<string, string>()
  let trips = 0
  const run = async (commands: (string | number)[][]) => {
    trips += 1
    return commands.map(([name, key, ...rest]) => {
      const k = String(key)
      const args = rest.map(String)
      switch (name) {
        case 'GET':
          return values.get(k) ?? null
        case 'SET':
          if (args.includes('NX') && values.has(k)) return null
          values.set(k, args[0])
          return 'OK'
        case 'DEL':
          return Number(values.delete(k))
        case 'MGET':
          return [k, ...args].map((one) => values.get(one) ?? null)
        case 'SADD':
          values.set(k, new Set([...set(k), ...args]))
          return 1
        case 'SREM': {
          const left = new Set([...set(k)].filter((one) => !args.includes(one)))
          if (left.size) values.set(k, left)
          else values.delete(k)
          return 1
        }
        case 'SMEMBERS':
          return [...set(k)]
        case 'HSET':
          values.set(k, new Map([...hash(k), [args[0], args[1]]]))
          return 1
        case 'HDEL':
          hash(k).delete(args[0])
          return 1
        case 'HVALS':
          return [...hash(k).values()]
        case 'EXPIRE':
          return 1
        default:
          throw new Error(`the pretend database does not know ${name}`)
      }
    })
  }
  return { run, values, trips: () => trips }
}

const phone = (n: number, wish: object) => wishOf({ token: String(n).padStart(64, 'a'), kinds: ['goals', 'cards', 'ends', 'lineups'], ...wish })

console.log('Who hears what')
{
  const { run: redis, values } = pretendRedis()
  await remember(redis, phone(1, { clubs: [HULL, 7777] }))
  await remember(redis, phone(2, { clubs: [LIVERPOOL], kinds: ['ends'], language: 'es', country: 'mx' }))
  await remember(redis, phone(3, { clubs: [LIVERPOOL], quiet: [1001] }))
  await remember(redis, phone(4, { clubs: [LIVERPOOL], hide: true }))
  await remember(redis, phone(5, { games: [1001], test: true }))
  await remember(redis, phone(6, { clubs: [ARSENAL] }))
  const lock = { token: 'c'.repeat(80), game: '1001', test: false, hide: false, language: 'en', country: 'us', voice: null }
  await showOnLock(redis, lock)

  let now = KICKOFF - 58 * 60_000
  let live: PlayedRow[] = []
  let ended: PlayedRow[] = []
  let named = false
  let asked: string[] = []
  const source = async (path: string, query: Record<string, string>) => {
    asked.push(`${path} ${Object.entries(query).map((e) => e.join('=')).join('&')}`)
    if (path === 'fixtures/lineups') return named ? [{ startXI: Array(11).fill({}) }, { startXI: Array(11).fill({}) }] : []
    if (query.live) return [...live]
    if (query.ids) return ended
    return [row({ status: 'NS' }), row({ status: 'NS' }, 1002, 9001, 9002)]
  }
  interface Message {
    token: string
    headers: Record<string, string>
    body: { aps: { alert?: { title: string; body: string }; event?: string; 'content-state'?: { h?: number; label?: string } }; fixtureId?: string }
  }
  let sent: { to: string; test: boolean; text: string }[] = []
  let dead = ''
  const send = async (messages: Message[], { test }: { test: boolean }) =>
    messages.map((m) => {
      sent.push({ to: m.token === lock.token ? 'lock' : m.token.slice(-1), test, text: m.body.aps.alert ? m.body.aps.alert.title : `${m.body.aps.event} ${JSON.stringify(m.body.aps['content-state'])}` })
      return m.token.endsWith(dead || '-') ? { token: m.token, status: 410, reason: 'Unregistered' } : { token: m.token, status: 200, reason: '' }
    })
  const listings = async () => LISTED['eng.1|20261226']
  const minute = async (looks = 1) => {
    sent = []
    asked = []
    values.delete('watch:busy')
    const tally = await watch({ redis, source, listings, send, now: () => now, pause: async (ms: number) => void (now += ms), looks })
    now += 60_000 - (looks - 1) * 15_000
    return tally
  }
  const heard = () => sent.filter((s) => s.to !== 'lock').map((s) => `${s.to}: ${s.text}`).sort().join(' | ')

  await minute()
  expect(heard() === '' && asked.includes('fixtures/lineups fixture=1001') && !asked.includes('fixtures/lineups fixture=1002'), 'lineups are asked for only for games that somebody follows')
  await minute()
  expect(!asked.some((a) => a.startsWith('fixtures/lineups')), 'and not every minute')
  named = true
  await minute()
  expect(heard() === '1: Lineups are out | 4: Lineups are out | 5: Lineups are out', `once the teams are named, everybody who asked hears it, also those who hide scores: ${heard()}`)
  await minute()
  expect(heard() === '', 'and only once')

  now = KICKOFF + 60_000
  live = [row({ status: '1H', elapsed: 1 })]
  await minute()
  expect(heard() === '' && sent.some((s) => s.to === 'lock' && s.text.startsWith('update')), 'the lock screen is set right as the game begins')
  await minute()
  expect(sent.length === 0, 'and then left alone while nothing happens: the phone runs the clock')
  now = KICKOFF + 23 * 60_000
  await minute() // the lookout had a long sleep in this story, so it only looks
  live = [row({ status: '1H', elapsed: 24, score: [1, 0], events: [goal(HULL, 'McBurnie', 24)] })]
  await minute(4)
  expect(heard() === '1: Goal for Hull City | 5: Goal for Hull City', `a goal reaches the fan of the club and the one who picked the game; not the one who wants only results, nor who saved the game, nor who hides scores: ${heard()}`)
  expect(sent.find((s) => s.to === '5')?.test === true && sent.filter((s) => s.to === 'lock').length === 1 && /"h":1/.test(sent.find((s) => s.to === 'lock')!.text), 'a phone with a test copy is reached through its own door, and the lock screen shows the goal once')
  live = [row({ status: 'HT', elapsed: 45, score: [1, 0], events: [goal(HULL, 'McBurnie', 24)] })]
  dead = '5'
  await minute()
  expect(heard() === '1: Half-time | 2: Medio tiempo | 5: Half-time', `half-time, each in their own language: ${heard()}`)
  live = []
  ended = [row({ status: 'FT', elapsed: 90, score: [1, 0], events: [goal(HULL, 'McBurnie', 24)] })]
  await minute()
  expect(heard() === '1: Full time | 2: Final' && asked.includes('fixtures ids=1001'), `the end is found after the game has left the list, and a phone that removed the app is no longer written to: ${heard()}`)
  expect(sent.some((s) => s.to === 'lock' && s.text.startsWith('end')) && !values.has('lock:1001'), 'and the lock screen is told that it is over')
  await minute()
  expect(sent.length === 0 && !asked.includes('fixtures ids=1001'), 'after that it is quiet')

  values.set('watch:busy', '1')
  expect((await watch({ redis, source, listings, send, now: () => now })).looked === 0, 'two lookouts never work at the same time')
  const silent = await watch({ redis: pretendRedis().run, source: async () => null, listings, send, now: () => now, pause: async () => undefined })
  expect(silent.looked === 0 && silent.told === 0, 'when the source does not answer, nothing is told')
}

console.log('What is kept about a phone')
{
  const { run: redis, values } = pretendRedis()
  const token = 'b'.repeat(64)
  expect(wishOf({ token: 'not one' }) === null && wishOf({}) === null && wishOf(null) === null, 'an address that is none is refused')
  const wish = wishOf({ token: token.toUpperCase(), clubs: [42, '42', 'x', -1, 1.5], kinds: ['goals', 'spam'], language: 'xx', country: 'br', name: 'Somebody', email: 'a@b.c' })
  expect(JSON.stringify(wish) === JSON.stringify({ token, test: false, clubs: ['42'], games: [], quiet: [], kinds: ['goals'], hide: false, language: 'en', country: 'us', voice: null }), 'only what is needed is kept, whatever is sent')
  await remember(redis, wish)
  await remember(redis, { ...wish, clubs: ['33'] })
  expect((await followersOf(redis, { home: 42, away: 1, game: '9' })).length === 0 && (await followersOf(redis, { home: 33, away: 1, game: '9' })).length === 1, 'a new wish takes the place of the last one')
  await forget(redis, token)
  expect([...values.keys()].length === 0, 'and when a fan switches the alerts off, nothing is left')
}

console.log("Apple's door")
{
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  process.env.APNS_KEY = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString().replace(/\n/g, '\\n')
  process.env.APNS_KEY_ID = 'ABCDE12345'
  process.env.APNS_TEAM_ID = 'TEAM123456'
  const pass = applePass(KICKOFF) as string
  const [head, claims, signature] = pass.split('.')
  const open = (part: string) => JSON.parse(Buffer.from(part, 'base64url').toString()) as Record<string, unknown>
  expect(verify('sha256', Buffer.from(`${head}.${claims}`), { key: createPublicKey(publicKey.export({ type: 'spki', format: 'pem' }).toString()), dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url')) && open(head).kid === 'ABCDE12345' && open(claims).iss === 'TEAM123456', 'the pass is signed the way Apple checks it')
  expect(applePass(KICKOFF + 30 * 60_000) === pass && applePass(KICKOFF + 45 * 60_000) !== pass, 'and renewed within the hour, not more often')

  const got: { headers: Record<string, unknown>; body: string }[] = []
  const server = createServer()
  server.on('stream', (stream, headers) => {
    let body = ''
    stream.on('data', (part) => (body += part))
    stream.on('end', () => {
      got.push({ headers, body })
      const gone = String(headers[':path']).endsWith('dead')
      stream.respond({ ':status': gone ? 410 : 200 })
      stream.end(gone ? JSON.stringify({ reason: 'Unregistered' }) : '')
    })
  })
  await new Promise<void>((go) => server.listen(0, '127.0.0.1', go))
  const host = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const note = goalNote({ kind: 'goal', row: row({ status: '1H', elapsed: 23, score: [1, 0] }), side: 'home', player: 'O. McBurnie', minute: '23' }, mapFixture(row({ status: '1H' }))!, FAN, LISTED)
  const fared = (await push([alertPush('aa11', note, '1001', KICKOFF), alertPush('dead', note, '1001', KICKOFF), livePush('bb22', { h: 1, a: 0, over: false }, KICKOFF)], { host })) as { token: string; status: number; reason: string }[]
  const first = got.find((g) => g.headers[':path'] === '/3/device/aa11')!
  const said = JSON.parse(first.body) as { aps: { alert: { title: string }; 'thread-id': string }; fixtureId: string }
  expect(fared.map((f) => f.status).join() === '200,410,200' && !isDead(fared[0]) && isDead(fared[1]), 'each message gets its own answer, and an address that is gone is known')
  expect(first.headers['apns-topic'] === 'com.pitchside.app' && first.headers['apns-push-type'] === 'alert' && /^bearer /.test(String(first.headers.authorization)) && first.headers['apns-collapse-id'] === note.name && Number(first.headers['apns-expiration']) === KICKOFF / 1000 + 1200 && said.fixtureId === '1001' && said.aps['thread-id'] === 'game-1001', 'an alert carries its app, its game and how long it is news')
  const onLock = got.find((g) => g.headers[':path'] === '/3/device/bb22')!
  expect(onLock.headers['apns-topic'] === 'com.pitchside.app.push-type.liveactivity' && onLock.headers['apns-push-type'] === 'liveactivity' && (JSON.parse(onLock.body) as { aps: { event: string } }).aps.event === 'update', 'and the lock screen has an address of its own')
  server.close()
  const none = (await push([alertPush('aa11', note, '1001')], { host: 'http://127.0.0.1:1' })) as { status: number }[]
  expect(none[0].status === 0, 'when Apple cannot be reached, the server does not fall over')
}

console.log('The address on the server')
{
  // @ts-expect-error plain JS module
  const { default: handler } = (await import('../api/goals.js')) as { default: (req: object, res: object) => Promise<void> }
  const ask = async (method: string, body?: unknown, headers: Record<string, string> = {}, url = '/api/goals') => {
    const reply = { status: 0, body: null as unknown, headers: {} as Record<string, string> }
    const res = { setHeader: (k: string, v: string) => void (reply.headers[k] = v), status: (code: number) => ((reply.status = code), res), json: (b: unknown) => void (reply.body = b), end: () => undefined }
    await handler({ method, url, headers: { 'x-real-ip': '9.9.9.9', ...headers }, body }, res)
    return reply
  }
  for (const name of ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'CRON_SECRET']) delete process.env[name]
  const off = await ask('GET')
  expect(off.status === 200 && (off.body as { on: boolean }).on === false && (await ask('POST', { token: 'a'.repeat(64) })).status === 503, 'without its settings the server says that alerts are off, and takes nothing in')
  expect((await ask('GET', undefined, {}, '/api/goals?about=watch')).status === 503, 'and nobody can start the lookout')

  process.env.KV_REST_API_URL = 'https://shelf.example'
  process.env.KV_REST_API_TOKEN = 'secret'
  process.env.CRON_SECRET = 'only-vercel-knows'
  const { run, values } = pretendRedis()
  const realFetch = globalThis.fetch
  globalThis.fetch = (async (url: string, init: { headers: Record<string, string>; body: string }) => {
    if (url !== 'https://shelf.example/pipeline' || init.headers.authorization !== 'Bearer secret') return new Response('', { status: 401 })
    return Response.json((await run(JSON.parse(init.body) as string[][])).map((result) => ({ result })))
  }) as unknown as typeof fetch
  expect(((await ask('GET')).body as { on: boolean }).on, 'with them they are on')
  expect((await ask('POST', { token: 'a'.repeat(64), clubs: [42], kinds: ['goals'] })).status === 200 && values.has('club:42'), 'a phone can say what it wants')
  expect((await ask('POST', { token: 'a'.repeat(64), clubs: [42], kinds: [] })).status === 200 && !values.has('club:42') && values.size === 0, 'switching everything off is the same as leaving')
  expect((await ask('POST', { token: 'zz' })).status === 400 && (await ask('POST', undefined)).status === 400 && (await ask('POST', '{broken')).status === 400 && (await ask('DELETE')).status === 405, 'nonsense is refused')
  expect((await ask('POST', { lock: { token: 'c'.repeat(64), game: '1001' } })).status === 200 && values.has('lock:1001') && (await ask('POST', { lock: { token: 'c'.repeat(64), game: '1001', end: true } })).status === 200 && !(values.get('lock:1001') as Map<string, string> | undefined)?.size, 'a lock screen comes and goes')
  process.env.APIFOOTBALL_KEY = 'x'
  expect((await ask('GET', undefined, { authorization: 'Bearer guess' }, '/api/goals?about=watch')).status === 403 && (await ask('GET', undefined, {}, '/api/goals?about=watch')).status === 403, 'only Vercel may start the lookout')
  expect((await ask('POST', { token: 'a'.repeat(64) }, { origin: 'https://elsewhere.example' })).status === 403, 'other websites are kept out')
  globalThis.fetch = realFetch
}

if (failures) {
  console.log(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nAll checks passed')
