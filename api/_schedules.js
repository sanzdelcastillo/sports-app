/* The schedules broadcasters publish about their own games, read twice a day by a robot (scripts/read-schedules.mjs)
   and left on the branch "channels" of this project. Reading them from there means that a new week of channels needs
   no new version of the app. When the file cannot be read, or a schedule in it has not been renewed for a week, the
   app does without: it falls back to the other lists. */

import { nameScore } from './_app.js'

const WHERE = process.env.PITCHSIDE_SCHEDULES || 'https://raw.githubusercontent.com/sanzdelcastillo/sports-app/channels/schedules.json'
const SCORE = new URL('score.json', WHERE).href
const FRESH_MS = 10 * 60 * 1000
const RETRY_MS = 60 * 1000
const STALE_MS = 7 * 24 * 3600 * 1000

let kept = { until: 0, sources: [] }
let underway = null

async function read() {
  try {
    const r = await fetch(WHERE, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(6000) })
    if (!r.ok) throw new Error(`answered ${r.status}`)
    const { sources } = await r.json()
    if (!Array.isArray(sources)) throw new Error('came back without schedules')
    kept = { until: Date.now() + FRESH_MS, sources }
  } catch (error) {
    kept = { ...kept, until: Date.now() + RETRY_MS }
    console.error(`[channels] the broadcasters' schedules ${error instanceof Error ? error.message : error}`)
  }
  return kept.sources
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
export function useSchedules(list) {
  kept = list ? { until: Number.POSITIVE_INFINITY, sources: list } : { until: 0, sources: [] }
}
