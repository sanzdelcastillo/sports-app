/* Pitchside → U.S. TV and streaming listings (Vercel serverless function). See _tv.js for where they come from.
     /api/broadcasts?league=eng.1&date=20261213            one competition
     /api/broadcasts?leagues=eng.1,esp.1&date=20261213     several at once, one trip for the phone
   The date is the U.S. Eastern calendar day. Returns only what the app uses. */

import { admit } from './_guard.js'
import { DATE, LEAGUE, listings, listingsFor } from './_tv.js'

export { compact } from './_tv.js'

const LIMITS = { perMinute: 240, perHour: 1500, perDay: 6000 }
export const MAX_LEAGUES = 60

export default async function handler(req, res) {
  if (!admit(req, res, 'broadcasts', LIMITS)) return
  const refuse = (status, error) => {
    res.setHeader('cache-control', 'no-store')
    res.status(status).json({ error })
  }
  const reply = (body, whole = true) => {
    res.setHeader('content-type', 'application/json; charset=utf-8')
    // 15 minutes fresh, an hour while refreshing. An answer with holes is asked for again soon.
    res.setHeader('cache-control', whole ? 's-maxage=900, stale-while-revalidate=3600' : 's-maxage=30')
    res.status(200)
    res.send(JSON.stringify(body))
  }
  const query = new URL(req.url, 'http://localhost').searchParams
  const date = query.get('date') || ''
  const league = query.get('league') || ''
  const several = (query.get('leagues') || '').split(',').filter(Boolean)
  if (!DATE.test(date) || (several.length ? several.length > MAX_LEAGUES || !several.every((l) => LEAGUE.test(l)) : !LEAGUE.test(league))) {
    return refuse(400, 'league or leagues, and date (YYYYMMDD), are required')
  }
  try {
    if (!several.length) return reply({ league, date, events: await listings(league, date) })
    const { found, missing } = await listingsFor([...new Set(several)], date)
    if (missing.length === several.length) return refuse(502, 'Listings source did not answer')
    reply({ date, leagues: found, missing }, missing.length === 0)
  } catch (error) {
    refuse(502, error instanceof Error ? error.message : 'Listings source failed')
  }
}
