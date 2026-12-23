/* Reads the schedules in which broadcasters say themselves where each of their games is, and writes them in one form.
     node scripts/read-schedules.mjs [folder]      writes schedules.json there; keeps what it had for a page that fails
   .github/workflows/channels.yml runs it twice a day and leaves the result on the branch "channels", where the live
   server reads it (api/_schedules.js). When that robot is late the live server reads the pages with it, by itself.
   Only pages whose robots.txt lets anyone read them, a few times a day, and never one right after the other.
   What it takes are facts about games: who plays, when, and on which channel. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const AGENT = 'Mozilla/5.0 (compatible; Pitchside channel check; +https://github.com/sanzdelcastillo/sports-app)'
const PAUSE_MS = 10_000
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’', eacute: 'é', aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü' }

const unescape = (text) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, code) => {
    if (code[0] !== '#') return NAMED[code.toLowerCase()] ?? all
    return String.fromCodePoint(/^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1)))
  })
const words = (html) => unescape(html.replace(/<[^>]+>/g, ' ')).replace(/[\s\u00a0]+/g, ' ').trim()

/** A page as lines of text, the way a reader sees them. */
export function linesOf(html) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .split(/<br[^>]*>|<\/(?:p|li|tr|h\d|div)>/i)
    .map(words)
    .filter(Boolean)
}

/** Every table of a page, as rows of cells. */
export function tablesOf(html) {
  return [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map(([table]) => [...table.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map(([row]) => [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => words(cell[1]))))
}

const two = (n) => String(n).padStart(2, '0')

/** A day and an hour on the U.S. East Coast as a moment: "2026-12-26T12:30:00.000Z". */
export function eastern(year, month, day, hour, minute) {
  const guess = Date.UTC(year, month - 1, day, hour, minute)
  const shown = new Date(guess).toLocaleString('en-US', { timeZone: 'America/New_York', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
  const [m, d, y, h, min] = shown.match(/\d+/g).map(Number)
  return new Date(guess + (guess - Date.UTC(y, m - 1, d, h, min))).toISOString()
}

/** "7:30am", "3pm", "Noon", "12:18 p.m." → [hour, minute]. */
export function hourOf(text) {
  if (/^noon$/i.test(text.trim())) return [12, 0]
  const m = /^(\d{1,2})(?:[:.](\d{2}))?\s*([ap])\.?m\.?$/i.exec(text.trim())
  if (!m) return null
  return [(Number(m[1]) % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0), Number(m[2] ?? 0)]
}

/* ---------- NBC: the Premier League in the United States ---------- */

const NBC_CHANNELS = [
  [/\bnbc\b/i, ['NBC', 'Peacock']],
  [/\busa\b/i, ['USA Network']],
  [/\bpeacock\b/i, ['Peacock']],
]

/**
 * "Saturday 26 December", then a line for each game: "7:30am: Aston Villa v Leeds United — USA — Watch on USA".
 * A line without a channel is left out: NBC has not said yet.
 */
export function readNbc(html, now = new Date()) {
  const games = []
  let day = null
  for (const line of linesOf(html)) {
    const date = /^(?:mon|tues|wednes|thurs|fri|satur|sun)day,? (\d{1,2}) (\w+)(?: (\d{4}))?$/i.exec(line)
    if (date) {
      const month = MONTHS.indexOf(date[2].toLowerCase()) + 1
      // Without a year it is the one that puts the day closest to today.
      const years = date[3] ? [Number(date[3])] : [now.getUTCFullYear() - 1, now.getUTCFullYear(), now.getUTCFullYear() + 1]
      const far = (y) => Math.abs(Date.UTC(y, month - 1, Number(date[1])) - now.getTime())
      day = month ? [years.sort((a, b) => far(a) - far(b))[0], month, Number(date[1])] : null
      continue
    }
    const game = /^([\d:.]+\s*[ap]\.?m\.?)\s*:\s*(.+?) v (.+?) [—–-] (.+)$/i.exec(line)
    if (!day || !game) continue
    const hour = hourOf(game[1])
    const names = NBC_CHANNELS.find(([sign]) => sign.test(game[4]))?.[1]
    if (!hour || !names) continue
    games.push({ league: 'eng.1', day: day.map(two).join(''), at: eastern(...day, ...hour), home: game[2].trim(), away: game[3].trim(), names })
  }
  return unique(games)
}

/* ---------- TSN: five competitions in Canada ---------- */

/** "TSN4", "TSN3/4", "TSNP" and "TSN Premium" (the plan that used to be called TSN+). */
export function tsnChannel(text) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (/^tsn ?(p|premium|\+)$/i.test(clean)) return ['TSN Premium']
  return /^tsn( ?[1-5](\/[1-5])*)?$/i.test(clean) ? [clean.toUpperCase().replace(' ', '')] : null
}

export function readTsn(html, league, now = new Date()) {
  const games = []
  for (const [head, ...rows] of tablesOf(html)) {
    const column = (sign) => (head ?? []).findIndex((name) => sign.test(name))
    const at = { time: column(/time/i), home: column(/^home/i), away: column(/^away/i), network: column(/network|channel/i) }
    if (Object.values(at).some((i) => i === -1)) continue
    for (const row of rows) {
      const date = row.map((cell) => /^(?:\w+day), (\w+) (\d{1,2})(?:, (\d{4}))?$/i.exec(cell)).find(Boolean)
      const month = date ? MONTHS.indexOf(date[1].toLowerCase()) + 1 : 0
      const hour = hourOf(row[at.time] ?? '')
      const names = tsnChannel(row[at.network] ?? '')
      if (!month || !hour || !names || !row[at.home] || !row[at.away]) continue
      const day = [Number(date[3] ?? now.getUTCFullYear()), month, Number(date[2])]
      games.push({ league, day: day.map(two).join(''), at: eastern(...day, ...hour), home: row[at.home], away: row[at.away], names })
    }
  }
  return unique(games)
}

/** The same game twice is one game; the last mention wins. */
const unique = (games) => [...new Map(games.map((g) => [`${g.league}|${g.day}|${g.home}|${g.away}`, g])).values()]

const TSN = 'https://www.tsn.ca/soccer/article/'
export const SOURCES = [
  {
    id: 'nbc-premier-league',
    by: 'NBC Sports',
    country: 'us',
    /** What NBC decides about, under every name the listings feed has for it. */
    family: ['NBC', 'USA', 'USA Net', 'USA Network', 'Peacock', 'NBCSN', 'CNBC', 'SYFY'],
    pages: [{ url: 'https://www.nbcsports.com/soccer/news/premier-league-schedule-for-2026-27-season-released', read: readNbc }],
  },
  {
    id: 'tsn',
    by: 'TSN',
    country: 'ca',
    pages: [
      ['laliga-on-tsn-schedule-3/', 'esp.1'],
      ['mls-on-tsn-schedule-2/', 'usa.1'],
      ['nwsl-on-tsn-schedule-2/', 'usa.nwsl'],
      ['nsl-on-tsn-broadcast-schedule-2/', 'can.nsl'],
      ['cpl-on-tsn-schedule/', 'can.cpl'],
    ].map(([name, league]) => ({ url: TSN + name, read: (html, now) => readTsn(html, league, now) })),
  },
]

const pause = (ms) => new Promise((go) => setTimeout(go, ms))
/** Pages drop a game once it is played. It stays here a little longer, for a fan who looks back and for the weekly test. */
const PLAYED_DAYS = 10

async function page(url) {
  const r = await fetch(url, { headers: { 'user-agent': AGENT, accept: 'text/html' }, signal: AbortSignal.timeout(30_000) })
  if (!r.ok) throw new Error(`it answered ${r.status}`)
  return r.text()
}

/** Everything the sources say today. A source with a page that fails keeps what it said before, with its old date. */
export async function readAll({ before = [], now = new Date(), get = page, wait = PAUSE_MS } = {}) {
  const out = []
  const trouble = []
  let first = true
  for (const { pages, ...source } of SOURCES) {
    const games = []
    let whole = true
    for (const { url, read } of pages) {
      if (!first) await pause(wait)
      first = false
      try {
        games.push(...read(await get(url), now))
      } catch (error) {
        whole = false
        trouble.push(`${source.by}, ${url}: ${error instanceof Error ? error.message : error}`)
      }
    }
    const old = before.find((s) => s.id === source.id)
    // Not a single game on any page means that the page is written differently now, not that nobody plays.
    if (whole && games.length === 0) trouble.push(`${source.by}: no games could be read, so its pages have probably changed`)
    const since = new Date(now.getTime() - PLAYED_DAYS * 86_400_000).toISOString()
    const played = (old?.games ?? []).filter((g) => g.at < now.toISOString())
    const all = unique([...played, ...games]).filter((g) => g.at > since)
    if (whole && games.length) out.push({ ...source, readAt: now.toISOString(), games: all.sort((a, b) => a.at.localeCompare(b.at) || a.home.localeCompare(b.home)) })
    else if (old) out.push(old)
  }
  return { sources: out, trouble }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const folder = process.argv[2] || '.'
  const file = path.join(folder, 'schedules.json')
  const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).sources : []
  const { sources, trouble } = await readAll({ before })
  mkdirSync(folder, { recursive: true })
  writeFileSync(file, `${JSON.stringify({ about: 'Made by scripts/read-schedules.mjs: what broadcasters say about their own games.', sources }, null, 1)}\n`)
  for (const s of sources) console.log(`${s.by}: ${s.games.length} games with a channel, ${s.games[0]?.day ?? '-'} to ${s.games.at(-1)?.day ?? '-'}, read ${s.readAt}`)
  for (const one of trouble) console.log(`TROUBLE ${one}`)
}
