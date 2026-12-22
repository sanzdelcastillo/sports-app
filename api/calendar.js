/* Pitchside → a calendar that keeps itself up to date (Vercel serverless function).
     /calendar.ics?teams=33,541&leagues=2&country=us
   Phones, Google and Outlook ask this address again every few hours, so a kickoff that moves, moves in the fan's
   calendar. The address holds the clubs and competitions to include and the country whose channels to name; nothing
   about the fan, and nothing is stored. When the data source is in trouble it says "try later" and calendar apps keep
   the copy they have: a hole must never erase someone's games. */

import { isCountry, planCalendar } from './_app.js'
import { pick, rowsOf } from './_games.js'
import { admit } from './_guard.js'
import { ask, hasKey, isKept, runningLow } from './_source.js'
import { listings } from './_tv.js'

/* Google fetches for all of its users from a few addresses, so one "visitor" may be very many fans. */
const LIMITS = { perMinute: 600, perHour: 12_000, perDay: 150_000 }
const IDS = /^\d{1,9}(,\d{1,9}){0,59}$/
export const MAX_FOLLOWS = 60

const HOUR = 3600
const EVERY_HOURS = 3
const DAYS_BACK = 7
/* A developer's computer borrows the live site, which answers for thirty games at most. */
const ahead = (most) => (process.env.APIFOOTBALL_UPSTREAM ? '30' : most)

/** What the source must be asked: the days around now, shared by every fan, and the season ahead of each club. */
export function questions(teams, leagues, now = Date.now()) {
  const days = Array.from({ length: DAYS_BACK + 2 }, (_, i) => new Date(now + (i - DAYS_BACK) * 86_400_000).toISOString().slice(0, 10))
  return [
    ...teams.map((team) => ({ query: new URLSearchParams({ team, next: ahead('50') }), keep: EVERY_HOURS * HOUR })),
    ...leagues.map((league) => ({ query: new URLSearchParams({ league, next: ahead('99') }), keep: EVERY_HOURS * HOUR })),
    // Last, so that where the two disagree about a game the fresher daily list has the final word.
    ...days.map((date) => ({ query: new URLSearchParams({ date }), cut: true })),
  ]
}

/* Calendars must never use up what the app itself needs: at most this many new questions a minute, all fans together. */
const NEW_PER_MINUTE = 200
let spent = { minute: 0, count: 0 }
function mayAsk(count, now = Date.now()) {
  const minute = Math.floor(now / 60_000)
  if (spent.minute !== minute) spent = { minute, count: 0 }
  if (spent.count > 0 && spent.count + count > NEW_PER_MINUTE) return false
  spent.count += count
  return true
}

const siteOf = (req) => {
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || 'pitchside-multibrands1.vercel.app')
  return `${/^(localhost|127\.0\.0\.1)/.test(host) ? 'http' : 'https'}://${host}`
}

export default async function handler(req, res) {
  if (!admit(req, res, 'calendar', LIMITS)) return
  const refuse = (status, error, retry) => {
    res.setHeader('cache-control', 'no-store')
    if (retry) res.setHeader('retry-after', String(retry))
    res.status(status).json({ error })
  }
  const query = new URL(req.url, 'http://localhost').searchParams
  const given = (name) => query.get(name) || ''
  const country = given('country') || 'us'
  if ((!given('teams') && !given('leagues')) || !['teams', 'leagues'].every((n) => !given(n) || IDS.test(given(n))) || !isCountry(country)) {
    return refuse(400, 'teams or leagues are required')
  }
  const list = (name) => [...new Set(given(name).split(',').filter(Boolean))]
  const teams = list('teams')
  const leagues = list('leagues')
  if (teams.length + leagues.length > MAX_FOLLOWS) return refuse(400, `At most ${MAX_FOLLOWS} clubs and competitions`)
  if (!hasKey()) return refuse(503, 'Football data key not configured', HOUR)

  const asked = questions(teams, leagues)
  const fresh = asked.filter((q) => !isKept('fixtures', q.query)).length
  if (fresh && (runningLow() || !mayAsk(fresh))) return refuse(503, 'Busy. Calendars try again by themselves.', 600)

  const answers = await Promise.allSettled(asked.map((q) => ask('fixtures', q.query, q.keep)))
  if (answers.some((a) => a.status !== 'fulfilled' || !a.value.clean)) return refuse(503, 'The data source did not answer in full', 600)
  const [clubSet, leagueSet] = [new Set(teams.map(Number)), new Set(leagues.map(Number))]
  const rows = answers.flatMap((a, i) => (asked[i].cut ? pick(rowsOf(a.value), clubSet, leagueSet) : rowsOf(a.value)))

  const plan = planCalendar(rows, teams, country)
  const found = {}
  let holes = 0
  await Promise.all(
    plan.listings.map(async ({ slug, day }) => {
      try {
        found[`${slug}|${day}`] = await listings(slug, day)
      } catch {
        holes += 1 // that day falls back to the competition's usual home, and is asked for again soon
      }
    }),
  )
  res.setHeader('content-type', 'text/calendar; charset=utf-8')
  res.setHeader('content-disposition', 'inline; filename="pitchside.ics"')
  res.setHeader('cache-control', holes ? 's-maxage=300' : `s-maxage=${HOUR}, stale-while-revalidate=${12 * HOUR}`)
  res.status(200).send(plan.write(found, siteOf(req), EVERY_HOURS))
}
