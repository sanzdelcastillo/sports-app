/* U.S. TV and streaming listings, one competition and one day at a time, for every address that needs them.
   Reads ESPN's public scoreboard feed, which names the U.S. outlets per game ("USA Net", "Peacock", "Paramount+"…).
   The feed is unkeyed and undocumented, so it can change without notice: a miss means "no listing yet" and the app
   falls back to the competition's usual home. Games it leaves blank are filled from the broadcaster's own list where
   we have read it (_listings.js). */

import { fillFromChecked } from './_listings.js'

const UPSTREAM = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
export const LEAGUE = /^[a-z]{2,10}(\.[a-z0-9_]{1,24}){1,3}$/
export const DATE = /^20\d{6}$/

/** One compact row per game: teams as the feed names them, kickoff, and the U.S. outlets listed. */
export function compact(data) {
  const events = Array.isArray(data?.events) ? data.events : []
  return events
    .map((ev) => {
      const comp = ev?.competitions?.[0]
      const sides = comp?.competitors ?? []
      const side = (which) => sides.find((c) => c?.homeAway === which)?.team ?? {}
      const names = []
      for (const b of comp?.broadcasts ?? []) {
        for (const n of b?.names ?? []) if (typeof n === 'string' && n && !names.includes(n)) names.push(n)
      }
      for (const g of comp?.geoBroadcasts ?? []) {
        const n = g?.media?.shortName
        if (typeof n === 'string' && n && (g?.region ?? 'us') === 'us' && !names.includes(n)) names.push(n)
      }
      const home = side('home')
      const away = side('away')
      return {
        id: String(ev?.id ?? ''),
        date: ev?.date ?? '',
        home: home.displayName ?? home.name ?? '',
        homeShort: home.shortDisplayName ?? '',
        away: away.displayName ?? away.name ?? '',
        awayShort: away.shortDisplayName ?? '',
        names,
      }
    })
    .filter((e) => e.date && e.home && e.away)
}

/** Channel picks land about a week ahead and rarely change after. */
const KEEP_MS = 15 * 60 * 1000
const MAX_KEPT = 4000
const kept = new Map() // league|date → { until, events }
const waiting = new Map()

/* A few at a time: the feed is free and public, and a crowd at its door would not stay welcome. */
const AT_ONCE = 8
let active = 0
const line = []
async function takeTurn(job) {
  if (active >= AT_ONCE) await new Promise((go) => line.push(go))
  else active += 1
  try {
    return await job()
  } finally {
    const next = line.shift()
    if (next) next()
    else active -= 1
  }
}

/** The games of one competition on one U.S. Eastern day, with their channels. Throws when the feed does not answer. */
export async function listings(league, date) {
  const key = `${league}|${date}`
  const have = kept.get(key)
  if (have && have.until > Date.now()) return have.events
  const underway = waiting.get(key)
  if (underway) return underway
  const job = takeTurn(async () => {
    const r = await fetch(`${UPSTREAM}/${league}/scoreboard?dates=${date}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) })
    if (!r.ok) throw new Error(`Listings source answered ${r.status}`)
    const events = fillFromChecked(league, date, compact(await r.json()))
    kept.delete(key)
    kept.set(key, { until: Date.now() + KEEP_MS, events })
    if (kept.size > MAX_KEPT) kept.delete(kept.keys().next().value)
    return events
  })
  waiting.set(key, job)
  try {
    return await job
  } finally {
    waiting.delete(key)
  }
}

/** Several competitions on one day. A competition the feed did not answer for is named in `missing`, not guessed. */
export async function listingsFor(leagues, date) {
  const answers = await Promise.allSettled(leagues.map((league) => listings(league, date)))
  const found = {}
  const missing = []
  answers.forEach((a, i) => {
    if (a.status === 'fulfilled') found[leagues[i]] = a.value
    else {
      missing.push(leagues[i])
      console.error(`[channels] no answer for ${leagues[i]} on ${date}: ${a.reason?.message ?? a.reason}`)
    }
  })
  return { found, missing }
}

/** For tests: forget every kept listing. */
export function forgetListings() {
  kept.clear()
  waiting.clear()
}
