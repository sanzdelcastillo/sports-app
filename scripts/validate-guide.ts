/**
 * Checks the pages for search engines (/soccer, /futbol): the right games on the right day, each country's channels, the
 * kickoff on every clock, never a score, nothing a club's odd name could break, and hidden until the app has an address.
 * Run: npm test
 */
import type { AfFixture } from '../src/services/apiFootball'
import type { ListingEvent } from '../src/services/broadcasts'
import { gameIdIn, guideDay, lostPage, planDay, planGame, sitemap, type Found } from '../src/server/guide'
import { readFileSync } from 'node:fs'
// @ts-expect-error plain JS function module
import handler from '../api/game.js'
// @ts-expect-error plain JS function module
import { siteFor } from '../api/_guide.js'
// @ts-expect-error plain JS function module
import { forgetAnswers } from '../api/_source.js'
// @ts-expect-error plain JS function module
import { forgetListings } from '../api/_tv.js'

let failed = 0
function expect(ok: boolean, label: string, detail = '') {
  if (!ok) failed += 1
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${label}${ok || !detail ? '' : `: ${detail}`}`)
}

const row = (id: number, date: string, home: [number, string], away: [number, string], more: Partial<AfFixture['fixture']> & { league?: number; name?: string; round?: string; goals?: [number, number] } = {}): AfFixture => ({
  fixture: { id, date, venue: { id: 1, name: 'MKM Stadium', city: 'Hull' }, status: { long: '', short: 'NS', elapsed: null }, ...more },
  league: { id: more.league ?? 39, name: more.name ?? 'Premier League', country: 'England', season: 2026, round: more.round ?? 'Regular Season - 18' },
  teams: { home: { id: home[0], name: home[1] }, away: { id: away[0], name: away[1] } },
  goals: { home: more.goals?.[0] ?? null, away: more.goals?.[1] ?? null },
})
const HULL: [number, string] = [64, 'Hull City']
const LIVERPOOL: [number, string] = [40, 'Liverpool']
const MADRID: [number, string] = [541, 'Real Madrid']
const BARCELONA: [number, string] = [529, 'Barcelona']
const hull = row(1557532, '2026-12-26T17:30:00+00:00', HULL, LIVERPOOL)
// Ten at night in New York is already Sunday in the source's lists.
const night = row(900, '2026-12-27T03:00:00+00:00', [2283, 'Atlas'], [2287, 'Club America'], { league: 262, name: 'Liga MX', round: 'Clausura - 1' })
const early = row(901, '2026-12-26T04:30:00+00:00', BARCELONA, MADRID, { league: 140, name: 'La Liga' })
const unknown = row(902, '2026-12-26T15:00:00+00:00', [90001, 'Smallville'], [90002, 'Otherton'], { league: 9999, name: 'County Cup' })
const rows = [night, unknown, hull, early]
const listed: ListingEvent[] = [{ id: '7', date: '2026-12-26T17:30Z', home: 'Hull City', away: 'Liverpool', names: ['NBC', 'Peacock', 'Telemundo'] }]
const found: Found = { us: { 'eng.1|20261226': listed }, ca: {}, mx: {} }
const none: Found = { us: {}, ca: {}, mx: {} }
const now = new Date('2026-12-23T15:00:00Z')
const closed = { address: 'https://site.test', open: false }
const open = { address: 'https://site.test', open: true }
const text = (html: string) => html.replace(/<(style|script)[^>]*>.*?<\/\1>/gs, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ')
const count = (html: string, what: RegExp) => (html.match(what) ?? []).length
const PATH = '/soccer/2026-12-26/hull-city-vs-liverpool-1557532'

console.log('The page of a game')
{
  const page = planGame(rows, '1557532', 'en', now)!
  const html = page.write(found, open)
  const words = text(html)
  expect(page.path === PATH && gameIdIn('hull-city-vs-liverpool-1557532') === '1557532', 'its address has the day, both names and the number', page.path)
  expect(page.listings.us.some((l) => l.slug === 'eng.1' && l.day === '20261226') && page.listings.mx.length === 0, "it asks each country's lists for what they have, and no more", JSON.stringify(page.listings))
  expect(words.includes('Hull City vs Liverpool kicks off on Saturday, December 26 at 12:30 PM Eastern (9:30 AM Pacific). In the U.S. it is on NBC, Peacock and Telemundo (Spanish).'), 'the first sentences answer the question', words.slice(0, 400))
  expect(['Sat, Dec 26, 12:30 PM', 'Sat, Dec 26, 9:30 AM', 'Sat, Dec 26, 11:30 AM', 'Sat, Dec 26, 10:30 AM'].every((at) => words.includes(at)), 'the kickoff is there on every clock')
  expect(/United States NBC .*Canada .*Mexico /.test(words) && words.includes('Free with an antenna') && /Peacock Premium: \$\d+\.\d\d a month/.test(words), 'each country has its channels, what they are and what they cost')
  expect(/CA\$\d+\.\d\d a month/.test(words) && /MX\$\d+ a month/.test(words), 'and says whose dollars and pesos those are')
  expect(count(html, /<h1>/g) === 1 && count(html, /rel="canonical"/g) === 1 && html.includes(`<link rel="canonical" href="https://site.test${PATH}">`), 'one heading and one address')
  expect(html.includes(`hreflang="es" href="https://site.test/futbol/2026-12-26/hull-city-vs-liverpool-1557532"`) && html.includes(`hreflang="en" href="https://site.test${PATH}"`), 'it names its twin in the other language')
  const title = /<title>(.*?)<\/title>/.exec(html)![1]
  expect(title.length <= 70 && title.startsWith('Hull City vs Liverpool: TV channel and time, Dec 26'), 'the title fits in a list of results', title)
  const data = JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(html)![1]) as { '@graph': Record<string, never>[] }
  const [event, broadcast, trail] = data['@graph'] as unknown as [{ '@type': string; startDate: string }, { '@type': string; publishedOn: { name: string; areaServed: string }[] }, { '@type': string }]
  expect(event['@type'] === 'SportsEvent' && event.startDate === '2026-12-26T17:30:00.000Z' && trail['@type'] === 'BreadcrumbList', 'machines get the game, its moment and its place on the site')
  expect(broadcast.publishedOn.some((s) => s.name === 'NBC' && s.areaServed === 'US') && !broadcast.publishedOn.some((s) => s.areaServed === 'MX'), 'and only the channels that are certain, by country', JSON.stringify(broadcast.publishedOn))
}
{
  const page = planGame(rows, '1557532', 'es', now)!
  const words = text(page.write(found, open))
  expect(page.path === '/futbol/2026-12-26/hull-city-vs-liverpool-1557532' && words.includes('se juega el sábado 26 de diciembre a las 11:30 a.m., hora del centro de México (12:30 p.m. en el este de Estados Unidos)'), 'the Spanish page starts from Mexico', words.slice(0, 400))
  expect(words.indexOf(' México ') < words.indexOf(' Estados Unidos NBC') || words.indexOf('Dónde ver México') > 0, 'and puts its channels first')
  const one = text(planGame([row(5, '2026-12-26T19:15:00Z', HULL, LIVERPOOL)], '5', 'es', now)!.write(none, open))
  expect(one.includes('a la 1:15 p.m., hora del centro'), '"a la 1:15", not "a las"', one.slice(0, 300))
}
{
  const page = planGame(rows, '1557532', 'fr', now)!
  const html = page.write(found, open)
  const words = text(html).replace(/\u00a0/g, ' ')
  expect(page.path === '/fr/soccer/2026-12-26/hull-city-c-liverpool-1557532' && words.includes("Hull City c. Liverpool commence le samedi 26 décembre à 12 h 30, heure de l'Est (13 h 30, heure de l'Atlantique)"), 'the French page starts from Quebec', words.slice(0, 400))
  expect(/Au Canada, c'est sur /.test(words) && words.indexOf(' Canada ') < words.indexOf(' États-Unis NBC'), "and puts Canada's channels first", words.slice(0, 700))
  expect(/<nav class="tongues"[^>]*><a [^>]*lang="en">English<\/a><a [^>]*lang="es">Español<\/a><\/nav>/.test(html), 'every page leads to its twins, each under its own name')
}
{
  const over = planGame([row(7, '2026-12-19T15:00:00Z', HULL, LIVERPOOL, { status: { long: '', short: 'FT', elapsed: 90 }, goals: [3, 4] })], '7', 'en', now)!.write(none, open)
  expect(!/\b[34]\b/.test(text(over).replace(/\d+ (AM|PM)/g, '')) && text(over).includes('was played on Saturday, December 19') && !text(over).includes('Where to watch'), 'a game already played says so, and never its score', text(over).slice(0, 300))
  expect(over.includes('content="noindex"') && !over.includes('BroadcastEvent'), 'and leaves the search results')
  const off = planGame([row(8, '2026-12-26T15:00:00Z', HULL, LIVERPOOL, { status: { long: '', short: 'PST', elapsed: null } })], '8', 'en', now)!.write(none, open)
  expect(text(off).includes('was due on Saturday, December 26: postponed.') && off.includes('schema.org/EventPostponed') && off.includes('content="noindex"'), 'a game called off says so')
  const tbd = planGame([row(9, '2026-12-26T00:00:00Z', HULL, LIVERPOOL, { status: { long: '', short: 'TBD', elapsed: null } })], '9', 'en', now)!.write(none, open)
  expect(text(tbd).includes('The time is not set yet.') && !text(tbd).includes('Kickoff time'), 'a game without an hour does not make one up')
}
{
  const odd = row(77, '2026-12-26T17:30:00Z', [90003, 'Brave <img src=x onerror=alert(1)> & "Co"'], [90004, "O'Neil </script><script>alert(2)</script>"], { league: 39 })
  odd.fixture.venue!.name = '"><b>Ground'
  const page = planGame([odd], '77', 'en', now)!
  const html = page.write(none, open)
  expect(!/<img src=x|<b>Ground|<script>alert/.test(html) && count(html, /<script/g) === 2 && /^\/soccer\/2026-12-26\/[a-z0-9-]+-77$/.test(page.path), 'an odd name cannot break the page or its address', page.path)
  JSON.parse(/ld\+json">(.*?)<\/script>/s.exec(html)![1])
}

{
  const chivas = row(12, '2026-12-27T01:00:00Z', [2278, 'Guadalajara Chivas'], [2287, 'Club America'], { league: 262, name: 'Liga MX', round: 'Clausura - 1' })
  const words = text(planGame([chivas], '12', 'en', now)!.write(none, open))
  expect(words.includes('In the U.S. it is on Peacock (Spanish).') && !/Telemundo|Universo/.test(words), 'a channel still to be chosen is not announced', words.slice(0, 500))
  expect(words.includes('Peacock has this game whatever happens. The TV channel usually comes about a week ahead.'), 'and the page says that it is coming')
  const hour = planGame([row(9, '2026-12-26T05:00:00Z', HULL, LIVERPOOL, { status: { long: '', short: 'TBD', elapsed: null } })], '9', 'en', now)!.write(found, open)
  expect(hour.includes('"startDate":"2026-12-26"') && !hour.includes('BroadcastEvent'), 'a machine gets the day alone while the hour is not set')
}

console.log('The page of a day')
{
  const page = planDay(rows, '2026-12-26', 'en', '2026-12-23')
  const html = page.write(found, open)
  const order = [...html.matchAll(/<h2><a href="([^"]+)"/g)].map((m) => gameIdIn(m[1]))
  expect(order.join() === '1557532,900', 'a U.S. Eastern day: the late game is on it, the one after midnight and the league nobody shows are not', order.join())
  expect(/United States NBC, Peacock, Telemundo \(Spanish\) Canada .* Mexico /.test(text(html)), 'each game with the channels of three countries')
  expect(html.includes('<link rel="canonical" href="https://site.test/soccer/2026-12-26">') && html.includes('aria-current="page">Sat, Dec 26') && html.includes('<a href="/soccer">Today</a>'), 'and the way to the other days')
  const today = planDay(rows, '2026-12-26', 'es', '2026-12-26').write(found, open)
  expect(today.includes('<link rel="canonical" href="https://site.test/futbol">') && today.includes('Fútbol en TV hoy, sáb 26 dic'), 'today has one address, whatever the date')
  const empty = planDay([], '2026-12-25', 'en', '2026-12-23').write(none, open)
  expect(text(empty).includes('No games on Friday, December 25') && empty.includes('content="noindex"'), 'a day without games says so, and stays out of the results')
}

console.log('Who may find them')
{
  const page = (site: typeof open) => planGame(rows, '1557532', 'en', now)!.write(found, site)
  expect(page(closed).includes('<meta name="robots" content="noindex">') && !page(open).includes('noindex'), 'hidden until the app has its own address')
  const from = (host: string) => ({ headers: { host } })
  expect(!siteFor(from('pitchside-multibrands1.vercel.app'), '').open, 'no address chosen: hidden')
  expect(siteFor(from('pitchside.example'), 'pitchside.example/').open && siteFor(from('pitchside.example'), 'https://pitchside.example').address === 'https://pitchside.example', 'at the chosen address: open, however it was typed')
  const copy = siteFor(from('pitchside-multibrands1.vercel.app'), 'https://pitchside.example')
  expect(!copy.open && copy.address === 'https://pitchside.example', 'a copy somewhere else stays hidden, and points to the real one')
  expect(lostPage('es', open).includes('noindex') && text(lostPage('es', open)).includes('Este partido no está en nuestro calendario'), 'an address that leads nowhere says so')
  const map = sitemap([...rows, row(7, '2026-12-23T15:00:00Z', HULL, LIVERPOOL, { status: { long: '', short: 'FT', elapsed: 90 } })], '2026-12-23', 5, open, now)
  const places = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
  expect(places.includes(`https://site.test${PATH}`) && places.includes('https://site.test/futbol') && places.includes('https://site.test/fr/soccer') && places.includes('https://site.test/soccer/2026-12-27') && !places.some((p) => /-(7|902)$/.test(p)), 'the list of pages has the days and the games ahead, in every language', places.join(' '))
  expect(places.length === new Set(places).size && places.length % 3 === 0 && count(map, /<url>/g) === count(map, /<\/url>/g), 'each once')
}

console.log('At the door')
{
  const realFetch = globalThis.fetch
  const key = process.env.APIFOOTBALL_KEY
  process.env.APIFOOTBALL_KEY = 'test'
  delete process.env.PITCHSIDE_ADDRESS
  const today = guideDay(Date.now())
  const plus = (days: number) => new Date(Date.parse(`${today}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
  const game = row(4321, `${plus(2)}T17:30:00+00:00`, HULL, LIVERPOOL)
  const old = row(4322, `${plus(-9)}T17:30:00+00:00`, LIVERPOOL, HULL, { status: { long: '', short: 'FT', elapsed: 90 }, goals: [2, 2] })
  const asked: string[] = []
  let answers = true
  globalThis.fetch = (async (input: string | URL) => {
    const url = new URL(String(input))
    asked.push(url.pathname + url.search)
    const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })
    if (!url.host.includes('api-sports')) return json({ events: [] })
    if (!answers) return json({ errors: { requests: 'You have reached the request limit for the day' }, response: [] })
    const response = [game, old].filter((r) => (url.searchParams.has('id') ? String(r.fixture.id) === url.searchParams.get('id') : r.fixture.date.startsWith(url.searchParams.get('date')!)))
    return json({ errors: [], response })
  }) as typeof fetch
  const knock = async (query: string, method = 'GET', host = 'pitchside-multibrands1.vercel.app') => {
    const got = { status: 0, headers: {} as Record<string, string>, body: '' }
    const res = {
      setHeader: (k: string, v: string) => void (got.headers[k.toLowerCase()] = v),
      status: (code: number) => ((got.status = code), res),
      json: (body: unknown) => void (got.body = JSON.stringify(body)),
      send: (body: string) => void (got.body = body),
      end: () => undefined,
    }
    await handler({ method, url: `/api/game?${query}`, headers: { host } }, res)
    return got
  }
  forgetAnswers()
  forgetListings()
  const quiet = console.error
  console.error = () => undefined
  const slug = 'hull-city-vs-liverpool-4321'
  const right = await knock(`as=page&l=en&day=${plus(2)}&slug=${slug}`)
  expect(right.status === 200 && right.headers['x-robots-tag'] === 'noindex' && right.headers['content-type'].startsWith('text/html') && right.body.includes('<h1>Hull City vs Liverpool</h1>'), 'a game: its page, hidden for now', `${right.status} ${JSON.stringify(right.headers)}`)
  const before = asked.length
  await knock(`as=page&l=es&day=${plus(2)}&slug=${slug}`)
  expect(!asked.slice(before).some((u) => u.startsWith('/fixtures')), 'all the pages of a day share one list of its games')
  const wrongDay = await knock(`as=page&l=en&day=${plus(1)}&slug=${slug}`)
  expect(wrongDay.status === 308 && wrongDay.headers.location === `/soccer/${plus(2)}/${slug}`, 'a game that moved: on to its new day', `${wrongDay.status} ${wrongDay.headers.location}`)
  const played = await knock(`as=page&l=en&day=${plus(-9)}&slug=liverpool-vs-hull-city-4322`)
  expect(played.status === 200 && played.body.includes('was played on'), 'a game from last week still has its page')
  expect((await knock(`as=page&l=en&day=${plus(2)}&slug=nobody-99`)).status === 404 && (await knock('as=page&l=en&day=x&slug=y')).status === 404 && (await knock(`as=day&l=en&day=${plus(40)}`)).status === 404, 'nothing there: 404')
  const past = await knock(`as=day&l=es&day=${plus(-1)}`)
  expect(past.status === 308 && past.headers.location === '/futbol', "yesterday's page leads to today's")
  expect((await knock('as=day&l=en', 'HEAD')).status === 200 && (await knock('as=day&l=en', 'POST')).status === 405, 'a program may ask whether a page is there, and nobody may send anything')
  const robots = await knock('as=robots')
  expect(robots.body === 'User-agent: *\nDisallow:\n' && robots.headers['content-type'].startsWith('text/plain'), 'robots.txt hides nothing from a robot, so that it can read "noindex"')
  const map = await knock('as=map')
  expect(map.headers['content-type'].startsWith('application/xml') && map.body.includes(`/soccer/${plus(2)}/${slug}</loc>`) && !map.body.includes('4322'), 'the list of pages')
  process.env.PITCHSIDE_ADDRESS = 'https://pitchside.example'
  const [there, elsewhere] = [await knock(`as=page&l=en&day=${plus(2)}&slug=${slug}`, 'GET', 'pitchside.example'), await knock(`as=page&l=en&day=${plus(2)}&slug=${slug}`)]
  expect(!there.headers['x-robots-tag'] && elsewhere.headers['x-robots-tag'] === 'noindex' && (await knock('as=robots', 'GET', 'pitchside.example')).body.includes('Sitemap: https://pitchside.example/sitemap.xml'), 'with an address of its own, that one opens and no other')
  delete process.env.PITCHSIDE_ADDRESS
  forgetAnswers()
  answers = false
  const busy = await knock(`as=page&l=es&day=${plus(2)}&slug=${slug}`)
  expect(busy.status === 503 && busy.headers['cache-control'] === 'no-store' && busy.headers['retry-after'] === '600', 'when the source is in trouble: come back later, and nothing is kept')
  console.error = quiet
  globalThis.fetch = realFetch
  if (key === undefined) delete process.env.APIFOOTBALL_KEY
  else process.env.APIFOOTBALL_KEY = key
  forgetAnswers()
}
{
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')) as { rewrites: { source: string; destination: string }[] }
  const last = rewrites.findIndex((r) => r.destination === '/index.html')
  const places = ['/robots.txt', '/sitemap.xml', '/soccer', '/soccer/:day', '/soccer/:day/:slug', '/futbol', '/futbol/:day', '/futbol/:day/:slug'].map((source) => rewrites.findIndex((r) => r.source === source))
  expect(places.every((i) => i >= 0 && i < last), 'the addresses are taken before the app gets the rest')
  const worker = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
  expect(/soccer\|futbol/.test(worker) && worker.indexOf('soccer|futbol') < worker.indexOf("request.mode === 'navigate'"), 'and the phone never saves one of them as the app itself')
}

if (failed) {
  console.log(`\n${failed} check(s) failed`)
  process.exit(1)
}
console.log('\nAll page checks passed')
