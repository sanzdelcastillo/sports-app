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

/* ---------- beIN: Portugal, France and Turkey in the United States ---------- */

/**
 * The list behind the TV guide on beIN's own site, for its U.S. channels: the programs marked live, from yesterday on.
 * It reaches about a week ahead.
 */
const BEIN = 'https://www.beinsports.com/api/opta/tv-event'
/** beIN SPORTS and beIN SPORTS en Español are on TV; 3 to 8 are only in its app, beIN SPORTS CONNECT. */
const BEIN_CHANNELS = [
  'C244C48D-3B54-406A-94C9-D63B16318267',
  '4083661E-F588-4700-943C-8FDF65F1B5EB',
  '90E69FC7-AA8C-40F2-B35F-EBD174495F76',
  'D0546ED7-9DB2-4924-9E32-C4F077E7BFC7',
  'A5A48DB1-C00B-4DB9-9FC6-5E5F25C18830',
  'E56B0905-F99F-4DB1-931E-E6002B530867',
  '831591C8-DA65-4528-B837-0E5A147887FB',
  '9A424246-EC89-43C3-9239-AA3A40540F94',
]
const beinGuide = (now) =>
  `${BEIN}?${new URLSearchParams([['isLive', 'true'], ['endAfter', new Date(now.getTime() - 86_400_000).toISOString()], ['startBefore', new Date(now.getTime() + 14 * 86_400_000).toISOString()], ['limit', '3000'], ...BEIN_CHANNELS.map((id) => ['channelIds', id])])}`

/** The guide has a name of its own for each league, on each channel and in two languages. Cups are left out. */
const BEIN_LEAGUES = [
  [/portugu[eé]s|primeira liga|liga portugal|zon sagres/i, 'por.1'],
  [/\bligue 1\b/i, 'fra.1'],
  [/\bs[uü]per lig\b/i, 'tur.1'],
]
const QUARTER_MS = 15 * 60_000
const easternDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' })
const longWords = (name) => new Set(name.normalize('NFD').replace(/\p{Mn}/gu, '').toLowerCase().match(/[a-z]{4,}/g))
const alike = (a, b) => [...longWords(a)].some((w) => longWords(b).has(w))

/**
 * "Fútbol Portugués Primeira Liga", "Benfica vs. Sporting CP", 3:40 to 5:45 pm on beIN SPORTS. A game goes on air five or
 * ten minutes before it kicks off, which is on the next quarter of an hour. Previews and other short programs are left out.
 */
export function readBein(text) {
  const { rows } = JSON.parse(text)
  if (!Array.isArray(rows) || !rows.length) throw new Error('its guide came back empty')
  const games = []
  // In English first: the club names there are closer to everybody else's.
  const order = (row) => (/espa/i.test(row.channel?.name ?? '') ? 1 : 0)
  for (const row of [...rows].sort((a, b) => order(a) - order(b))) {
    const channel = row.channel?.name ?? ''
    const names = /^bein sports( espa[nñ]ol| en espa[nñ]ol)?$/i.test(channel) ? ['beIN SPORTS'] : /^bein sports \d$/i.test(channel) ? ['beIN SPORTS CONNECT'] : null
    const league = /\b(cup|copa|coupe|ta[cç]a)\b/i.test(row.title ?? '') ? null : BEIN_LEAGUES.find(([sign]) => sign.test(row.title ?? ''))?.[1]
    const [home, away] = (row.data?.subTitle ?? '').split(/\s+vs\.?\s+/i)
    const [from, to] = [Date.parse(row.startDate), Date.parse(row.endDate)]
    if (!names || !league || !home || !away || !(to - from >= 100 * 60_000) || row.replay) continue
    const at = new Date(Math.ceil(from / QUARTER_MS) * QUARTER_MS).toISOString()
    // The same game on two channels, sometimes under another name: "AS Monaco" in English, "Monaco FC" in Spanish.
    const same = games.find((g) => g.league === league && g.at === at && alike(g.home, home) && alike(g.away, away))
    if (!same) games.push({ league, day: easternDay.format(new Date(at)).replaceAll('-', ''), at, home: home.trim(), away: away.trim(), names })
    else if (names[0] === 'beIN SPORTS') same.names = names
  }
  return games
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
    id: 'bein',
    by: 'beIN SPORTS',
    country: 'us',
    family: ['beIN SPORTS', 'beIN SPORTS CONNECT'],
    /** Its leagues stop for two weeks now and then. A guide without a game of theirs has been read all the same. */
    quiet: true,
    pages: [{ url: beinGuide, read: readBein }],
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
  const r = await fetch(url, { headers: { 'user-agent': AGENT, accept: 'text/html, application/json' }, signal: AbortSignal.timeout(30_000) })
  if (!r.ok) throw new Error(`it answered ${r.status}`)
  return r.text()
}

/** Everything the sources say today. A source with a page that fails keeps what it said before, with its old date. */
export async function readAll({ before = [], now = new Date(), get = page, wait = PAUSE_MS } = {}) {
  const out = []
  const trouble = []
  let first = true
  for (const { pages, quiet = false, ...source } of SOURCES) {
    const games = []
    let whole = true
    for (const { url, read } of pages) {
      const address = typeof url === 'function' ? url(now) : url
      if (!first) await pause(wait)
      first = false
      try {
        games.push(...read(await get(address), now))
      } catch (error) {
        whole = false
        trouble.push(`${source.by}, ${address.split('?')[0]}: ${error instanceof Error ? error.message : error}`)
      }
    }
    const old = before.find((s) => s.id === source.id)
    // Not a single game on any page means that the page is written differently now, not that nobody plays.
    if (whole && games.length === 0 && !quiet) trouble.push(`${source.by}: no games could be read, so its pages have probably changed`)
    const since = new Date(now.getTime() - PLAYED_DAYS * 86_400_000).toISOString()
    const played = (old?.games ?? []).filter((g) => g.at < now.toISOString())
    const all = unique([...played, ...games]).filter((g) => g.at > since)
    if (whole && (games.length || quiet)) out.push({ ...source, readAt: now.toISOString(), games: all.sort((a, b) => a.at.localeCompare(b.at) || a.home.localeCompare(b.home)) })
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
