/* Pitchside → API-Football proxy (Vercel serverless function).
   vercel.json rewrites /api/football/<path> to this function as ?path=<path>.
     /api/football/fixtures?live=all          → https://v3.football.api-sports.io/fixtures?live=all
     /api/football/fixtures/lineups?fixture=1 → .../fixtures/lineups?fixture=1
   It answers only the questions the app itself asks (see SHAPES in _source.js). */

import { admit } from './_guard.js'
import { ask, cacheHeader, hasKey, isAppQuestion, mustSave, SHAPES } from './_source.js'

const LIMITS = { perMinute: 240, perHour: 1500, perDay: 6000 }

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

export default async function handler(req, res) {
  if (!admit(req, res, 'football', LIMITS)) return
  const query = new URL(req.url, 'http://localhost').searchParams
  const path = (query.get('path') || '').replace(/^\/+|\/+$/g, '')
  query.delete('path')
  const refuse = (status, error) => {
    res.setHeader('cache-control', 'no-store')
    res.status(status).json({ error })
  }
  if (!Object.hasOwn(SHAPES, path)) return refuse(404, 'Endpoint not allowed')
  if (!isAppQuestion(path, query)) return refuse(400, 'Question not allowed')
  if (!hasKey()) return refuse(503, 'Football data key not configured')
  if (mustSave(path)) {
    res.setHeader('retry-after', '3600')
    return refuse(429, 'Busy today. Games and scores still work.')
  }
  try {
    const reply = await ask(path, query)
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', reply.clean ? cacheHeader(path, query) : 'no-store')
    res.status(reply.status)
    res.send(path === 'status' ? JSON.stringify(publicStatus(reply.clean ? reply.body : '')) : reply.body)
  } catch (error) {
    refuse(502, error instanceof Error ? error.message : 'Upstream failed')
  }
}
