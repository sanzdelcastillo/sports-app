/* Pitchside → what a chat shows for a shared game (Vercel serverless function).
     /api/game?id=1557532            the page a chat app reads: title, a line about the game, the address of the picture
     /api/game?id=1557532&as=png     the picture, 1200 by 630
     &l=es in Spanish, &l=fr in French · &c=mx whose channels · &z=America/Mexico_City whose clock
   Only the programs that make link previews are sent here (vercel.json knows them by name); a person who opens the same
   link gets the app. There is never a score on a card. When anything goes wrong the chat gets the app's own card.
     /api/game?as=day … as=page … as=map … as=robots     the pages for search engines, see _guide.js */

import { fileURLToPath } from 'node:url'
import { isCountry, isZone, languageOf, planCard } from './_app.js'
import { channelsFor, siteOf } from './_fan.js'
import { rowsOf } from './_games.js'
import { admit } from './_guard.js'
import { guide, isGuide } from './_guide.js'
import { ask, hasKey } from './_source.js'

const LIMITS = { perMinute: 120, perHour: 2000, perDay: 10_000 }
/** A kickoff or a channel may still change; the card may be this many seconds old. */
const FRESH = 1800

const FONTS = ['BarlowCondensed-Bold', 'BarlowCondensed-SemiBold', 'IBMPlexMono-Medium'].map((name) => fileURLToPath(new URL(`./_fonts/${name}.ttf`, import.meta.url)))

const escape = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function page({ language, title, description }, link, picture) {
  const [name, line] = [escape(title), escape(description)]
  return `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8">
<title>${name}</title>
<meta name="description" content="${line}">
<link rel="canonical" href="${escape(link)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pitchside">
<meta property="og:url" content="${escape(link)}">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${line}">
<meta property="og:image" content="${escape(picture)}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${name}">
<meta name="twitter:card" content="summary_large_image">
</head>
<body><h1>${name}</h1><p>${line}</p></body>
</html>
`
}

const PLAIN = { language: 'en', title: 'Pitchside: your week in soccer', description: 'Every game your teams play this week, in your time zone, and where to watch each one in the U.S., Canada and Mexico.' }

async function cardOf(query) {
  const id = query.get('id') || ''
  if (!/^\d{1,9}$/.test(id) || !hasKey()) return null
  const reply = await ask('fixtures', new URLSearchParams({ id }), 600)
  const row = reply.clean ? rowsOf(reply)[0] : null
  if (!row) return null
  const country = isCountry(query.get('c')) ? query.get('c') : 'us'
  const plan = planCard(row, { country, language: languageOf(query.get('l')) }, query.get('z'))
  if (!plan) return null
  const { found } = await channelsFor(plan.listings, country)
  return plan.write(found)
}

export default async function handler(req, res) {
  const query = new URL(req.url, 'http://localhost').searchParams
  if (isGuide(query.get('as'))) return guide(req, res, query)
  if (!admit(req, res, 'game', LIMITS)) return
  const site = siteOf(req)
  const picture = query.get('as') === 'png'
  let card = null
  let png = null
  try {
    card = await cardOf(query)
    if (card && picture) {
      const { Resvg } = await import('@resvg/resvg-js')
      png = new Resvg(card.svg, { font: { fontFiles: FONTS, loadSystemFonts: false, defaultFontFamily: 'Barlow Condensed' } }).render().asPng()
    }
  } catch (error) {
    console.error(`[game] no card: ${error instanceof Error ? error.message : error}`)
  }
  res.setHeader('cache-control', card && (png || !picture) ? `s-maxage=${FRESH}, stale-while-revalidate=${24 * 3600}` : 's-maxage=60')
  if (picture) {
    if (!png) {
      res.setHeader('location', `${site}/og.png`)
      res.status(302).end()
      return
    }
    res.setHeader('content-type', 'image/png')
    res.status(200).send(png)
    return
  }
  const asked = ['l', 'c', 'z'].flatMap((n) => (n === 'z' ? isZone(query.get(n)) : /^[a-z]{2}$/.test(query.get(n) || '')) ? [`${n}=${query.get(n)}`] : [])
  const id = /^\d{1,9}$/.test(query.get('id') || '') ? query.get('id') : ''
  const link = id ? `${site}/game/${id}${asked.length ? `?${asked.join('&')}` : ''}` : site
  res.setHeader('content-type', 'text/html; charset=utf-8')
  res.status(200).send(page(card ?? PLAIN, link, card ? `${site}/api/game?id=${id}&as=png${asked.map((one) => `&${one}`).join('')}` : `${site}/og.png`))
}
