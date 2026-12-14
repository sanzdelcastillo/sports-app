import { getLeague, leagueIdFromFollow } from '../data/leagues'
import { getTeam } from '../data/teams'
import type { LeagueId } from '../domain/types'
import { readJson, writeJson } from '../lib/storage'
import { foldText } from '../lib/text'
import { API_ORIGIN } from './apiFootball'

export interface Headline {
  title: string
  link: string
  source: string
  publishedAt: string | null
  /** The publisher's picture for the story, sized for a list row. Loaded from the publisher, never stored by us. */
  image?: string | null
  /** The same picture, wide enough for the top story. */
  imageLarge?: string | null
}

interface NewsPayload {
  items: Headline[]
  fetchedAt: string
  /** Shape of the saved copy: 2 = headlines carry pictures. An older copy is fetched again straight away. */
  v?: number
}

const SHAPE = 2

const KEY = 'sfp.news.v1'
const TTL_MS = 15 * 60 * 1000

export async function fetchHeadlines(force = false): Promise<NewsPayload> {
  const cached = readJson<NewsPayload | null>(KEY, null)
  if (!force && cached && cached.v === SHAPE && Date.now() - new Date(cached.fetchedAt).getTime() < TTL_MS) return cached
  const res = await fetch(`${API_ORIGIN}/api/news`)
  if (!res.ok) {
    if (cached) return cached
    throw new Error(`News ${res.status}`)
  }
  const raw = (await res.json()) as NewsPayload
  // The feeds sometimes carry the same story twice (home page and section page).
  const seen = new Set<string>()
  const items = (raw.items ?? []).filter((h) => {
    const key = foldText(h.title).replace(/[^a-z0-9]+/g, ' ').trim()
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  const data = { ...raw, items, v: SHAPE }
  writeJson(KEY, data)
  return data
}

/** Words that mark a headline as being about something the user follows (clubs, competitions, players). */
export function followKeywords(follows: string[], players: { name: string; fullName?: string }[] = []): string[] {
  const words: string[] = []
  for (const p of players) {
    if (p.fullName) words.push(p.fullName)
    const parts = p.name.replace(/\./g, '').split(/\s+/).filter(Boolean)
    const surname = parts[parts.length - 1]
    if (surname && surname.length >= 6) words.push(surname)
  }
  for (const id of follows) {
    const league = leagueIdFromFollow(id)
    if (league) {
      const l = getLeague(league as LeagueId)
      words.push(l.name, l.shortName)
      continue
    }
    const t = getTeam(id)
    if (!t) continue
    words.push(t.name)
    // Common short forms the press uses
    const first = t.name.split(' ')[0]
    if (first.length >= 5 && !['Real', 'Inter', 'Atlético', 'Manchester', 'Paris', 'Borussia', 'Bayer', 'Sporting', 'Athletic', 'Deportivo'].includes(first)) words.push(first)
    if (t.name === 'Manchester United') words.push('Man Utd', 'Man United')
    if (t.name === 'Manchester City') words.push('Man City')
    if (t.name === 'Tottenham Hotspur') words.push('Spurs', 'Tottenham')
    if (t.name === 'Paris Saint-Germain') words.push('PSG')
    if (t.name === 'Inter Milan') words.push('Inter')
    if (t.name === 'Atlético Madrid') words.push('Atletico')
    if (t.name === 'Bayern Munich') words.push('Bayern')
    if (t.name === 'Borussia Dortmund') words.push('Dortmund')
  }
  return [...new Set(words.map((w) => foldText(w)))]
}

export function isForYou(h: Headline, keywords: string[]): boolean {
  const t = foldText(h.title)
  return keywords.some((k) => t.includes(foldText(k)))
}
