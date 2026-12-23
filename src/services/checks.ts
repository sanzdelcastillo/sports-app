/** How the weekly tests of our channels went: scripts/channel-test.ts, by way of /api/broadcasts?about=checks. */
import type { Country } from '../data/rights'
import type { LeagueId } from '../domain/types'
import { askServer } from '../lib/ask'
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
    const { body } = await askServer<{ tests?: ChannelTest[] }>(`${API_ORIGIN}/api/broadcasts?about=checks`)
    const last = body?.tests?.[0]
    return last?.asked ? last : null
  } catch {
    return null
  }
}
