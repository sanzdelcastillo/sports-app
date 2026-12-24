/* Pitchside → soccer headlines (Vercel serverless function).
   Fetches a small allowlist of public RSS feeds server-side, returns headline + link + source + time,
   plus the address of the picture the feed attaches to each story. Never article text, and never the picture
   itself: phones load it straight from the publisher's own servers.
   Cached at the edge for 15 minutes so a thousand phones cost one fetch.
   Licensing note: publishers' RSS terms generally cover personal use; a paid app should hold a news
   license or use a licensed news API before launch. That goes for the pictures as much as the headlines. */

import { admit } from './_guard.js'

const LIMITS = { perMinute: 30, perHour: 300, perDay: 2000 }
/** Papers that write about every sport: only their pages about soccer ("futbol-americano" is not one). */
const SOCCER_PAGE = /\/futbol\//
const FEEDS = {
  en: [
    { source: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/football/rss.xml' },
    { source: 'Sky Sports', url: 'https://www.skysports.com/rss/11095' },
    // Everything in this one is about the women's game, which the headline alone often does not say.
    { source: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/football/womens/rss.xml', womens: true },
  ],
  // /api/news?lang=es
  es: [
    { source: 'AS México', url: 'https://feeds.as.com/mrss-s/pages/as/site/mexico.as.com/portada/', only: SOCCER_PAGE },
    { source: 'ESPN Deportes', url: 'https://espndeportes.espn.com/espn/rss/futbol/nota', only: SOCCER_PAGE },
    { source: 'AS', url: 'https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/portada/' },
    // Mostly the women's game; each story says so itself.
    { source: 'AS', url: 'https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/subsection/femenino/' },
  ],
  // /api/news?lang=fr
  fr: [
    { source: 'La Presse', url: 'https://www.lapresse.ca/sports/soccer/rss' },
    // Its hours are in universal time, whatever they say behind them ("20:45:57 -0400" was 3:45 in the afternoon in Montreal).
    { source: 'RDS', url: 'https://www.rds.ca/arc/outboundfeeds/rss/category/soccer/?outputType=xml', universal: true },
    // Among its stories are pages about a club or a player ("_DN-"), which are no news.
    { source: 'RMC Sport', url: 'https://rmcsport.bfmtv.com/rss/football/', only: /_A[NV]-/ },
  ],
}
const UA = 'Pitchside/1.0 (news headlines; contact via app settings)'
const MAX_ITEMS = 80

function decode(text) {
  return text
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1')
    // First, because some feeds encode twice ("&amp;#39;").
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, n) => character(parseInt(n, 16)))
    .replace(/&#(\d{1,7});/g, (_, n) => character(Number(n)))
    .trim()
}

function character(code) {
  return code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : ''
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))
  return m ? decode(m[1]) : ''
}

function attrs(tagText) {
  const out = {}
  for (const m of tagText.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) out[m[1].toLowerCase()] = decode(m[2])
  return out
}

const IMAGE_FILE = /\.(jpe?g|png|webp|gif)(\?|$)/i

/** The picture a feed attaches to a story: media:thumbnail (BBC), media:content, or an image enclosure (Sky). https only. */
export function pictureOf(block) {
  const found = []
  for (const m of block.matchAll(/<(media:thumbnail|media:content|enclosure)\b[^>]*>/gi)) {
    const a = attrs(m[0])
    const isImage = m[1].toLowerCase() === 'media:thumbnail' || /^image\//i.test(a.type ?? '') || a.medium === 'image' || IMAGE_FILE.test(a.url ?? '')
    if (isImage && a.url) found.push(a.url)
  }
  return found.find((u) => u.length <= 600 && /^https:\/\/[^\s"'<>]+$/.test(u)) ?? null
}

/**
 * Phone-sized versions of a publisher's picture: a small one for list rows and a wide one for the top story.
 * BBC feeds point at a 240px file (sometimes a heavy PNG), Sky at a 1920px one, RDS at a 1400px one and AS at the original. These picture
 * servers accept other sizes in the address, and the BBC's also serves the lighter WebP format when ".webp" is added.
 * Anything else is passed through unchanged.
 */
export function sizedPictures(url) {
  if (!url) return { image: null, imageLarge: null }
  const webp = (u) => (/\.webp$/i.test(u) ? u : `${u}.webp`)
  let m = url.match(/^(https:\/\/ichef\.bbci\.co\.uk\/ace\/standard\/)\d+(\/[^?#]+)$/)
  if (m) return { image: webp(`${m[1]}320${m[2]}`), imageLarge: webp(`${m[1]}800${m[2]}`) }
  m = url.match(/^(https:\/\/ichef\.bbci\.co\.uk\/images\/ic\/)\d+x(?:\d+|n)(\/[^?#]+)$/)
  if (m) return { image: webp(`${m[1]}320xn${m[2]}`), imageLarge: webp(`${m[1]}800xn${m[2]}`) }
  m = url.match(/^(https:\/\/e\d*\.365dm\.com\/\d+\/\d+\/)\d+x\d+(\/.+)$/)
  if (m) return { image: `${m[1]}384x216${m[2]}`, imageLarge: `${m[1]}768x432${m[2]}` }
  if (/^https:\/\/img\.asmedia\.epimg\.net\/resizer\/v2\/[^?#]+\?auth=[0-9a-f]+$/.test(url)) return { image: `${url}&width=360`, imageLarge: `${url}&width=768` }
  m = url.match(/^(https:\/\/www\.rds\.ca\/resizer\/v2\/[^?#]+\?auth=[0-9a-f]+&smart=true)&width=\d+&height=\d+$/)
  if (m) return { image: `${m[1]}&width=360`, imageLarge: `${m[1]}&width=768` }
  // La Presse makes a few widths only, and WebP of each.
  m = url.match(/^(https:\/\/mobile-img\.lpcdn\.ca\/v2\/)924x(\/.+)\.jpg$/)
  if (m) return { image: `${m[1]}357x${m[2]}.webp`, imageLarge: `${m[1]}924x${m[2]}.webp` }
  return { image: url, imageLarge: url }
}

/** Spanish papers file a story under its subjects: "Fútbol femenino", "Real Madrid femenino". */
const WOMENS_SUBJECT = /<category>[^<]*\bfemen(in|il)/i

/** Parse an RSS 2.0 document into plain headline records. `universal`: the feed's hours are UTC, not what they claim. Exported for the validation script. */
export function parseRss(xml, source, universal = false) {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []
  return items
    .map((block) => {
      const title = tag(block, 'title')
      const link = tag(block, 'link') || (block.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '')
      const published = tag(block, 'pubDate') || tag(block, 'dc:date')
      const ts = published ? Date.parse(universal ? published.replace(/[+-]\d{4}$/, '+0000') : published) : NaN
      return {
        title,
        link,
        source,
        publishedAt: Number.isNaN(ts) ? null : new Date(ts).toISOString(),
        ...sizedPictures(pictureOf(block)),
        ...(WOMENS_SUBJECT.test(block) ? { womens: true } : {}),
      }
    })
    .filter((it) => it.title && /^https?:\/\//.test(it.link))
}

/** The page a link leads to, without the tracking the feeds add to it. */
const page = (link) => link.replace(/[?#].*$/, '')

/** BBC video, radio and TV pages do not play in North America, where this app's fans are. */
const PLAYS_ONLY_IN_BRITAIN = /^https:\/\/www\.bbc\.(co\.uk|com)\/(sounds|iplayer|sport\/football\/videos)\//

/** One list out of several feeds: newest first, each story once, women's stories marked. */
export function mergeFeeds(lists) {
  const womens = new Set(lists.flatMap((l) => (l.womens ? l.items.map((it) => page(it.link)) : [])))
  const seen = new Set()
  return lists
    .flatMap((l) => l.items)
    .filter((it) => {
      const key = page(it.link)
      if (seen.has(key) || PLAYS_ONLY_IN_BRITAIN.test(it.link)) return false
      seen.add(key)
      return true
    })
    .map((it) => (womens.has(page(it.link)) ? { ...it, womens: true } : it))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

export default async function handler(req, res) {
  if (!admit(req, res, 'news', LIMITS)) return
  const asked = new URL(req.url, 'http://localhost').searchParams.get('lang') ?? ''
  const feeds = Object.hasOwn(FEEDS, asked) ? FEEDS[asked] : FEEDS.en
  const results = await Promise.allSettled(
    feeds.map(async (feed) => {
      const r = await fetch(feed.url, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(10_000) })
      if (!r.ok) throw new Error(`${feed.source} ${r.status}`)
      return { womens: feed.womens, items: parseRss(await r.text(), feed.source, feed.universal).filter((it) => !feed.only || feed.only.test(it.link)) }
    }),
  )
  const items = mergeFeeds(results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))).slice(0, MAX_ITEMS)
  const failed = results.filter((r) => r.status === 'rejected').length
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', items.length ? 's-maxage=900, stale-while-revalidate=3600' : 'no-store')
  res.status(items.length ? 200 : 503).json({ items, sources: [...new Set(feeds.map((f) => f.source))], failed, fetchedAt: new Date().toISOString() })
}
