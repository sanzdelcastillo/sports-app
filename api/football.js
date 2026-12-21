/* Pitchside → API-Football proxy (Vercel serverless function).
   The key lives here as APIFOOTBALL_KEY and never reaches the browser.
   vercel.json rewrites /api/football/<path> to this function as ?path=<path>.
     /api/football/fixtures?live=all        → https://v3.football.api-sports.io/fixtures?live=all
     /api/football/fixtures/lineups?fixture=1 → .../fixtures/lineups?fixture=1 */

const UPSTREAM = 'https://v3.football.api-sports.io'

// Only what the app uses; the key must not become a general relay.
const ALLOW = new Set(['status', 'fixtures', 'fixtures/lineups', 'fixtures/events', 'fixtures/statistics', 'standings', 'teams', 'leagues', 'players', 'players/profiles', 'players/squads', 'players/teams', 'players/seasons', 'trophies', 'injuries'])

/** Edge cache per endpoint. Live data stays short; catalogues sit for a day. */
function cacheFor(path, query) {
  if (path === 'fixtures' && query.has('live')) return 's-maxage=30, stale-while-revalidate=60'
  if (path === 'fixtures') return 's-maxage=120, stale-while-revalidate=600'
  if (path === 'fixtures/lineups') return 's-maxage=120, stale-while-revalidate=600'
  if (path === 'fixtures/events' || path === 'fixtures/statistics') return 's-maxage=60, stale-while-revalidate=300'
  if (path === 'standings') return 's-maxage=600, stale-while-revalidate=3600'
  if (path === 'teams' || path === 'leagues') return 's-maxage=86400, stale-while-revalidate=604800'
  if (path === 'players') return 's-maxage=21600, stale-while-revalidate=86400'
  if (path === 'players/profiles' || path === 'players/squads' || path === 'players/teams' || path === 'players/seasons' || path === 'trophies') return 's-maxage=86400, stale-while-revalidate=604800'
  if (path === 'injuries') return 's-maxage=3600, stale-while-revalidate=21600'
  return 's-maxage=60'
}

/**
 * Only Pitchside's own pages and apps may spend the data key. A browser on another website sends its
 * Origin; anything that isn't this site, the phone apps (capacitor://localhost) or local development is refused.
 * Requests with no Origin (same-site page loads, server checks) pass. This protects the daily request
 * allowance from other websites; it is not a login.
 */
function originAllowed(req) {
  const origin = req.headers?.origin
  if (!origin) return true
  try {
    const host = new URL(origin).host
    if (host === req.headers?.host) return true
    if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) return true
    if (/^pitchside[a-z0-9-]*\.vercel\.app$/.test(host)) return true
    const extra = (process.env.PITCHSIDE_ORIGINS || '').split(',').map((h) => h.trim()).filter(Boolean)
    return extra.includes(host)
  } catch {
    return false
  }
}

/**
 * The provider's account page names the account's owner. Pass on only whether the data plan is alive,
 * which is all an outage check needs; the name, email address and usage never leave the server.
 */
export function publicStatus(body) {
  let plan = {}
  try {
    plan = JSON.parse(body)?.response?.subscription ?? {}
  } catch {
    /* not JSON: report no plan */
  }
  return { get: 'status', errors: [], response: { subscription: { plan: plan.plan ?? null, active: plan.active === true, end: plan.end ?? null } } }
}

/** API-Football reports plan and limit problems as HTTP 200 with a filled "errors" field near the top of the body. */
function bodyIsClean(body) {
  return /"errors"\s*:\s*(\[\s*\]|\{\s*\})/.test(body.slice(0, 4000))
}

export default async function handler(req, res) {
  res.setHeader('access-control-allow-origin', '*')
  res.setHeader('access-control-allow-methods', 'GET, OPTIONS')
  res.setHeader('access-control-allow-headers', 'content-type')
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'GET only' })
    return
  }
  if (!originAllowed(req)) {
    res.setHeader('cache-control', 'no-store')
    res.status(403).json({ error: 'Not allowed from this site' })
    return
  }
  const query = new URL(req.url, 'http://localhost').searchParams
  const path = (query.get('path') || '').replace(/^\/+|\/+$/g, '')
  query.delete('path')
  if (!ALLOW.has(path)) {
    res.status(404).json({ error: 'Endpoint not allowed' })
    return
  }
  const key = process.env.APIFOOTBALL_KEY
  if (!key) {
    res.status(503).json({ error: 'Football data key not configured' })
    return
  }
  const qs = query.toString()
  try {
    const r = await fetch(`${UPSTREAM}/${path}${qs ? `?${qs}` : ''}`, { headers: { 'x-apisports-key': key, accept: 'application/json' } })
    const body = await r.text()
    // Never keep an error reply: a lapsed plan or a rate limit must clear the moment the source recovers.
    const clean = r.ok && bodyIsClean(body)
    if (r.ok && !clean) console.error(`[football] source error on ${path}: ${body.slice(0, 300)}`)
    res.status(r.status)
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', clean ? cacheFor(path, query) : 'no-store')
    res.send(path === 'status' ? JSON.stringify(publicStatus(clean ? body : '')) : body)
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : 'Upstream failed' })
  }
}
