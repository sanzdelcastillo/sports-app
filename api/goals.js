/* Pitchside → goal alerts for iPhones (Vercel serverless function).
     GET  /api/goals                 { on }: whether this server can send them. The app shows its switches only then.
     POST /api/goals                 { token, clubs, games, quiet, kinds, … }: what one phone wants, in place of its last wish
     POST /api/goals                 { token, forget: true }: forget this phone
     POST /api/goals                 { lock: { token, game, … } }: keep this game right on a lock screen; { lock: { …, end: true } } stops
     GET  /api/goals?about=watch     one minute of looking, started by Vercel every minute, with its secret
   They are off until the settings of _shelf.js and _push.js are there, and vercel.json starts the watch. How to switch
   them on is in README.md. */

import { timingSafeEqual } from 'node:crypto'
import { admit } from './_guard.js'
import { forget, lockOf, remember, showOnLock, takeOffLock, wishOf } from './_phones.js'
import { hasPush, push } from './_push.js'
import { hasShelf, redis } from './_shelf.js'
import { ask, hasKey } from './_source.js'
import { listings } from './_tv.js'
import { watch } from './_watch.js'

const LIMITS = { perMinute: 30, perHour: 200, perDay: 1000 }

export const isOn = () => hasShelf() && hasPush() && Boolean(process.env.CRON_SECRET)

/** Vercel shows this secret when it starts the watch. */
function isVercel(req) {
  const [given, secret] = [req.headers?.authorization ?? '', `Bearer ${process.env.CRON_SECRET}`].map((s) => Buffer.from(s))
  return given.length === secret.length && timingSafeEqual(given, secret)
}

/** Rows from the data source, or null when it did not answer in full. A live list is never older than ten seconds. */
async function source(path, query) {
  try {
    const reply = await ask(path, new URLSearchParams(query))
    return reply.clean ? (JSON.parse(reply.body).response ?? []) : null
  } catch {
    return null
  }
}

export default async function handler(req, res) {
  if (!admit(req, res, 'goals', LIMITS, ['GET', 'POST'])) return
  const answer = (status, body, keep = 'no-store') => {
    res.setHeader('cache-control', keep)
    res.status(status).json(body)
  }
  const on = isOn()
  if (req.method === 'GET') {
    if (new URL(req.url, 'http://localhost').searchParams.get('about') !== 'watch') return answer(200, { on }, 's-maxage=300')
    if (!on || !hasKey()) return answer(503, { error: 'Goal alerts are not switched on' })
    if (!isVercel(req)) return answer(403, { error: 'Not allowed' })
    const tally = await watch({ redis, source, listings: ({ slug, day }, country) => listings(slug, day, country), send: push })
    return answer(200, tally)
  }

  if (!on) return answer(503, { error: 'Goal alerts are not switched on' })
  let body
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  } catch {
    body = null
  }
  try {
    if (body?.lock) {
      const lock = lockOf(body.lock)
      if (!lock) return answer(400, { error: 'token and game are required' })
      if (body.lock.end === true) await takeOffLock(redis, lock)
      else await showOnLock(redis, lock)
      return answer(200, { ok: true })
    }
    const wish = wishOf(body)
    if (!wish) return answer(400, { error: 'token is required' })
    if (body.forget === true || !wish.kinds.length || !(wish.clubs.length || wish.games.length)) await forget(redis, wish.token)
    else await remember(redis, wish)
    answer(200, { ok: true })
  } catch (error) {
    console.error(`[goals] ${error instanceof Error ? error.message : error}`)
    answer(502, { error: 'Try again in a moment' })
  }
}
