/* Pitchside → one fan's games for a stretch of days, cut out of shared daily lists (Vercel serverless function).
     /api/week?from=2026-12-14&to=2026-12-29&teams=529,541&leagues=39
   Every fan needs the same few lists ("all of the world's games on December 26"), so a thousand fans cost the
   data plan no more than one. The lists stay in this function's memory; each fan gets only their own games.
   Days are UTC calendar days, the way the data source files them. */

import { admit } from './_guard.js'
import { ask, daysFromNow, hasKey } from './_source.js'

const LIMITS = { perMinute: 90, perHour: 900, perDay: 5000 }
const DAY = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const IDS = /^\d{1,9}(,\d{1,9}){0,99}$/
export const MAX_DAYS = 20

/** Every calendar day from `from` to `to`, both included. Empty when the range makes no sense. */
export function daysBetween(from, to) {
  const a = Date.parse(`${from}T00:00:00Z`)
  const b = Date.parse(`${to}T00:00:00Z`)
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return []
  const days = []
  for (let t = a; t <= b && days.length <= MAX_DAYS; t += 86_400_000) days.push(new Date(t).toISOString().slice(0, 10))
  return days
}

/** Only the fields the app reads, in the source's own shape. */
export function trim(row) {
  const f = row?.fixture ?? {}
  const side = (t) => ({ id: t?.id, name: t?.name, logo: t?.logo })
  return {
    fixture: { id: f.id, date: f.date, venue: { name: f.venue?.name ?? null }, status: { short: f.status?.short, elapsed: f.status?.elapsed ?? null, extra: f.status?.extra ?? null } },
    league: { id: row?.league?.id, name: row?.league?.name, country: row?.league?.country, season: row?.league?.season, round: row?.league?.round },
    teams: { home: side(row?.teams?.home), away: side(row?.teams?.away) },
    goals: { home: row?.goals?.home ?? null, away: row?.goals?.away ?? null },
  }
}

// The daily list is read once per copy, not once per fan.
const read = new WeakMap()
function rowsOf(reply) {
  let rows = read.get(reply)
  if (!rows) {
    rows = (JSON.parse(reply.body).response ?? []).filter((r) => r?.fixture?.id && r.league?.id && r.teams?.home?.id && r.teams?.away?.id).map(trim)
    read.set(reply, rows)
  }
  return rows
}

/** The games of `rows` that involve one of the clubs or belong to one of the competitions. */
export function pick(rows, teams, leagues) {
  return rows.filter((r) => leagues.has(r.league.id) || teams.has(r.teams.home.id) || teams.has(r.teams.away.id))
}

export default async function handler(req, res) {
  if (!admit(req, res, 'week', LIMITS)) return
  const refuse = (status, error) => {
    res.setHeader('cache-control', 'no-store')
    res.status(status).json({ error })
  }
  const query = new URL(req.url, 'http://localhost').searchParams
  const from = query.get('from') || ''
  const to = query.get('to') || ''
  const teams = query.get('teams') || ''
  const leagues = query.get('leagues') || ''
  const days = DAY.test(from) && DAY.test(to) ? daysBetween(from, to) : []
  const near = days.length > 0 && Math.abs(daysFromNow(from)) <= 40 && Math.abs(daysFromNow(to)) <= 40
  if (!near || days.length > MAX_DAYS || (!teams && !leagues) || (teams && !IDS.test(teams)) || (leagues && !IDS.test(leagues))) {
    return refuse(400, 'from, to, and teams or leagues are required')
  }
  if (!hasKey()) return refuse(503, 'Football data key not configured')

  const wantedTeams = new Set(teams.split(',').filter(Boolean).map(Number))
  const wantedLeagues = new Set(leagues.split(',').filter(Boolean).map(Number))
  const lists = await Promise.allSettled(days.map((date) => ask('fixtures', new URLSearchParams({ date }))))
  const games = new Map()
  const missing = []
  let problem = ''
  lists.forEach((result, i) => {
    if (result.status !== 'fulfilled' || !result.value.clean) {
      missing.push(days[i])
      if (result.status === 'fulfilled') problem = result.value.body.slice(0, 300)
      return
    }
    for (const row of pick(rowsOf(result.value), wantedTeams, wantedLeagues)) games.set(row.fixture.id, row)
  })
  // Nothing at all came back: say so, so the app keeps what it saved instead of showing an empty week.
  if (missing.length === days.length) return refuse(502, /limit|rate/i.test(problem) ? 'The data source is busy' : 'The data source did not answer')

  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', missing.length ? 'no-store' : 's-maxage=30')
  res.status(200).json({ errors: [], missing, results: games.size, response: [...games.values()] })
}
