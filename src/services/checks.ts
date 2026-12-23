/** How the weekly tests of our channels went: scripts/channel-test.ts, by way of /api/broadcasts?about=checks. */
import type { Country } from '../data/rights'
import type { LeagueId } from '../domain/types'
import { API_ORIGIN } from '../lib/site'

export interface ChannelTest {
  at: string
  asked: number
  right: number
  by: { by: string; country: Country; league: LeagueId; asked: number; right: number }[]
}

/** The last test, or nothing when it cannot be read. */
export async function lastChannelTest(): Promise<ChannelTest | null> {
  try {
    const r = await fetch(`${API_ORIGIN}/api/broadcasts?about=checks`, { headers: { accept: 'application/json' } })
    if (!r.ok) return null
    const { tests } = (await r.json()) as { tests?: ChannelTest[] }
    const last = tests?.[0]
    return last?.asked ? last : null
  } catch {
    return null
  }
}
