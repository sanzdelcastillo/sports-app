/* The phones that want goal alerts. Kept of each: the address Apple gave it for this app, the clubs and games to watch,
   the switches, the language and the country. No name, no account, no place. A phone that is not heard of for 45 days is
   forgotten, and so is one that switches its alerts off.
     phone:<id>        what one phone wants; <id> is made from its address
     club:<number>     the phones that follow a club
     game:<number>     the phones that picked a single game
     lock:<number>     the lock screens that show a game, each by its own address */

import { createHash } from 'node:crypto'
import { isCountry, isLanguage, isVoice, NOTE_KINDS } from './_app.js'

const DAY = 86_400
const KEEP = 45 * DAY
const KEEP_LOCK = 8 * 3600
const MOST = 60
const ADDRESS = /^[0-9a-f]{64,200}$/
const NUMBER = /^\d{1,9}$/

const idOf = (token) => createHash('sha256').update(token).digest('base64url').slice(0, 22)

const numbers = (list) => (Array.isArray(list) ? [...new Set(list.map(String))].filter((n) => NUMBER.test(n)).slice(0, MOST) : [])

/** What a phone asks for, cut down to what the server may keep; or nothing when it makes no sense. */
export function wishOf(body) {
  const token = String(body?.token ?? '').toLowerCase()
  if (!ADDRESS.test(token)) return null
  return {
    token,
    test: body.test === true,
    clubs: numbers(body.clubs),
    games: numbers(body.games),
    // Saved for later: not a word about these.
    quiet: numbers(body.quiet),
    kinds: NOTE_KINDS.filter((k) => Array.isArray(body.kinds) && body.kinds.includes(k)),
    // Scores hidden: only the lineups may ring.
    hide: body.hide === true,
    language: isLanguage(body.language) ? body.language : 'en',
    country: isCountry(body.country) ? body.country : 'us',
    voice: isVoice(body.voice) ? body.voice : null,
  }
}

const read = (text) => {
  try {
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}

const shelves = (wish) => [...wish.clubs.map((n) => `club:${n}`), ...wish.games.map((n) => `game:${n}`)]

/** Files a phone's wish in place of its last one. */
export async function remember(redis, wish) {
  const id = idOf(wish.token)
  const [old] = await redis([['GET', `phone:${id}`]])
  const before = read(old)
  const [was, is] = [new Set(before ? shelves(before) : []), new Set(shelves(wish))]
  await redis([
    ['SET', `phone:${id}`, JSON.stringify(wish), 'EX', KEEP],
    ...[...was].filter((s) => !is.has(s)).map((s) => ['SREM', s, id]),
    ...[...is].filter((s) => !was.has(s)).map((s) => ['SADD', s, id]),
    // A single game is over in a day or two; the shelf for it clears itself.
    ...wish.games.map((n) => ['EXPIRE', `game:${n}`, 30 * DAY]),
  ])
}

export async function forget(redis, token) {
  const id = idOf(token)
  const [old] = await redis([['GET', `phone:${id}`]])
  const before = read(old)
  await redis([['DEL', `phone:${id}`], ...(before ? shelves(before).map((s) => ['SREM', s, id]) : [])])
}

/** Everyone who wants to know about this game. */
export async function followersOf(redis, { home, away, game }) {
  const places = [`club:${home}`, `club:${away}`, `game:${game}`]
  const lists = await redis(places.map((p) => ['SMEMBERS', p]))
  const ids = [...new Set(lists.flat())]
  const found = []
  const lost = []
  for (let i = 0; i < ids.length; i += 200) {
    const part = ids.slice(i, i + 200)
    const [wishes] = await redis([['MGET', ...part.map((id) => `phone:${id}`)]])
    wishes.forEach((text, n) => {
      const wish = read(text)
      if (wish) found.push(wish)
      else lost.push(part[n])
    })
  }
  if (lost.length) await redis(places.map((p) => ['SREM', p, ...lost]))
  return found.filter((w) => !w.quiet.includes(String(game)))
}

/* ---------- the score on the lock screen ---------- */

export function lockOf(body) {
  const token = String(body?.token ?? '').toLowerCase()
  const game = String(body?.game ?? '')
  if (!ADDRESS.test(token) || !NUMBER.test(game)) return null
  return { token, game, test: body.test === true, hide: body.hide === true, language: isLanguage(body.language) ? body.language : 'en', country: isCountry(body.country) ? body.country : 'us', voice: null }
}

/** `locks` holds the games that some lock screen shows, so that the lookout need not ask about every game in the world. */
export const showOnLock = (redis, lock) => redis([['HSET', `lock:${lock.game}`, lock.token, JSON.stringify(lock)], ['EXPIRE', `lock:${lock.game}`, KEEP_LOCK], ['SADD', 'locks', lock.game], ['EXPIRE', 'locks', KEEP_LOCK]])
export const takeOffLock = (redis, { game, token }) => redis([['HDEL', `lock:${game}`, token]])

/** The lock screens that show each of these games: { game: [lock…] }. */
export async function locksOf(redis, games) {
  const lists = await redis(games.map((g) => ['HVALS', `lock:${g}`]))
  return Object.fromEntries(games.map((g, i) => [g, (lists[i] ?? []).map(read).filter(Boolean)]))
}
