/* Throwaway: what is inside the feeds that answered, and how heavy their pictures are. A fixed list, nothing taken from the question. */
import { parseRss } from './news.js'

const UA = 'Pitchside/1.0 (news headlines; contact via app settings)'
const FEEDS = {
  'as-mexico': 'https://feeds.as.com/mrss-s/pages/as/site/mexico.as.com/portada/',
  'as-futbol': 'https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/portada/',
  'as-femenino': 'https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/subsection/femenino/',
  'espn-deportes': 'https://espndeportes.espn.com/espn/rss/futbol/nota',
  'mundodeportivo': 'https://www.mundodeportivo.com/rss/futbol.xml',
}
const size = async (url) => {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' }, signal: AbortSignal.timeout(9000) })
    return [r.status, r.headers.get('content-type'), (await r.arrayBuffer()).byteLength, r.headers.get('cross-origin-resource-policy')]
  } catch (e) {
    return String(e).slice(0, 80)
  }
}
export default async function handler(req, res) {
  const out = {}
  for (const [name, url] of Object.entries(FEEDS)) {
    const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(9000) })
    const text = await r.text()
    const items = parseRss(text, name)
    const soccer = items.filter((i) => /\/futbol\//.test(i.link))
    const pics = soccer.map((i) => i.image).filter(Boolean)
    const shrink = (u, w) => (/\/resizer\/v2\//.test(u) ? u.replace(/([?&])(width|height|smart|focal|quality)=[^&]*/g, '').replace(/\?&/, '?') + `&width=${w}` : u)
    out[name] = {
      items: items.length,
      soccer: soccer.length,
      times: soccer.map((i) => i.publishedAt).filter(Boolean).sort().reverse().filter((_, i) => i % 10 === 0),
      titles: soccer.map((i) => i.title.slice(0, 90)).slice(0, 25),
      links: soccer.map((i) => i.link.split('/').slice(2, 6).join('/')).slice(0, 25),
      firstItem: (text.match(/<item[\s>][\s\S]*?<\/item>/i)?.[0] ?? '').replace(/<content:encoded>[\s\S]*?<\/content:encoded>/g, '[…]').slice(0, 2600),
      rights: text.match(/<copyright>[\s\S]*?<\/copyright>/i)?.[0] ?? null,
      pics: await Promise.all(pics.slice(0, 2).map(async (u) => ({ u, own: await size(u), w360: await size(shrink(u, 360)), w768: await size(shrink(u, 768)) }))),
    }
  }
  res.setHeader('cache-control', 'no-store')
  res.status(200).json(out)
}
