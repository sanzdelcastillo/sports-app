/* Pitchside → the pages a search engine can read. What they say and how they look is in src/server/guide.ts; this file
   asks for the games and the channels, and decides whether anybody may find the pages.
     /soccer                                              today, in English (/futbol in Spanish, /fr/soccer in French)
     /soccer/2026-12-26                                   one of the days ahead
     /soccer/2026-12-26/hull-city-vs-liverpool-1557532    one game
     /sitemap.xml                                         the list of them all
   Search engines are told to leave the pages out until PITCHSIDE_ADDRESS holds the app's own web address, such as
   https://pitchside.example. From then on the pages at that address may be found, and copies at any other still may not. */

import { COUNTRY_LIST, gameIdIn, guideDay, guideRoot, languageOf, lostPage, planDay, planGame, sitemap } from './_app.js'
import { channelsFor, siteOf } from './_fan.js'
import { rowsOf } from './_games.js'
import { admit } from './_guard.js'
import { ask, hasKey, isKept, runningLow } from './_source.js'

const LIMITS = { perMinute: 120, perHour: 3000, perDay: 20_000 }
/** How many days have a page, today included. */
export const DAYS = 10
const DAY = /^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const SLUG = /^[a-z0-9-]{1,200}$/

const SORRY = {
  en: ['Busy right now. Please try again in a few minutes.', 'Open Pitchside'],
  es: ['Estamos ocupados. Intenta de nuevo en unos minutos.', 'Abrir Pitchside'],
  fr: ['Nous sommes débordés. Réessayez dans quelques minutes.', 'Ouvrir Pitchside'],
}

/** Which of our files answer here: /api/game?as=… */
export const isGuide = (as) => as === 'day' || as === 'page' || as === 'map' || as === 'robots'

/** The address to print on the pages, and whether this copy of them may be found. */
export function siteFor(req, chosen = process.env.PITCHSIDE_ADDRESS || '') {
  const here = siteOf(req)
  const own = chosen.trim().replace(/\/+$/, '')
  const address = own && !/^https?:\/\//.test(own) ? `https://${own}` : own
  return { address: address || here, open: Boolean(address) && address === here }
}

const dayAfter = (day, days = 1) => new Date(Date.parse(`${day}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)

/** Every game of a few U.S. Eastern days. A late game there is already on the next day's list, which is in UTC. */
async function rowsOn(from, days) {
  const lists = Array.from({ length: days + 1 }, (_, i) => new URLSearchParams({ date: dayAfter(from, i) }))
  if (runningLow() && lists.some((q) => !isKept('fixtures', q))) throw new Error("little of today's allowance is left")
  const answers = await Promise.all(lists.map((q) => ask('fixtures', q)))
  if (answers.some((a) => !a.clean)) throw new Error('the data source did not answer in full')
  return answers.flatMap(rowsOf)
}

/** The channels a page asks for, in each country. */
async function channels(page) {
  const found = {}
  let holes = 0
  await Promise.all(
    COUNTRY_LIST.map(async (country) => {
      const got = await channelsFor(page.listings[country], country)
      found[country] = got.found
      holes += got.holes
    }),
  )
  return { found, holes }
}

export async function guide(request, res, query) {
  // A program that only asks whether the page is there gets the same answer; the server leaves out the page itself.
  const req = request.method === 'HEAD' ? { method: 'GET', headers: request.headers, url: request.url } : request
  if (!admit(req, res, 'guide', LIMITS)) return
  const as = query.get('as')
  const site = siteFor(req)
  const send = (status, body, cache, type = 'text/html; charset=utf-8') => {
    if (!site.open) res.setHeader('x-robots-tag', 'noindex')
    res.setHeader('content-type', type)
    res.setHeader('cache-control', cache)
    res.status(status).send(body)
  }
  if (as === 'robots') return send(200, `User-agent: *\nDisallow:\n${site.open ? `\nSitemap: ${site.address}/sitemap.xml\n` : ''}`, 's-maxage=3600', 'text/plain; charset=utf-8')

  const tongue = languageOf(query.get('l'))
  const root = guideRoot(tongue)
  const moved = (path) => {
    res.setHeader('location', path)
    res.setHeader('cache-control', 's-maxage=3600')
    res.status(308).end()
  }
  const lost = () => send(404, lostPage(tongue, site), 's-maxage=600')
  const finish = async (page, cache) => {
    const { found, holes } = await channels(page)
    send(200, page.write(found, site), holes ? 's-maxage=60' : cache)
  }

  try {
    if (!hasKey()) throw new Error('no key for the football data')
    const today = guideDay(Date.now())
    const last = dayAfter(today, DAYS - 1)
    if (as === 'map') return send(200, sitemap(await rowsOn(today, DAYS), today, DAYS, site), 's-maxage=10800, stale-while-revalidate=86400', 'application/xml; charset=utf-8')

    const day = query.get('day') || today
    if (!DAY.test(day)) return lost()
    if (as === 'day') {
      if (day < today) return moved(root)
      if (day > last) return lost()
      // Little room for an old copy: after midnight "today" is another day.
      return await finish(planDay(await rowsOn(day, 1), day, tongue, today), 's-maxage=600, stale-while-revalidate=600')
    }

    const slug = query.get('slug') || ''
    const id = SLUG.test(slug) ? gameIdIn(slug) : ''
    if (!id) return lost()
    let page = day >= today && day <= last ? planGame(await rowsOn(day, 1), id, tongue) : null
    if (!page) {
      // It has moved to another day, or was played before today: the source knows it by its number.
      const reply = await ask('fixtures', new URLSearchParams({ id }), 3600)
      if (!reply.clean) throw new Error('the data source did not answer')
      page = planGame(rowsOf(reply), id, tongue)
    }
    if (!page) return lost()
    if (page.path !== `${root}/${day}/${slug}`) return moved(page.path)
    return await finish(page, 's-maxage=1800, stale-while-revalidate=7200')
  } catch (error) {
    console.error(`[guide] no page: ${error instanceof Error ? error.message : error}`)
    res.setHeader('retry-after', '600')
    const [sorry, open] = SORRY[tongue]
    send(503, `<!doctype html><html lang="${tongue}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pitchside</title><p>${sorry} <a href="/">${open}</a></p></html>`, 'no-store')
  }
}
