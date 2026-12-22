/* The only place that spends the football data key (APIFOOTBALL_KEY). The key never reaches the browser.
   Same question twice in a short time costs one request: identical questions that arrive together share one
   answer, and answers are kept in this function's memory for as long as they are fresh. */

/** On a developer's own computer this can point at the live site instead, so no key is needed there. */
const upstream = () => process.env.APIFOOTBALL_UPSTREAM || 'https://v3.football.api-sports.io'

/* ---------- which questions are allowed ---------- */

const ID = /^\d{1,9}$/
const YEAR = /^(19|20)\d{2}$/
const DAY = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const FEW = /^([1-9]|[12]\d|30)$/
const NAME = /^[\p{L}\p{M}\p{N} .'’&-]{3,60}$/u

/**
 * Exactly what the app asks, and nothing else. Each entry is one full set of parameters: a request with an
 * extra, missing or odd-looking parameter is refused before it costs anything.
 */
export const SHAPES = {
  status: [{}],
  leagues: [{}],
  fixtures: [
    { live: /^all$/ },
    { date: DAY },
    { id: ID },
    { ids: /^\d{1,9}(-\d{1,9}){0,19}$/ },
    { team: ID, next: FEW },
    { team: ID, last: FEW },
    { league: ID, next: FEW },
    { league: ID, season: YEAR, from: DAY, to: DAY },
  ],
  'fixtures/lineups': [{ fixture: ID }],
  'fixtures/events': [{ fixture: ID }],
  'fixtures/statistics': [{ fixture: ID }],
  // The lower number first, so both ways round are one question.
  'fixtures/headtohead': [{ h2h: /^\d{1,9}-\d{1,9}$/, last: /^([1-9]|10)$/ }],
  standings: [{ league: ID, season: YEAR }],
  teams: [{ league: ID, season: YEAR }, { search: NAME }, { id: ID }],
  players: [{ id: ID, season: YEAR }],
  'players/profiles': [{ search: NAME }],
  'players/squads': [{ team: ID }],
  'players/teams': [{ player: ID }],
  'players/seasons': [{ player: ID }],
  'players/topscorers': [{ league: ID, season: YEAR }],
  'players/topassists': [{ league: ID, season: YEAR }],
  trophies: [{ player: ID }],
  injuries: [{ player: ID, season: YEAR }, { fixture: ID }],
}

/** True when `query` (URLSearchParams) is one of the questions the app asks at `path`. */
export function isAppQuestion(path, query) {
  if (!Object.hasOwn(SHAPES, path)) return false
  const given = [...query.entries()]
  return SHAPES[path].some((shape) => {
    const names = Object.keys(shape)
    return given.length === names.length && names.every((n) => query.getAll(n).length === 1 && shape[n].test(query.get(n)))
  })
}

/* ---------- how long an answer stays fresh ---------- */

/** Whole days between today and `day` (UTC): negative for the past. */
export function daysFromNow(day, now = Date.now()) {
  return Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${new Date(now).toISOString().slice(0, 10)}T00:00:00Z`)) / 86_400_000)
}

/**
 * [fresh, stale]: seconds an answer may be reused, and seconds an older one may still be shown while a new one is
 * fetched. Anything with a running score has no "stale" allowance: a fan alone on a game would otherwise always be
 * shown the answer from their previous visit.
 */
export function freshness(path, query, now = Date.now()) {
  if (path === 'fixtures' && query.has('live')) return [15, 0]
  if (path === 'fixtures' && (query.has('id') || query.has('ids'))) return [15, 0]
  if (path === 'fixtures/events' || path === 'fixtures/statistics') return [30, 0]
  if (path === 'fixtures' && query.has('date')) {
    const away = daysFromNow(query.get('date'), now)
    if (Math.abs(away) <= 1) return [180, 0] // today, and the days that are still "today" somewhere
    return away < 0 ? [21600, 86400] : [1800, 21600]
  }
  if (path === 'fixtures' && query.get('next') === '1') return [3600, 21600] // "Next Jan 17", weeks away
  if (path === 'fixtures') return [120, 600]
  if (path === 'fixtures/lineups') return [120, 120]
  if (path === 'standings') return [600, 600]
  if (path === 'teams' || path === 'leagues') return [86400, 604800]
  if (path === 'players') return [21600, 86400]
  if (path === 'injuries' || path === 'players/topscorers' || path === 'players/topassists') return [3600, 21600]
  if (path === 'fixtures/headtohead') return [21600, 86400]
  if (path.startsWith('players/') || path === 'trophies') return [86400, 604800]
  return [60, 60]
}

/** Seconds an answer stays in this function's own memory: short for scores, so the two waits never add up. */
export function memorySeconds(path, query, now = Date.now()) {
  const [fresh, stale] = freshness(path, query, now)
  return stale === 0 && !query.has('date') ? Math.min(fresh, 10) : fresh
}

/** The edge instruction for a clean answer. */
export function cacheHeader(path, query, now = Date.now()) {
  const [fresh, stale] = freshness(path, query, now)
  return stale ? `s-maxage=${fresh}, stale-while-revalidate=${stale}` : `s-maxage=${fresh}`
}

/* ---------- the day's allowance ---------- */

/** Below this many requests left today, only games, scores and tables are answered. */
export const RESERVE = 10_000
const EXTRAS = new Set(['players', 'players/profiles', 'players/squads', 'players/teams', 'players/seasons', 'players/topscorers', 'players/topassists', 'trophies', 'injuries', 'fixtures/headtohead'])

let allowance = { day: '', left: Infinity }
const today = (now) => new Date(now).toISOString().slice(0, 10)

export function noteAllowance(headers, now = Date.now()) {
  const left = Number(headers?.get?.('x-ratelimit-requests-remaining') ?? NaN)
  if (Number.isFinite(left)) allowance = { day: today(now), left }
}

/** True when little of today's allowance is left, and only games, scores and tables should still be asked for. */
export function runningLow(now = Date.now()) {
  return allowance.day === today(now) && allowance.left < RESERVE
}

/** True when this question should wait for tomorrow so that games and scores keep working today. */
export function mustSave(path, now = Date.now()) {
  return EXTRAS.has(path) && runningLow(now)
}

/* ---------- asking ---------- */

export function hasKey() {
  return Boolean(process.env.APIFOOTBALL_KEY || process.env.APIFOOTBALL_UPSTREAM)
}

/** API-Football reports plan and limit problems as HTTP 200 with a filled "errors" field near the top of the body. */
export function bodyIsClean(body) {
  return /"errors"\s*:\s*(\[\s*\]|\{\s*\})/.test(body.slice(0, 4000))
}

const MAX_KEPT_CHARS = 60_000_000
const kept = new Map() // url → { until, reply }
let keptChars = 0
const waiting = new Map() // url → promise of a reply

function drop(url) {
  const old = kept.get(url)
  if (!old) return
  kept.delete(url)
  keptChars -= old.reply.body.length
}

function keep(url, reply, seconds) {
  drop(url)
  kept.set(url, { until: Date.now() + seconds * 1000, reply })
  keptChars += reply.body.length
  while (keptChars > MAX_KEPT_CHARS && kept.size > 1) drop(kept.keys().next().value)
}

/** True when the answer to this question is already here and fresh, so asking costs nothing. */
export function isKept(path, query) {
  const qs = query.toString()
  return (kept.get(`${upstream()}/${path}${qs ? `?${qs}` : ''}`)?.until ?? 0) > Date.now()
}

/** For tests: forget every kept answer. */
export function forgetAnswers() {
  kept.clear()
  waiting.clear()
  keptChars = 0
  allowance = { day: '', left: Infinity }
}

/* The source allows 450 questions a minute but refuses a burst of a dozen at once, which is what a freshly started
   copy of this function would send. So: a few at a time, and one that is refused for haste is asked again. */
const AT_ONCE = 5
const HASTE_PAUSE_MS = 1100
let active = 0
const line = []

async function takeTurn() {
  if (active >= AT_ONCE) await new Promise((go) => line.push(go))
  else active += 1
}

function endTurn() {
  const next = line.shift()
  if (next) next()
  else active -= 1
}

const inHaste = (body) => /"rateLimit"\s*:/.test(body.slice(0, 1000))
const pause = (ms) => new Promise((go) => setTimeout(go, ms))

async function askSource(url, path) {
  for (let tries = 1; ; tries += 1) {
    await takeTurn()
    let r
    let body
    try {
      r = await fetch(url, { headers: { 'x-apisports-key': process.env.APIFOOTBALL_KEY ?? '', accept: 'application/json' }, signal: AbortSignal.timeout(15_000) })
      body = await r.text()
    } finally {
      endTurn()
    }
    noteAllowance(r.headers)
    const clean = r.ok && bodyIsClean(body)
    if (clean || tries === 3 || !inHaste(body)) {
      if (!clean) console.error(`[football] source error on ${path}: ${r.status} ${body.slice(0, 300)}`)
      return { status: r.status, clean, body }
    }
    await pause(HASTE_PAUSE_MS * tries)
  }
}

/** A day's schedule from up to an hour ago is better than a hole in the fan's week. Nothing live is ever served old. */
const SPARE_MS = 60 * 60 * 1000

/**
 * Ask the data source, or reuse a fresh answer. Resolves to { status, clean, body }.
 * Error replies are never kept: a lapsed plan or a rate limit must clear the moment the source recovers.
 */
export async function ask(path, query, seconds = memorySeconds(path, query)) {
  const qs = query.toString()
  const url = `${upstream()}/${path}${qs ? `?${qs}` : ''}`
  const have = kept.get(url)
  if (have && have.until > Date.now()) return have.reply
  const underway = waiting.get(url)
  if (underway) return underway
  const spare = have && path === 'fixtures' && query.has('date') && Date.now() - have.until < SPARE_MS ? have.reply : null
  const job = (async () => {
    let reply
    try {
      reply = await askSource(url, path)
    } catch (error) {
      if (spare) return spare
      throw error
    }
    if (!reply.clean) return spare ?? reply
    keep(url, reply, seconds)
    return reply
  })()
  waiting.set(url, job)
  try {
    return await job
  } finally {
    waiting.delete(url)
  }
}
