import { getLeague, isWomensLeague, leagueIdFromFollow } from '../data/leagues'
import { getTeam } from '../data/teams'
import type { Team } from '../domain/types'
import { readJson, writeJson } from '../lib/storage'
import { foldText } from '../lib/text'
import { language } from '../lib/words'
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
  /** The publisher ran it in its women's section. */
  womens?: boolean
}

interface NewsPayload {
  items: Headline[]
  /** Whose headlines these are. */
  sources?: string[]
  fetchedAt: string
  /** Shape of the saved copy: 2 = headlines carry pictures. An older copy is fetched again straight away. */
  v?: number
}

const SHAPE = 2

/** Each language has papers of its own. */
const keyOf = () => (language() === 'es' ? 'sfp.news.es.v1' : 'sfp.news.v1')
const TTL_MS = 15 * 60 * 1000

export async function fetchHeadlines(force = false): Promise<NewsPayload> {
  const key = keyOf()
  const cached = readJson<NewsPayload | null>(key, null)
  if (!force && cached && cached.v === SHAPE && Date.now() - new Date(cached.fetchedAt).getTime() < TTL_MS) return cached
  const res = await fetch(`${API_ORIGIN}/api/news${language() === 'es' ? '?lang=es' : ''}`)
  if (!res.ok) {
    if (cached) return cached
    throw new Error(`News ${res.status}`)
  }
  const raw = (await res.json()) as NewsPayload
  // The feeds sometimes carry the same story twice (home page and section page).
  const seen = new Set<string>()
  const items = (raw.items ?? []).filter((h) => {
    const words = foldText(h.title).replace(/[^a-z0-9]+/g, ' ').trim()
    if (seen.has(words)) return false
    seen.add(words)
    return true
  })
  const data = { ...raw, items, v: SHAPE }
  writeJson(key, data)
  return data
}

/** Something a fan follows, as the press would write it. */
export interface Interest {
  words: string[]
  /** A women's side or competition, a men's one, or (left out) either: a player, say. */
  women?: boolean
}

/** What headlines call these clubs besides their full names. Ids are the data source's. */
const PRESS_NAMES: Record<string, string[]> = {
  '33': ['Man Utd', 'Man United'],
  '50': ['Man City'],
  '47': ['Spurs', 'Tottenham'],
  '66': ['Villa'],
  '52': ['Palace'],
  '65': ['Forest'],
  '34': ['Newcastle'],
  '48': ['West Ham'],
  '39': ['Wolves'],
  '63': ['Leeds'],
  '64': ['Hull'],
  '57': ['Ipswich'],
  '51': ['Brighton'],
  '1346': ['Coventry'],
  '62': ['Sheffield Utd', 'Sheff Utd'],
  '60': ['West Brom'],
  '72': ['QPR'],
  '85': ['PSG', 'Paris St-Germain', 'Paris Saint-Germain'],
  '505': ['Inter'],
  '530': ['Atletico'],
  '157': ['Bayern'],
  '165': ['Dortmund'],
  '168': ['Leverkusen'],
  '496': ['Juve'],
  '529': ['Barca'],
  '2384': ['USMNT', 'United States'],
  '1718': ['USWNT', 'United States', 'USA'],
  '1721': ['Lionesses', 'England'],
}
/** First words too common to stand for one club ("Real", "Atlético"). */
const SHARED_FIRST = new Set(['Real', 'Inter', 'Atlético', 'Atletico', 'Manchester', 'Paris', 'Borussia', 'Bayer', 'Sporting', 'Athletic', 'Deportivo', 'Racing', 'Santos', 'Club', 'United', 'North', 'South', 'Union', 'Orlando', 'Portland', 'Seattle', 'Houston', 'Chicago', 'Kansas', 'Washington', 'Angel', 'Crystal', 'Aston', 'Nottingham', 'Queens', 'London', 'Vancouver', 'Toronto', 'Minnesota', 'Philadelphia', 'Colorado', 'Columbus', 'Charlotte', 'Austin', 'Nashville', 'Dallas', 'Denver', 'Boston'])

function namesOf(team: Team): string[] {
  const plain = team.name.replace(/ (Women|Femenil)$/, '')
  const first = plain.split(' ')[0]
  return [plain, ...(PRESS_NAMES[team.providerId] ?? []), ...(first.length >= 5 && !SHARED_FIRST.has(first) ? [first] : [])]
}

/** Everything the fan follows, as words to look for in a headline. */
export function followInterests(follows: string[], players: { name: string; fullName?: string }[] = []): Interest[] {
  const out: Interest[] = players.map((p) => ({ words: playerWords(p) }))
  for (const id of follows) {
    const league = leagueIdFromFollow(id)
    if (league) {
      const l = getLeague(league)
      out.push({ words: [l.name.split(' · ')[0], l.shortName], women: isWomensLeague(league) })
      continue
    }
    const team = getTeam(id)
    if (team) out.push({ words: namesOf(team), women: Boolean(team.women) })
  }
  return out
}

/** Surnames shared by so many players that one alone says nothing. */
const SHARED_SURNAMES = new Set(
  'silva santos garcia martinez rodriguez hernandez fernandez gonzalez gomez lopez sanchez perez torres ramos costa pereira oliveira souza sousa ferreira almeida johnson williams jones smith wilson taylor brown white young king moore scott murphy henderson junior jesus james davies evans thomas roberts walker wright green hall allen adams nelson carter mitchell phillips campbell parker edwards stewart morris rogers reed cook morgan bell bailey cooper richardson cox howard ward long day play home away goal'.split(' '),
)

/** How headlines name a player: in full, or by surname when that points at one person ("Messi", "Saka"). */
export function playerWords(p: { name: string; fullName?: string }): string[] {
  const parts = p.name.replace(/\./g, '').split(/\s+/).filter(Boolean)
  const surname = parts[parts.length - 1] ?? ''
  const alone = surname.length >= 4 && !SHARED_SURNAMES.has(foldText(surname))
  return [...new Set([...(p.fullName ? [p.fullName] : []), ...(parts.length > 1 && parts[0].length > 2 ? [p.name] : []), ...(alone ? [surname] : [])])]
}

const WOMENS_STORY = /\b(women|womens|women's|wsl|nwsl|uswnt|uwcl|lionesses|femen[ií]|liga f|girls)\b/i

/** True for a story about the women's game: the publisher says so, or the headline does. */
export function isWomensStory(h: Headline): boolean {
  return h.womens || WOMENS_STORY.test(h.title.replace(/’/g, "'")) || /\/womens?[-/]/i.test(h.link)
}

/** Accents off, capitals kept: "Palace" the club is not "palace" the building. */
const flat = (text: string) => text.normalize('NFD').replace(/\p{Mn}/gu, '').replace(/’/g, "'").replace(/[øØ]/g, (c) => (c === 'ø' ? 'o' : 'O')).replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/ß/g, 'ss')

function mentions(title: string, words: string[]): boolean {
  const t = flat(title)
  return words.some((w) => {
    const k = flat(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    return k.length > 1 && new RegExp(`(^|[^A-Za-z0-9])${k}(?![A-Za-z0-9])`).test(t)
  })
}

/** Whole words only ("Inter" is not in "international"), and women's stories only for fans who follow a women's side. */
export function isForYou(h: Headline, interests: Interest[]): boolean {
  const womens = isWomensStory(h)
  return interests.some((i) => (i.women === undefined || i.women === womens) && mentions(h.title, i.words))
}

/** Would this headline give away the result of a game one of these clubs has just played? */
export function mentionsClub(h: Headline, clubs: Team[]): boolean {
  return clubs.some((c) => mentions(h.title, namesOf(c)))
}
