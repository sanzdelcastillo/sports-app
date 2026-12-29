/* The schedules broadcasters publish about their own games, read twice a day by a robot (scripts/read-schedules.mjs)
   and left on the branch "channels" of this project. Reading them from there means that a new week of channels needs
   no new version of the app.
   GitHub does not promise that its robots start: they can be late, and stop altogether after sixty quiet days. When the
   last reading of a broadcaster is too old, this server reads the pages itself (/api/broadcasts?about=schedules).
   Vercel's network keeps that answer for six hours, so the pages are asked for a few times a day, however many fans
   there are.
   A schedule that nobody has renewed for a week is left out, and the app falls back to the other lists. */

import { readAll, SOURCES } from '../scripts/read-schedules.mjs'
import { nameScore } from './_app.js'

const WHERE = process.env.PITCHSIDE_SCHEDULES || 'https://raw.githubusercontent.com/sanzdelcastillo/sports-app/channels/schedules.json'
const SCORE = new URL('score.json', WHERE).href
/** Where this server's own reading is. A copy on somebody's own computer has none, unless it is told where. */
const OWN = process.env.PITCHSIDE_OWN_READING ?? (process.env.PITCHSIDE_SCHEDULES ? '' : 'https://pitchside-multibrands1.vercel.app/api/broadcasts?about=schedules')
const FRESH_MS = 10 * 60 * 1000
const RETRY_MS = 60 * 1000
const HOUR_MS = 3600 * 1000
/** The robot comes every twelve hours. Two hours late is nothing unusual. */
const LATE_MS = 14 * HOUR_MS
const STALE_MS = 7 * 24 * HOUR_MS
/** How long a fan's question may wait for a reading that is just being made. */
const PATIENCE_MS = 2500

let kept = { until: 0, sources: [] }
let underway = null

const complain = (error) => console.error(`[channels] the broadcasters' schedules ${error instanceof Error ? error.message : error}`)

async function sourcesAt(url, patience) {
  const r = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(patience) })
  if (!r.ok) throw new Error(`answered ${r.status}`)
  const { sources } = await r.json()
  if (!Array.isArray(sources)) throw new Error('came back without schedules')
  return sources
}

/** Of each broadcaster the newest reading. */
export function newest(...lists) {
  const best = new Map()
  for (const s of lists.flat()) if (!best.has(s.id) || Date.parse(s.readAt) > Date.parse(best.get(s.id).readAt)) best.set(s.id, s)
  return [...best.values()]
}

/** Lets work go on after the answer has left, where Vercel offers that. */
const afterwards = (work) => globalThis[Symbol.for('@vercel/request-context')]?.get?.()?.waitUntil?.(work)

let asking = null
function ownReading() {
  asking ??= sourcesAt(OWN, 90_000)
    .catch((error) => void complain(error))
    .finally(() => {
      asking = null
    })
  afterwards(asking)
  return asking
}

async function read() {
  let { sources } = kept
  let wait = FRESH_MS
  try {
    sources = newest(await sourcesAt(WHERE, 6000), sources)
  } catch (error) {
    wait = RETRY_MS
    complain(error)
  }
  // Late, or not there at all: a broadcaster that was added today waits for nobody's next round.
  const inTime = (id) => sources.some((s) => s.id === id && Date.now() - Date.parse(s.readAt) <= LATE_MS)
  if (OWN && !SOURCES.every((s) => inTime(s.id))) {
    const own = await Promise.race([ownReading(), new Promise((go) => setTimeout(go, PATIENCE_MS))])
    if (own) sources = newest(sources, own)
    else wait = RETRY_MS
  }
  kept = { until: Date.now() + wait, sources }
  return sources
}

let own = { at: 0, sources: [], whole: false }
let reading = null

/** Reads the broadcasters' pages now, or gives what this copy of the server read within the hour. */
export function readNow(readPages = readAll) {
  if (Date.now() - own.at < HOUR_MS) return own
  reading ??= (async () => {
    const before = await sourcesAt(WHERE, 6000).catch(() => own.sources)
    const { sources, trouble } = await readPages({ before, wait: 2000 })
    trouble.forEach(complain)
    own = { at: Date.now(), sources, whole: trouble.length === 0 }
    return own
  })().finally(() => {
    reading = null
  })
  return reading
}

async function sources() {
  if (kept.until > Date.now()) return kept.sources
  underway ??= read().finally(() => {
    underway = null
  })
  return underway
}

/** The day it was read, on the U.S. East Coast: in the evening there, London is already in tomorrow. */
const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' })

/** What broadcasters say about one league-day in one country. Never throws. */
export async function scheduled(country, league, date, now = Date.now()) {
  return (await sources())
    .filter((s) => s.country === country && now - Date.parse(s.readAt) < STALE_MS)
    .flatMap((s) => s.games.filter((g) => g.league === league && g.day === date).map((g) => ({ ...g, by: s.by, checked: DAY.format(new Date(s.readAt)), family: s.family ?? [] })))
}

const NEAR_MS = 20 * 60 * 1000
const plain = (name) => name.toLowerCase().replace(/ (net|network)$/, '')

/**
 * Put a broadcaster's word about its own games into a day's list. Its channels replace whatever else was said about
 * that broadcaster; other people's channels stay. A game the list does not have is added, because where there is no
 * feed the schedule is the list.
 */
export function addSchedule(events, rows) {
  if (!rows.length) return events
  const out = [...events]
  for (const row of rows) {
    const at = Date.parse(row.at)
    const best = (name, ev, side) => Math.max(nameScore(name, ev[side]), ev[`${side}Short`] ? nameScore(name, ev[`${side}Short`]) : 0)
    const i = out.findIndex((ev) => Math.abs(Date.parse(ev.date) - at) <= NEAR_MS && best(row.home, ev, 'home') >= 0.5 && best(row.away, ev, 'away') >= 0.5)
    const told = { by: row.by, checked: row.checked }
    if (i === -1) out.push({ id: '', date: row.at, home: row.home, homeShort: '', away: row.away, awayShort: '', names: [...row.names], ...told })
    else {
      const family = new Set(row.family.map(plain))
      out[i] = { ...out[i], names: [...new Set([...row.names, ...out[i].names.filter((n) => !family.has(plain(n)))])], ...told }
    }
  }
  return out
}

let keptScore = { until: 0, weeks: [] }

/** Whose schedules are being read, and how the last weekly tests of our channels went (scripts/channel-test.ts). Never throws. */
export async function checks() {
  const read = await sources()
  if (keptScore.until <= Date.now()) {
    try {
      const r = await fetch(SCORE, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(6000) })
      if (!r.ok) throw new Error(`answered ${r.status}`)
      const { weeks } = await r.json()
      keptScore = { until: Date.now() + FRESH_MS, weeks: Array.isArray(weeks) ? weeks : [] }
    } catch (error) {
      keptScore = { ...keptScore, until: Date.now() + RETRY_MS }
      console.error(`[channels] the weekly test ${error instanceof Error ? error.message : error}`)
    }
  }
  return {
    schedules: read.map((s) => ({ by: s.by, country: s.country, readAt: s.readAt, games: s.games.length })),
    tests: keptScore.weeks.slice(0, 12).map(({ at, asked, right, waiting, wrong, absent, by, feed, notes }) => ({ at, asked, right, waiting, wrong, absent, by, feed, notes: (notes ?? []).slice(0, 12) })),
  }
}

/** For tests: use these schedules instead of the file, or forget the ones that were read. */
export function setSchedules(list) {
  kept = list ? { until: Number.POSITIVE_INFINITY, sources: list } : { until: 0, sources: [] }
}
