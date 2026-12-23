/* Pitchside → the kickoff alerts a fan's phone should have, two weeks ahead (Vercel serverless function).
     /api/kickoffs?teams=33,541&leagues=2&country=us (and &lang=es for Spanish, &voice=es for Spanish commentary first)
   The iPhone app reads this by itself while it is closed (ios/App/App/KickoffRefresh.swift), so a game that moves
   rings at its new time. */

import { planKickoffs } from './_app.js'
import { channelsFor, fanGames } from './_fan.js'
import { admit } from './_guard.js'

const LIMITS = { perMinute: 60, perHour: 600, perDay: 3000 }

export default async function handler(req, res) {
  if (!admit(req, res, 'kickoffs', LIMITS)) return
  const fan = await fanGames(req, res, { back: 1 })
  if (!fan) return
  const plan = planKickoffs(fan.rows, fan.teams, fan)
  const { found, holes } = await channelsFor(plan.listings, fan.country)
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', holes ? 's-maxage=120' : 's-maxage=600, stale-while-revalidate=1800')
  res.status(200).json({ at: new Date().toISOString(), ...plan.write(found) })
}
