/* Pitchside → every game a fan has ahead, as far as the schedules go (Vercel serverless function).
     /api/ahead?teams=33,541&leagues=2
   For "My soccer bill": which service has something of theirs next month, and when an idle one is needed again. The
   same questions as the calendar, kept three hours and shared by every fan of the same club. */

import { fanGames } from './_fan.js'
import { admit } from './_guard.js'

const LIMITS = { perMinute: 20, perHour: 150, perDay: 600 }
const FURTHEST_MS = 240 * 86_400_000

export default async function handler(req, res) {
  if (!admit(req, res, 'ahead', LIMITS)) return
  const fan = await fanGames(req, res, { back: 0 })
  if (!fan) return
  const now = Date.now()
  const games = new Map()
  for (const row of fan.rows) {
    const at = Date.parse(row.fixture.date)
    // Later rows win: the daily lists, which come last, are fresher than the season ahead of a club.
    if (at > now && at < now + FURTHEST_MS) games.set(row.fixture.id, row)
    else games.delete(row.fixture.id)
  }
  const response = [...games.values()].sort((a, b) => a.fixture.date.localeCompare(b.fixture.date))
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 's-maxage=1800, stale-while-revalidate=7200')
  res.status(200).json({ errors: [], results: response.length, response })
}
