/* Pitchside → a calendar that keeps itself up to date (Vercel serverless function).
     /calendar.ics?teams=33,541&leagues=2&country=us (and &lang=es for Spanish, &voice=es for Spanish commentary first)
   Phones, Google and Outlook ask this address again every few hours, so a kickoff that moves, moves in the fan's
   calendar. When it answers "try later", calendar apps keep the copy they have. See _fan.js. */

import { planCalendar } from './_app.js'
import { channelsFor, fanGames, siteOf } from './_fan.js'
import { admit } from './_guard.js'

/* Google fetches for all of its users from a few addresses, so one "visitor" may be very many fans. */
const LIMITS = { perMinute: 600, perHour: 12_000, perDay: 150_000 }
const HOUR = 3600
const EVERY_HOURS = 3
const DAYS_BACK = 7

export default async function handler(req, res) {
  if (!admit(req, res, 'calendar', LIMITS)) return
  const fan = await fanGames(req, res, { back: DAYS_BACK })
  if (!fan) return
  const plan = planCalendar(fan.rows, fan.teams, fan)
  const { found, holes } = await channelsFor(plan.listings, fan.country)
  res.setHeader('content-type', 'text/calendar; charset=utf-8')
  res.setHeader('content-disposition', 'inline; filename="pitchside.ics"')
  res.setHeader('cache-control', holes ? 's-maxage=300' : `s-maxage=${HOUR}, stale-while-revalidate=${12 * HOUR}`)
  res.status(200).send(plan.write(found, siteOf(req), EVERY_HOURS))
}
