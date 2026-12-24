/* The lookout for goal alerts. It looks at the games in play four times a minute, asks who wants to know when something
   has happened, and hands the alerts to Apple. What happened and what is said about it is the app's own code
   (src/server/goalWatch.ts and goalNotes.ts); this file only carries things from one place to the next. */

import { gameOf, goalNote, gone, lineupsNote, listingsOf, liveState, look, SWITCH_OF } from './_app.js'
import { followersOf, forget, locksOf, takeOffLock } from './_phones.js'
import { alertPush, isDead, livePush } from './_push.js'

const STATE = 'watch:state'
const BUSY = 'watch:busy'
/** Games with lock screens to keep up to date. */
const LOCKED = 'locks'
const NOTHING = { at: null, games: {}, lineups: {}, locks: {} }

const LINEUPS_AHEAD_MS = 75 * 60_000
/** Lineups are asked for this often while they are expected. */
const LINEUPS_EVERY_MS = 2 * 60_000

const read = (text) => {
  try {
    return { ...NOTHING, ...JSON.parse(text) }
  } catch {
    return { ...NOTHING }
  }
}

/** Phones that would read the same words get them from one writing. */
const variant = (fan) => `${fan.language}|${fan.country}|${fan.voice ?? ''}`

/**
 * One minute of looking. Everything it touches comes from outside, so that `npm test` can play a whole game through it.
 *   redis     the shelf (_shelf.js)
 *   source    asks the data source: source('fixtures', { live: 'all' }) → rows, or null when it did not answer
 *   listings  the channels of a day: listings({ slug, day }, country)
 *   send      hands messages to Apple: send(messages, { test }) → how each one fared
 */
export async function watch({ redis, source, listings, send, now = Date.now, pause = (ms) => new Promise((go) => setTimeout(go, ms)), looks = 4, every = 15_000 }) {
  // Vercel may start the next minute before this one is done. Two lookouts would tell everything twice.
  const [mine] = await redis([['SET', BUSY, '1', 'NX', 'EX', Math.ceil((looks * every) / 1000) - 5]])
  if (!mine) return { looked: 0, told: 0 }
  const [saved, locked] = await redis([['GET', STATE], ['SMEMBERS', LOCKED]])
  const state = read(saved)
  const started = now()
  const tally = { looked: 0, told: 0 }

  for (let n = 0; n < looks; n += 1) {
    if (n) await pause(Math.max(0, started + n * every - now()))
    const rows = await source('fixtures', { live: 'all' })
    if (!rows) continue
    const away = gone(state.games, rows)
    // Twenty at a time is the most the source answers for.
    for (let i = 0; i < away.length; i += 20) rows.push(...((await source('fixtures', { ids: away.slice(i, i + 20).join('-') })) ?? []))

    const seen = look(state.games, rows, now(), state.at)
    state.games = seen.seen
    state.at = now()
    tally.looked += 1
    // Written down before anybody is told: should this copy of the server die, nobody hears the same goal twice.
    if (seen.news.length || n === looks - 1) await redis([['SET', STATE, JSON.stringify(state), 'EX', 86_400]])

    for (const news of seen.news) tally.told += await tell(news.row, SWITCH_OF[news.kind], (game, fan, found) => goalNote(news, game, fan, found))
    await keepLocks(rows)
  }
  await lineups()
  return tally

  /** Writes a note for everyone who wants it, and sends it. */
  async function tell(row, kind, write) {
    const game = gameOf(row)
    if (!game) return 0
    const phones = (await followersOf(redis, { home: row.teams.home.id, away: row.teams.away.id, game: game.id })).filter((p) => p.kinds.includes(kind) && (!p.hide || kind === 'lineups'))
    const notes = new Map()
    for (const phone of phones) {
      if (notes.has(variant(phone))) continue
      const found = {}
      await Promise.all(
        listingsOf(game).map(async (day) => {
          found[`${day.slug}|${day.day}`] = await listings(day, phone.country).catch(() => [])
        }),
      )
      notes.set(variant(phone), write(game, phone, found))
    }
    await deliver(phones, (phone) => alertPush(phone.token, notes.get(variant(phone)), game.id, now()))
    return phones.length
  }

  async function deliver(phones, message) {
    for (const test of [false, true]) {
      const those = phones.filter((p) => p.test === test)
      const fared = await send(those.map(message), { test })
      for (const one of fared.filter(isDead)) {
        const phone = those.find((p) => p.token === one.token)
        if (phone?.game) await takeOffLock(redis, phone)
        else await forget(redis, one.token)
      }
      const lost = fared.filter((f) => f.status !== 200 && !isDead(f))
      if (lost.length) console.error(`[goals] ${lost.length} of ${fared.length} not delivered: ${[...new Set(lost.map((f) => `${f.status} ${f.reason}`))].join(', ')}`)
    }
  }

  /** The lock screens whose game has changed since they were last told. */
  async function keepLocks(rows) {
    const changed = rows.filter((row) => {
      const id = String(row.fixture.id)
      if (!locked.includes(id)) return false
      const { from, ...rest } = liveState(row, { country: 'us', language: 'en', voice: null }, false, now())
      // The clock runs on the phone. It is only set again when it starts, stops or was half a minute out.
      const was = state.locks[id]
      const same = was && was.is === JSON.stringify(rest) && Math.abs((was.from ?? 0) - (from ?? 0)) < 60
      if (!same) state.locks[id] = { is: JSON.stringify(rest), from, over: rest.over }
      return !same
    })
    if (!changed.length) return
    const locks = await locksOf(redis, changed.map((row) => String(row.fixture.id)))
    for (const row of changed) {
      const id = String(row.fixture.id)
      await deliver(locks[id], (lock) => livePush(lock.token, liveState(row, lock, lock.hide, now()), now()))
      if (state.locks[id]?.over) {
        delete state.locks[id]
        await redis([['DEL', `lock:${id}`], ['SREM', LOCKED, id]])
      }
    }
  }

  /** Once a minute: have the teams been named for a game that somebody is waiting for? */
  async function lineups() {
    const days = [...new Set([0, LINEUPS_AHEAD_MS].map((ahead) => new Date(now() + ahead).toISOString().slice(0, 10)))]
    const ahead = (await Promise.all(days.map((date) => source('fixtures', { date })))).flatMap((rows) => rows ?? [])
    const soon = ahead.filter((row) => row.fixture.status.short === 'NS' && Date.parse(row.fixture.date) > now() && Date.parse(row.fixture.date) - now() < LINEUPS_AHEAD_MS)
    for (const id of Object.keys(state.lineups)) if (!soon.some((row) => String(row.fixture.id) === id)) delete state.lineups[id]
    for (const row of soon) {
      const id = String(row.fixture.id)
      const known = state.lineups[id]
      if (known === 'done' || known === 'nobody' || (typeof known === 'number' && now() - known < LINEUPS_EVERY_MS)) continue
      if (known === undefined) {
        // Asking costs a question to the source each time, so only for games that somebody follows.
        const waiting = await followersOf(redis, { home: row.teams.home.id, away: row.teams.away.id, game: id })
        if (!waiting.some((p) => p.kinds.includes('lineups'))) {
          state.lineups[id] = 'nobody'
          continue
        }
      }
      state.lineups[id] = now()
      const teams = await source('fixtures/lineups', { fixture: id })
      if ((teams ?? []).filter((team) => (team.startXI ?? []).length >= 11).length < 2) continue
      state.lineups[id] = 'done'
      tally.told += await tell(row, 'lineups', (game, fan, found) => lineupsNote(game, fan, found, now()))
    }
    await redis([['SET', STATE, JSON.stringify(state), 'EX', 86_400]])
  }
}
