/* Pitchside → U.S. TV and streaming listings for each game (Vercel serverless function).
   Reads ESPN's public scoreboard feed, which names the U.S. outlets per game ("USA Net", "Peacock", "Paramount+"…).
   The feed is unkeyed and undocumented, so it can change without notice: the app treats a miss as
   "no listing yet" and falls back to the competition's usual home. Returns only what the app uses.
     /api/broadcasts?league=eng.1&date=20261213   (date is the U.S. Eastern calendar day)
   Games it leaves blank are filled from the broadcaster's own list where we have read it (_listings.js). */

import { admit } from './_guard.js'
import { fillFromChecked } from './_listings.js'

const LIMITS = { perMinute: 240, perHour: 1500, perDay: 6000 }
const UPSTREAM = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
const LEAGUE = /^[a-z]{2,10}(\.[a-z0-9_]{1,24}){1,3}$/
const DATE = /^20\d{6}$/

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

export default async function handler(req, res) {
  if (!admit(req, res, 'broadcasts', LIMITS)) return
  const refuse = (status, error) => {
    res.setHeader('cache-control', 'no-store')
    res.status(status).json({ error })
  }
  const query = new URL(req.url, 'http://localhost').searchParams
  const league = query.get('league') || ''
  const date = query.get('date') || ''
  if (!LEAGUE.test(league) || !DATE.test(date)) return refuse(400, 'league and date (YYYYMMDD) are required')
  try {
    const r = await fetch(`${UPSTREAM}/${league}/scoreboard?dates=${date}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) })
    if (!r.ok) return refuse(502, `Listings source answered ${r.status}`)
    const events = fillFromChecked(league, date, compact(await r.json()))
    res.setHeader('content-type', 'application/json; charset=utf-8')
    // Channel picks land about a week ahead and rarely change after: 15 minutes fresh, an hour while refreshing.
    res.setHeader('cache-control', 's-maxage=900, stale-while-revalidate=3600')
    res.status(200)
    res.send(JSON.stringify({ league, date, events }))
  } catch (error) {
    refuse(502, error instanceof Error ? error.message : 'Listings source failed')
  }
}
