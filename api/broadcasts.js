/* Pitchside → TV and streaming listings (Vercel serverless function). See _tv.js for where they come from.
     /api/broadcasts?league=eng.1&date=20261213                    one competition in the U.S.
     /api/broadcasts?leagues=eng.1,esp.1&date=20261213             several at once, one trip for the phone
     /api/broadcasts?leagues=esp.1&date=20270103&country=ca        the channels in Canada, or in Mexico (mx)
     /api/broadcasts?about=checks                                  whose schedules are read, and how the weekly tests went
     /api/broadcasts?about=schedules                               those schedules, read by this server when the robot is late
   The date is the U.S. Eastern calendar day. Returns only what the app uses. */

import { isCountry } from './_app.js'
import { admit } from './_guard.js'
import { checks, readNow } from './_schedules.js'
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
  if (query.get('about') === 'checks') return reply(await checks())
  // Nothing may stand beside it: another address would be another copy on Vercel's network, and another reading.
  if (query.get('about') === 'schedules' && query.size === 1) {
    const { sources, whole } = await readNow()
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', whole ? 's-maxage=21600, stale-while-revalidate=604800' : 's-maxage=1800, stale-while-revalidate=604800')
    return res.status(200).json({ sources })
  }
  const date = query.get('date') || ''
  const league = query.get('league') || ''
  const several = (query.get('leagues') || '').split(',').filter(Boolean)
  const country = query.get('country') || 'us'
  if (!isCountry(country) || !DATE.test(date) || (several.length ? several.length > MAX_LEAGUES || !several.every((l) => LEAGUE.test(l)) : !LEAGUE.test(league))) {
    return refuse(400, 'league or leagues, and date (YYYYMMDD), are required')
  }
  try {
    if (!several.length) return reply({ league, date, events: await listings(league, date, country) })
    const { found, missing } = await listingsFor([...new Set(several)], date, country)
    if (missing.length === several.length) return refuse(502, 'Listings source did not answer')
    reply({ date, leagues: found, missing }, missing.length === 0)
  } catch (error) {
    refuse(502, error instanceof Error ? error.message : 'Listings source failed')
  }
}
