/* Pitchside → which season each competition is in right now (Vercel serverless function).
     /api/seasons → { "seasons": { "39": 2026, "254": 2027, … }, "twoYears": ["39", …] }
   The data source names a season by a year, and each competition turns the page on its own date. Asking here,
   once a day, replaces years typed into the app that go stale (MLS alone changes every February). */

import { admit } from './_guard.js'
import { ask, hasKey } from './_source.js'

const LIMITS = { perMinute: 30, perHour: 200, perDay: 1000 }

/** The year that names each competition's current season, and which of them run across the new year (2026-27). */
export function currentSeasons(leagues) {
  const out = {}
  const twoYears = []
  for (const entry of leagues ?? []) {
    const id = entry?.league?.id
    const seasons = entry?.seasons ?? []
    const now = seasons.find((s) => s?.current) ?? seasons[seasons.length - 1]
    if (!id || !Number.isInteger(now?.year)) continue
    out[id] = now.year
    // Judged on the last few seasons, because the current one may have no end date worth trusting yet.
    if (seasons.slice(-3).some((s) => Number(String(s?.start).slice(0, 4)) === s?.year && Number(String(s?.end).slice(0, 4)) === s?.year + 1)) twoYears.push(String(id))
  }
  return { seasons: out, twoYears }
}

export default async function handler(req, res) {
  if (!admit(req, res, 'seasons', LIMITS)) return
  const refuse = (status, error) => {
    res.setHeader('cache-control', 'no-store')
    res.status(status).json({ error })
  }
  if (!hasKey()) return refuse(503, 'Football data key not configured')
  try {
    const reply = await ask('leagues', new URLSearchParams())
    if (!reply.clean) return refuse(502, 'The data source did not answer')
    const answer = currentSeasons(JSON.parse(reply.body).response)
    res.setHeader('content-type', 'application/json; charset=utf-8')
    res.setHeader('cache-control', 's-maxage=21600, stale-while-revalidate=86400')
    res.status(200).json(answer)
  } catch (error) {
    refuse(502, error instanceof Error ? error.message : 'The data source did not answer')
  }
}
