/* Pitchside → football headlines (Vercel serverless function).
   Fetches a small allowlist of public football RSS feeds server-side, returns headline + link + source + time,
   plus the address of the picture the feed attaches to each story. Never article text, and never the picture
   itself: phones load it straight from the publisher's own servers.
   Cached at the edge for 15 minutes so a thousand phones cost one fetch.
   Licensing note: publishers' RSS terms generally cover personal use; a paid app should hold a news
   license or use a licensed news API before launch. That goes for the pictures as much as the headlines. */

const FEEDS = [
  { source: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/football/rss.xml' },
  { source: 'Sky Sports', url: 'https://www.skysports.com/rss/11095' },
]
const UA = 'Pitchside/1.0 (news headlines; contact via app settings)'
const MAX_ITEMS = 80

function decode(text) {
  return text
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim()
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
 * BBC feeds point at a 240px file (sometimes a heavy PNG) and Sky at a 1920px one. Both picture servers accept
 * other sizes in the address, and the BBC's also serves the lighter WebP format when ".webp" is added.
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
  return { image: url, imageLarge: url }
}

/** Parse an RSS 2.0 document into plain headline records. Exported for the validation script. */
export function parseRss(xml, source) {
  const items = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? []
  return items
    .map((block) => {
      const title = tag(block, 'title')
      const link = tag(block, 'link') || (block.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '')
      const published = tag(block, 'pubDate') || tag(block, 'dc:date')
      const ts = published ? Date.parse(published) : NaN
      return {
        title,
        link,
        source,
        publishedAt: Number.isNaN(ts) ? null : new Date(ts).toISOString(),
        ...sizedPictures(pictureOf(block)),
      }
    })
    .filter((it) => it.title && /^https?:\/\//.test(it.link))
}

export default async function handler(req, res) {
  res.setHeader('access-control-allow-origin', '*')
  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }
  const results = await Promise.allSettled(
    FEEDS.map(async (feed) => {
      const r = await fetch(feed.url, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/xml' } })
      if (!r.ok) throw new Error(`${feed.source} ${r.status}`)
      return parseRss(await r.text(), feed.source)
    }),
  )
  const items = results
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, MAX_ITEMS)
  const failed = results.filter((r) => r.status === 'rejected').length
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', items.length ? 's-maxage=900, stale-while-revalidate=3600' : 'no-store')
  res.status(items.length ? 200 : 503).json({ items, sources: FEEDS.map((f) => f.source), failed, fetchedAt: new Date().toISOString() })
}
