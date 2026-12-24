/* One fan's games for the long run, for addresses that phones and calendars read by themselves, again and again.
   The question holds the clubs and competitions to include, the country whose channels to name, the commentary to put
   first and the language to answer in; nothing about the fan, and nothing is stored. When the data source is in trouble
   the answer is "try later", never half a list: a hole would erase someone's games. */

import { isCountry, isVoice, languageOf } from './_app.js'
import { pick, rowsOf } from './_games.js'
import { ask, hasKey, isKept, runningLow } from './_source.js'
import { listings } from './_tv.js'

const IDS = /^\d{1,9}(,\d{1,9}){0,59}$/
export const MAX_FOLLOWS = 60
const HOUR = 3600
/** How long the season ahead of a club is reused before it is asked for again. */
const SEASON_HOURS = 3
/* A developer's computer borrows the live site, which answers for thirty games at most. */
const ahead = (most) => (process.env.APIFOOTBALL_UPSTREAM ? '30' : most)

/** What the source must be asked: the season ahead of each club and competition, then the days around now, which every fan shares. */
export function questions(teams, leagues, { back = 7, now = Date.now() } = {}) {
  const days = Array.from({ length: back + 2 }, (_, i) => new Date(now + (i - back) * 86_400_000).toISOString().slice(0, 10))
  return [
    ...teams.map((team) => ({ query: new URLSearchParams({ team, next: ahead('50') }), keep: SEASON_HOURS * HOUR })),
    ...leagues.map((league) => ({ query: new URLSearchParams({ league, next: ahead('99') }), keep: SEASON_HOURS * HOUR })),
    // Last, so that where the two disagree about a game the fresher daily list has the final word.
    ...days.map((date) => ({ query: new URLSearchParams({ date }), cut: true })),
  ]
}

/* These readers must never use up what the app itself needs: at most this many new questions a minute, all together. */
const NEW_PER_MINUTE = 200
let spent = { minute: 0, count: 0 }
function mayAsk(count, now = Date.now()) {
  const minute = Math.floor(now / 60_000)
  if (spent.minute !== minute) spent = { minute, count: 0 }
  if (spent.count > 0 && spent.count + count > NEW_PER_MINUTE) return false
  spent.count += count
  return true
}

/** The fan's games as the source's own rows, or null when the reply has already been sent. */
export async function fanGames(req, res, { back }) {
  const refuse = (status, error, retry) => {
    res.setHeader('cache-control', 'no-store')
    if (retry) res.setHeader('retry-after', String(retry))
    res.status(status).json({ error })
    return null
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

  const asked = questions(teams, leagues, { back })
  const fresh = asked.filter((q) => !isKept('fixtures', q.query)).length
  if (fresh && (runningLow() || !mayAsk(fresh))) return refuse(503, 'Busy. Try again in a few minutes.', 600)

  const answers = await Promise.allSettled(asked.map((q) => ask('fixtures', q.query, q.keep)))
  if (answers.some((a) => a.status !== 'fulfilled' || !a.value.clean)) return refuse(503, 'The data source did not answer in full', 600)
  const [clubSet, leagueSet] = [new Set(teams.map(Number)), new Set(leagues.map(Number))]
  const rows = answers.flatMap((a, i) => (asked[i].cut ? pick(rowsOf(a.value), clubSet, leagueSet) : rowsOf(a.value)))
  return { rows, teams, leagues, country, language: languageOf(given('lang')), voice: isVoice(given('voice')) ? given('voice') : null }
}

/** The channel listings of these league-days. A day the feed does not answer for counts as a hole. */
export async function channelsFor(days, country = 'us') {
  const found = {}
  let holes = 0
  await Promise.all(
    days.map(async ({ slug, day }) => {
      try {
        found[`${slug}|${day}`] = await listings(slug, day, country)
      } catch {
        holes += 1 // that day falls back to the competition's usual home, and is asked for again soon
      }
    }),
  )
  return { found, holes }
}

/** This site's own address, for links back to it. */
export function siteOf(req) {
  const host = String(req.headers?.['x-forwarded-host'] || req.headers?.host || 'pitchside-multibrands1.vercel.app')
  return `${/^(localhost|127\.0\.0\.1)/.test(host) ? 'http' : 'https'}://${host}`
}
