/* Throwaway: which Spanish-language soccer feeds answer this server? A fixed list, nothing taken from the question. */
import { parseRss } from './news.js'

const FEEDS = {
  'marca-portada-futbol': 'https://e00-marca.uecdn.es/rss/futbol/futbol.xml',
  'marca-primera': 'https://e00-marca.uecdn.es/rss/futbol/primera-division.xml',
  'marca-internacional': 'https://e00-marca.uecdn.es/rss/futbol/futbol-internacional.xml',
  'marca-champions': 'https://e00-marca.uecdn.es/rss/futbol/champions-league.xml',
  'marca-premier': 'https://e00-marca.uecdn.es/rss/futbol/premier-league.xml',
  'marca-femenino': 'https://e00-marca.uecdn.es/rss/futbol/futbol-femenino.xml',
  'marca-mx': 'https://www.marca.com/claro-mx/rss/futbol.xml',
  'as-futbol': 'https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/portada/',
  'as-femenino': 'https://feeds.as.com/mrss-s/pages/as/site/as.com/section/futbol/subsection/femenino/',
  'as-mexico': 'https://feeds.as.com/mrss-s/pages/as/site/mexico.as.com/section/futbol/portada/',
  'as-mexico2': 'https://feeds.as.com/mrss-s/pages/as/site/mexico.as.com/portada/',
  'as-us': 'https://feeds.as.com/mrss-s/pages/as/site/us.as.com/portada/',
  'as-old-mx': 'https://mexico.as.com/rss/tags/ultimas_noticias.xml',
  'as-old': 'https://as.com/rss/futbol/portada.xml',
  'mundodeportivo': 'https://www.mundodeportivo.com/rss/futbol.xml',
  'mundodeportivo2': 'https://www.mundodeportivo.com/rss/home.xml',
  'sport': 'https://www.sport.es/es/rss/futbol/rss.xml',
  'espn-deportes': 'https://espndeportes.espn.com/espn/rss/futbol/nota',
  'espn-deportes2': 'https://espndeportes.espn.com/espn/rss/futbol/news',
  'espn-deportes3': 'https://www.espn.com.mx/espn/rss/futbol/nota',
  'espn-mx': 'https://www.espn.com.mx/espn/rss/futbol/news',
  'espn-en': 'https://www.espn.com/espn/rss/soccer/news',
  'record': 'https://www.record.com.mx/rss.xml',
  'record2': 'https://www.record.com.mx/rss/futbol.xml',
  'mediotiempo': 'https://www.mediotiempo.com/rss/futbol.xml',
  'mediotiempo2': 'https://www.mediotiempo.com/rss',
  'eluniversal': 'https://www.eluniversal.com.mx/rss/universal-deportes.xml',
  'eluniversal2': 'https://www.eluniversal.com.mx/arc/outboundfeeds/rss/category/universal-deportes/?outputType=xml',
  'excelsior': 'https://www.excelsior.com.mx/rss/adrenalina.xml',
  'milenio': 'https://www.milenio.com/rss/deportes',
  'bbc-mundo-deportes': 'https://feeds.bbci.co.uk/mundo/topics/cpzd498zkx9t/rss.xml',
  'bbc-mundo': 'https://feeds.bbci.co.uk/mundo/rss.xml',
  'ole': 'https://www.ole.com.ar/rss/ultimas-noticias/',
  'ole-inter': 'https://www.ole.com.ar/rss/futbol-internacional/',
  'infobae': 'https://www.infobae.com/arc/outboundfeeds/rss/category/deportes/?outputType=xml',
  'infobae-mx': 'https://www.infobae.com/arc/outboundfeeds/rss/category/mexico/deportes/?outputType=xml',
  'elpais-deportes': 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/portada',
  'elpais-futbol': 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/deportes/subsection/futbol',
  'elpais-mx': 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/mexico/portada',
  '20minutos': 'https://www.20minutos.es/rss/deportes/',
  'sopitas': 'https://www.sopitas.com/deportes/feed/',
  'futboltotal': 'https://futboltotal.com.mx/feed/',
  'tudn': 'https://www.tudn.com/rss',
  'fmf': 'https://ligamx.net/rss',
}

export default async function handler(req, res) {
  const out = await Promise.all(
    Object.entries(FEEDS).map(async ([name, url]) => {
      try {
        const r = await fetch(url, { headers: { 'user-agent': 'Pitchside/1.0 (news headlines; contact via app settings)', accept: 'application/rss+xml, application/xml, text/xml' }, signal: AbortSignal.timeout(9000) })
        const text = await r.text()
        const items = parseRss(text, name)
        const times = items.map((i) => i.publishedAt).filter(Boolean).sort()
        return { name, status: r.status, type: r.headers.get('content-type'), bytes: text.length, items: items.length, pictures: items.filter((i) => i.image).length, newest: times.at(-1) ?? null, oldest: times[0] ?? null, first: items.slice(0, 4).map((i) => [i.title.slice(0, 110), i.link.slice(0, 140), i.image?.slice(0, 160) ?? null]), start: items.length ? undefined : text.slice(0, 120) }
      } catch (e) {
        return { name, error: String(e).slice(0, 120) }
      }
    }),
  )
  res.setHeader('cache-control', 'no-store')
  res.status(200).json(out)
}
