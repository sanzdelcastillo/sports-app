/**
 * Pages a search engine can read, for a fan who asks it what channel a game is on: one for every game, with its channels
 * in three countries and its kickoff on five clocks, and one for every day with all of its games. The answer is in the
 * page itself, so nobody waits for an app to start. There is never a score on one.
 *
 * English pages live under /soccer, Spanish ones under /futbol and French ones under /fr/soccer. A day is the U.S.
 * Eastern calendar day, as in the TV listings.
 */
import { getLeague, isMappedProviderId, LEAGUES } from '../data/leagues'
import { PRICES } from '../data/prices'
import { BOOKS, COUNTRIES, type Country } from '../data/rights'
import { getTeam } from '../data/teams'
import { accessFor, currentBook, destinationsForFixture, listingNote, sureDestinations, sureOutlets, tongueOf } from '../data/watch'
import type { Fixture, WatchDestination } from '../domain/types'
import { priceLine } from '../lib/money'
import { leagueName, matchupOf } from '../lib/names'
import { derbyOf, roundLine } from '../lib/stakes'
import { formatKickoff, longDay } from '../lib/time'
import { andList, capital, count, language, locale, said, t, type Language, type Phrase } from '../lib/words'
import { isWanted, mapFixture, seasonLabel, type AfFixture } from '../services/apiFootball'
import { attachBroadcasts, listingsNeeded, type ListingEvent } from '../services/broadcasts'
import { setFan } from './calendar'

const DAY_MS = 24 * 60 * 60 * 1000
const EASTERN = 'America/New_York'
const ROOT: Record<Language, string> = { en: '/soccer', es: '/futbol', fr: '/fr/soccer' }
export const guideRoot = (tongue: Language): string => ROOT[tongue]
/** Each under its own name, at the top of the other pages. */
const TONGUES: Record<Language, string> = { en: 'English', es: 'Español', fr: 'Français' }
const LANGUAGES = Object.keys(ROOT) as Language[]
/** One address of each page for each language. */
const inEach = (path: (tongue: Language) => string) => Object.fromEntries(LANGUAGES.map((l) => [l, path(l)])) as Record<Language, string>
/** Whose channels come first on a page, by its language. */
const ORDER: Record<Language, Country[]> = { en: ['us', 'ca', 'mx'], es: ['mx', 'us', 'ca'], fr: ['ca', 'us', 'mx'] }
/** The clocks of a page, the two its readers use most first. */
const CLOCKS: Record<Language, [zone: string, label: Phrase][]> = {
  en: [
    [EASTERN, 'Eastern: New York, Toronto'],
    ['America/Los_Angeles', 'Pacific: Los Angeles, Vancouver'],
    ['America/Chicago', 'Central: Chicago, Winnipeg'],
    ['America/Denver', 'Mountain: Denver, Calgary'],
    ['America/Mexico_City', 'Mexico City'],
  ],
  es: [
    ['America/Mexico_City', 'Mexico City'],
    [EASTERN, 'Eastern: New York, Toronto'],
    ['America/Chicago', 'Central: Chicago, Winnipeg'],
    ['America/Denver', 'Mountain: Denver, Calgary'],
    ['America/Los_Angeles', 'Pacific: Los Angeles, Vancouver'],
  ],
  fr: [
    [EASTERN, 'Eastern: New York, Toronto'],
    ['America/Halifax', 'Atlantic: Halifax, Moncton'],
    ['America/Chicago', 'Central: Chicago, Winnipeg'],
    ['America/Denver', 'Mountain: Denver, Calgary'],
    ['America/Los_Angeles', 'Pacific: Los Angeles, Vancouver'],
  ],
}

/** Where the pages live, and whether search engines may show them yet. */
export interface Site {
  /** "https://pitchside.example", without a slash at the end. */
  address: string
  open: boolean
}

/** Every country's listings, each under "eng.1|20261226". */
export type Found = Record<Country, Record<string, ListingEvent[]>>

export interface GuidePage {
  /** The league-days whose channels are wanted in each country. */
  listings: Record<Country, { slug: string; day: string }[]>
  write: (found: Found, site: Site) => string
}

const speakFor = (country: Country, tongue: Language) => setFan({ country, language: tongue })

/** Do something in another language, and come back to this one. */
function inLanguage<T>(tongue: Language, job: () => T): T {
  const [was, where] = [language(), currentBook().country]
  speakFor(where, tongue)
  try {
    return job()
  } finally {
    speakFor(where, was)
  }
}

/* ---------- days, games and addresses ---------- */

/** The page a moment belongs to: its U.S. Eastern day, "2026-12-26". */
export const guideDay = (at: string | number | Date): string => formatKickoff(new Date(at).toISOString(), EASTERN).dateKey

const later = (day: string, days: number) => new Date(Date.parse(`${day}T12:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)

const NOBODY = new Set<string>()
const importance = new Map(Object.keys(LEAGUES).map((id, i) => [id, i]))

/** The games these pages are about: the competitions we know the channels of, past their qualifying rounds, by kickoff. */
function gamesOf(rows: AfFixture[], day?: string): Fixture[] {
  const games = new Map<string, Fixture>()
  for (const row of rows) {
    const game = isMappedProviderId(String(row.league.id)) && isWanted(row, NOBODY) ? mapFixture(row) : null
    if (game && (!day || guideDay(game.kickoffUtc) === day)) games.set(game.id, game)
  }
  const rank = (g: Fixture) => importance.get(g.leagueId) ?? 999
  return [...games.values()].sort((a, b) => a.kickoffUtc.localeCompare(b.kickoffUtc) || rank(a) - rank(b) || a.id.localeCompare(b.id))
}

const titleOf = (game: Fixture) => matchupOf(getTeam(game.homeTeamId), getTeam(game.awayTeamId))

const slugOf = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** "/soccer/2026-12-26/hull-city-vs-liverpool-1557532", in the language of the page. */
const pathOf = (game: Fixture, tongue: Language) => inLanguage(tongue, () => `${ROOT[tongue]}/${guideDay(game.kickoffUtc)}/${slugOf(titleOf(game))}-${game.id}`)

/** A day's page. Today has one address, whatever the date. */
const dayPath = (day: string, today: string, tongue: Language) => (day === today ? ROOT[tongue] : `${ROOT[tongue]}/${day}`)

/** The number at the end of a game's address. */
export const gameIdIn = (slug: string): string => /-(\d{1,9})$/.exec(slug)?.[1] ?? ''

/* ---------- writing a page ---------- */

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const STYLE = `
@font-face{font-family:'Barlow Condensed';font-weight:700;font-display:swap;src:url(/fonts/barlow-condensed-700.woff2) format('woff2')}
@font-face{font-family:'IBM Plex Sans';font-weight:400;font-display:swap;src:url(/fonts/ibm-plex-sans-400.woff2) format('woff2')}
@font-face{font-family:'IBM Plex Sans';font-weight:600;font-display:swap;src:url(/fonts/ibm-plex-sans-600.woff2) format('woff2')}
:root{color-scheme:light dark;--paper:#f3efe4;--hi:#fbf8f0;--ink:#121813;--muted:#565e57;--line:#d3cec0;--green:#0e3c29;--button:#0e3c29;--mark:#b07a10}
@media(prefers-color-scheme:dark){:root{--paper:#0e1411;--hi:#171f1a;--ink:#eceee8;--muted:#9ba59d;--line:#2c3630;--green:#a3dfbd;--button:#134a33;--mark:#e5a62e}}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.5 'IBM Plex Sans',-apple-system,'Segoe UI',sans-serif}
.page{max-width:720px;margin:0 auto;padding:16px 16px 48px}
a{color:var(--green)}
h1,h2,h3,.brand,.cta{font-family:'Barlow Condensed','Arial Narrow',sans-serif;font-weight:700;line-height:1.1}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:2px solid var(--ink);padding-bottom:4px}
.brand{display:flex;align-items:center;gap:8px;min-height:44px;font-size:28px;letter-spacing:.01em;text-transform:uppercase;text-decoration:none;color:var(--green)}
.brand b{color:var(--mark)}
.tongues{display:flex;gap:16px}
.tongues a{display:inline-flex;align-items:center;min-height:44px}
.trail{margin:8px 0 0;font-size:15px}
.trail a{display:inline-flex;align-items:center;min-height:44px}
h1{margin:6px 0 0;font-size:clamp(34px,9vw,48px);text-transform:uppercase;overflow-wrap:anywhere}
h2{margin:32px 0 12px;font-size:26px;text-transform:uppercase;color:var(--green)}
h3{margin:0;font-size:22px}
p{margin:8px 0 0}
.kind,.small{color:var(--muted);font-size:15px}
.lead{font-size:19px}
.card,.games>li{background:var(--hi);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin-top:10px}
.outlets,.games,.days,.more{list-style:none;margin:0;padding:0}
.outlets li{padding:10px 0 0}
.outlets strong{display:block}
table{width:100%;border-collapse:collapse}
th,td{text-align:left;padding:9px 0;border-top:1px solid var(--line);font-weight:400;vertical-align:top}
tr:first-child th,tr:first-child td{border-top:0}
td{text-align:right;font-weight:600;padding-left:12px}
.cta{display:flex;align-items:center;justify-content:center;min-height:52px;margin-top:24px;padding:12px 18px;border-radius:8px;background:var(--button);color:#fbf8f0;font-size:21px;text-decoration:none;text-align:center}
.days{display:flex;gap:8px;margin:16px -16px 0;padding:0 16px 6px;overflow-x:auto}
.days a,.days span{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:8px;background:var(--hi);text-decoration:none;font-weight:600;white-space:nowrap}
.days [aria-current]{background:var(--button);border-color:var(--button);color:#fbf8f0}
.more li{border-top:1px solid var(--line)}
.more a{display:block;padding:11px 0;font-weight:600;text-decoration:none}
.more span{text-decoration:underline}
.more small{display:block;color:var(--muted);font-size:15px;font-weight:400}
.games h2{margin:0;font-size:22px;text-transform:none}
.games h2 a{display:inline-flex;align-items:center;min-height:44px}
.games time{font-size:15px;font-weight:600}
.games .kind{margin:0}
dl{margin:8px 0 0}
dl div{display:flex;gap:10px;padding:3px 0}
dt{flex:0 0 112px;color:var(--muted)}
dd{margin:0}
footer{margin-top:36px;padding-top:12px;border-top:1px solid var(--line);color:var(--muted);font-size:15px}
footer a{display:inline-flex;align-items:center;min-height:44px;margin-right:16px}
@media(min-width:600px){.days{flex-wrap:wrap;margin-inline:0;padding-inline:0}}
@media(max-width:380px){td{padding-left:8px}}
`.replace(/\n/g, '')

/** The reader's own clock, when it is none of those on the page. Without a script the row simply is not there. French has its own way with "20 h" and "1er". */
const OWN_CLOCK = `(function(){try{var r=document.getElementById('own'),t=r.querySelector('time'),l=document.documentElement.lang,f=l==='fr',p=function(s){return s.toLowerCase().replace(/[\\s.,]/g,'')},m=new Date(t.dateTime).toLocaleString({es:'es-MX',fr:'fr-CA'}[l]||'en-US',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',hour12:!f}).replace(/ de /g,' ');if(f)m=m.replace(/(\\s)1(?=\\s[a-zéû])/,'$11er').replace(/(\\sh)\\s00$/,'$1');if([].some.call(r.parentNode.querySelectorAll('td'),function(d){return p(d.textContent)===p(m)}))return;t.textContent=m.charAt(0).toUpperCase()+m.slice(1);r.hidden=false}catch(e){}})()`

/** On a phone the row of days is wider than the screen: start at the day the page is about. */
const DAY_IN_SIGHT = `(function(){var d=document.querySelector('.days [aria-current]'),l=d&&d.closest('ul');if(l)l.scrollLeft=d.offsetLeft-(l.clientWidth-d.offsetWidth)/2})()`

interface Sheet {
  title: string
  description: string
  /** This page's address in each language. */
  paths: Record<Language, string>
  /** False for a page that would tell a stranger nothing: a game already played, or one no channel is known for. */
  useful: boolean
  body: string
  data?: object[]
  picture?: string
  script?: string
}

function sheet({ title, description, paths, useful, body, data = [], picture, script }: Sheet, site: Site): string {
  const tongue = language()
  const [name, line, link] = [escape(title), escape(description), escape(site.address + paths[tongue])]
  const others = LANGUAGES.filter((l) => l !== tongue)
  return `<!doctype html>
<html lang="${tongue}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${name} · Pitchside</title>
<meta name="description" content="${line}">
${site.open && useful ? '' : '<meta name="robots" content="noindex">\n'}<link rel="canonical" href="${link}">
${LANGUAGES.map((l) => `<link rel="alternate" hreflang="${l}" href="${escape(site.address + paths[l])}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${escape(site.address + paths.en)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="preload" href="/fonts/barlow-condensed-700.woff2" as="font" type="font/woff2" crossorigin>
<meta name="theme-color" content="#f3efe4" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0e1411" media="(prefers-color-scheme: dark)">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Pitchside">
<meta property="og:url" content="${link}">
<meta property="og:title" content="${name}">
<meta property="og:description" content="${line}">
<meta property="og:image" content="${escape(site.address + (picture ?? '/og.png'))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<style>${STYLE}</style>
${data.length ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body>
<div class="page">
<header class="top"><a class="brand" href="/"><img src="/favicon.svg" width="30" height="30" alt=""><span>Pitch<b>side</b></span></a><nav class="tongues" aria-label="${escape(t('Language'))}">${others.map((l) => `<a href="${escape(paths[l])}" hreflang="${l}" lang="${l}">${TONGUES[l]}</a>`).join('')}</nav></header>
<main>
${body}
</main>
<footer><p>${escape(t('Channels can change, so check before kickoff.'))} ${escape(t('Pitchside never shows the games itself and is not connected with any league, club or broadcaster.'))}</p><p><a href="${ROOT[tongue]}">${escape(t('Soccer on TV today'))}</a><a href="/sources">${escape(t('Where our data comes from'))}</a></p></footer>
</div>
${script ? `<script>${script}</script>\n` : ''}</body>
</html>
`
}

/** "Saturday, December 26", "sábado 26 de diciembre", "samedi 26 décembre". */
const wholeDay = (day: string) => {
  const text = new Intl.DateTimeFormat(locale(), { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))
  if (language() === 'en') return text
  const plain = text.replace(',', '')
  return language() === 'fr' ? plain.replace(' 1 ', ' 1er ') : plain
}

/** "Sat, Dec 26", for headings and buttons. */
const shortDay = (day: string) => formatKickoff(`${day}T12:00:00Z`, 'UTC').day

const onClock = (game: Fixture, clock: number) => formatKickoff(game.kickoffUtc, CLOCKS[language()][clock][0])
const hourUnknown = (game: Fixture) => game.statusDetail === 'Time TBD'
const isOver = (game: Fixture, now: Date) => game.status === 'final' || (game.status !== 'postponed' && new Date(game.kickoffUtc).getTime() < now.getTime() - 4 * 60 * 60 * 1000)

/** "12:30 PM Eastern · 9:30 AM Pacific". */
function clockLine(game: Fixture): string {
  if (game.status === 'postponed') return said(game.statusDetail ?? 'Postponed')
  if (hourUnknown(game)) return said('Time TBD')
  return t('{time} Eastern · {other} Pacific', { time: onClock(game, 0).clock, other: onClock(game, 1).clock })
}

/** Each country's own copy of the games, with the channels that country's listings name. */
function plan(games: Fixture[], tongue: Language) {
  const wanted = Object.fromEntries(
    COUNTRIES.map((country) => {
      speakFor(country, tongue)
      return [country, listingsNeeded(games)]
    }),
  ) as Record<Country, ReturnType<typeof listingsNeeded>>
  return {
    listings: Object.fromEntries(COUNTRIES.map((c) => [c, wanted[c].days])) as GuidePage['listings'],
    /** The games as one country sees them. What is read about them has to be read before the next country is asked. */
    seenFrom: <T>(country: Country, found: Found, read: (games: Fixture[]) => T): T => {
      speakFor(country, tongue)
      return read(attachBroadcasts(games, wanted[country].read(found[country] ?? {})))
    },
  }
}

/* ---------- one day ---------- */

/** Every game of a day, with its channels in the three countries. `today` is the U.S. Eastern day it is now. */
export function planDay(rows: AfFixture[], day: string, tongue: Language, today: string): GuidePage {
  const games = gamesOf(rows, day)
  const { listings, seenFrom } = plan(games, tongue)
  return {
    listings,
    write: (found, site) => {
      const where = Object.fromEntries(COUNTRIES.map((c) => [c, seenFrom(c, found, (seen) => seen.map((g) => sureOutlets(g, 4) || said(currentBook().noListing)))])) as Record<Country, string[]>
      speakFor(ORDER[tongue][0], tongue)
      const isToday = day === today
      const heading = isToday ? t('Soccer on TV today') : t('Soccer on TV, {day}', { day: shortDay(day) })
      const biggest = [...games].sort((a, b) => (importance.get(a.leagueId) ?? 999) - (importance.get(b.leagueId) ?? 999)).slice(0, 3)
      const description = games.length
        ? t('{games} on {day}, each with its kickoff and its channel in the U.S., Canada and Mexico: {some}.', { games: count(games.length, 'game'), day: wholeDay(day), some: biggest.map(titleOf).join(', ') })
        : t('No games on {day} in the competitions Pitchside follows.', { day: wholeDay(day) })
      const names: Record<Country, string> = { us: t('United States|button'), ca: t('Canada'), mx: t('Mexico') }
      const days = Array.from({ length: 8 }, (_, i) => later(today, i))
      const body = `<h1>${escape(heading)}</h1>
<p class="lead">${escape(games.length ? t('{games} on {day}, each with its channel in the U.S., Canada and Mexico.', { games: count(games.length, 'game'), day: wholeDay(day) }) : description)}</p>
<nav aria-label="${escape(t('Days'))}"><ul class="days">${days
        .map((d) => {
          const label = escape(d === today ? t('Today') : capital(shortDay(d)))
          return `<li>${d === day ? `<span aria-current="page">${label}</span>` : `<a href="${dayPath(d, today, tongue)}">${label}</a>`}</li>`
        })
        .join('')}</ul></nav>
<ul class="games">
${games
  .map(
    (g, i) => `<li><time datetime="${g.kickoffUtc}">${escape(clockLine(g))}</time>
<h2><a href="${pathOf(g, tongue)}">${escape(titleOf(g))}</a></h2>
<p class="kind">${escape(leagueName(g.leagueId))}</p>
<dl>${ORDER[tongue].map((c) => `<div><dt>${escape(names[c])}</dt><dd>${escape(where[c][i])}</dd></div>`).join('')}</dl></li>`,
  )
  .join('\n')}
</ul>
<a class="cta" href="/">${escape(t('See only your teams, on your clock'))}</a>`
      return sheet(
        {
          title: isToday ? t('Soccer on TV today, {day}', { day: shortDay(day) }) : heading,
          description,
          paths: inEach((l) => dayPath(day, today, l)),
          useful: games.length > 0,
          body,
          script: DAY_IN_SIGHT,
        },
        site,
      )
    },
  }
}

/* ---------- one game ---------- */

/** What an outlet is and what it costs, for somebody we know nothing about. */
function outletNote(d: WatchDestination, country: Country): string {
  if (d.id === 'other-tv') return t("Named in the listing for this game. We don't know this outlet well enough to say what it costs.")
  if (d.kind === 'free') return t('No subscription needed.')
  const list = andList(d.carriers ?? [])
  if (d.kind === 'linear' && !d.antenna) return list ? t('A TV channel. Carried by {list}.', { list }) : t('A TV channel. Needs an antenna or a TV package.')
  const price = PRICES[country].of[d.id]
  return [d.kind === 'linear' ? t('Broadcast TV. Free with an antenna.') : price ? `${priceLine(price, true)}.` : t('A subscription service.'), list ? t('Also inside {list}.', { list }) : ''].filter(Boolean).join(' ')
}

/** The channels of one game in one country: a card, a line for the first paragraph, and what a machine wants to know. */
function readPlace(game: Fixture, country: Country) {
  const access = accessFor(game, [])
  const known = access.state !== 'unknown'
  const outlets = !known ? [] : access.state === 'pending' ? destinationsForFixture(game, []).filter((d) => !d.some) : sureDestinations(game)
  const rows = outlets.map((d) => `<li><strong>${escape(d.name + tongueOf(d))}</strong>${escape(outletNote(d, country))}</li>`).join('')
  const intro = !known ? said(currentBook().noListing) : access.usual ? t('Usually here. Not confirmed for this game.') : access.state === 'pending' ? t('One of these. The broadcaster has not said which yet.') : ''
  const note = listingNote(game)
  return {
    known,
    sure: known && access.state !== 'pending' ? outlets.map((d) => d.name) : [],
    line: known
      ? t('In {place} it is on {channels}.', { place: said(currentBook().place), channels: access.state === 'pending' ? sureOutlets(game) : andList(outlets.slice(0, 4).map((d) => d.shortName + tongueOf(d))) })
      : t('No channel has been named in {place} yet.', { place: said(currentBook().place) }),
    brief: known ? sureOutlets(game, 3) : '',
    card: `<section class="card"><h3>${escape(said(currentBook().name))}</h3>${intro ? `<p>${escape(intro)}</p>` : ''}${rows ? `<ul class="outlets">${rows}</ul>` : ''}${note ? `<p class="small">${escape(note)}</p>` : ''}</section>`,
  }
}

/** Under the name of the game: "Premier League · Round 18 · MKM Stadium". */
function kindOf(game: Fixture): string {
  const round = /^(?:regular season|apertura|clausura|league stage|group stage) - (\d+)$/i.exec(game.round ?? '')?.[1]
  return [leagueName(game.leagueId), derbyOf(game) ?? '', round ? t('Round {n}', { n: round }) : '', game.venue].filter(Boolean).join(' · ')
}

function opening(game: Fixture, now: Date): string {
  const matchup = titleOf(game)
  const [first, second] = [onClock(game, 0), onClock(game, 1)]
  const day = wholeDay(first.dateKey)
  if (game.status === 'postponed') return t('{matchup} was due on {day}: {status}.', { matchup, day, status: said(game.statusDetail ?? 'Postponed').toLowerCase() })
  if (isOver(game, now)) return t('{matchup} was played on {day}. Pitchside has the lineups, the goals and the table.', { matchup, day })
  if (hourUnknown(game)) return t('{matchup} is planned for {day}. The time is not set yet.', { matchup, day })
  return t('{matchup} kicks off on {day} at {time} Eastern ({other} Pacific).', { matchup, day, time: first.clock, other: second.clock })
}

/** What a machine reads about a game: who plays, where, when, and on which channels. */
function gameData(game: Fixture, site: Site, link: string, picture: string, sure: Record<Country, string[]>, now: Date): object[] {
  const team = (id: string) => ({ '@type': 'SportsTeam', name: getTeam(id)?.name ?? '' })
  const status = game.status !== 'postponed' ? 'EventScheduled' : game.statusDetail === 'Cancelled' ? 'EventCancelled' : 'EventPostponed'
  const event = {
    '@type': 'SportsEvent',
    '@id': `${link}#game`,
    name: titleOf(game),
    sport: 'Soccer',
    // The day alone while the hour is not set.
    startDate: hourUnknown(game) ? guideDay(game.kickoffUtc) : game.kickoffUtc,
    eventStatus: `https://schema.org/${status}`,
    ...(game.venue ? { location: { '@type': 'Place', name: game.venue } } : {}),
    homeTeam: team(game.homeTeamId),
    awayTeam: team(game.awayTeamId),
    superEvent: { '@type': 'SportsEvent', name: `${leagueName(game.leagueId)} ${seasonLabel(getLeague(game.leagueId), game.season ?? '')}`.trim() },
    image: site.address + picture,
    url: link,
  }
  const services = COUNTRIES.flatMap((country) => sure[country].map((name) => ({ '@type': 'BroadcastService', name, areaServed: country.toUpperCase() })))
  if (!services.length || game.status === 'postponed' || hourUnknown(game) || isOver(game, now)) return [event]
  return [event, { '@type': 'BroadcastEvent', name: titleOf(game), isLiveBroadcast: true, startDate: game.kickoffUtc, broadcastOfEvent: { '@id': `${link}#game` }, publishedOn: services }]
}

/** One game's page. `rows` are all the games of its day, for the list at the end. Null when the game is not among them. */
export function planGame(rows: AfFixture[], id: string, tongue: Language, now = new Date()): (GuidePage & { path: string }) | null {
  const [game] = gamesOf(rows.filter((r) => String(r.fixture.id) === id))
  if (!game) return null
  const { listings, seenFrom } = plan([game], tongue)
  const paths = inEach((l) => pathOf(game, l))
  const day = guideDay(game.kickoffUtc)
  return {
    path: paths[tongue],
    listings,
    write: (found, site) => {
      const places = Object.fromEntries(COUNTRIES.map((c) => [c, seenFrom(c, found, ([seen]) => readPlace(seen, c))])) as Record<Country, ReturnType<typeof readPlace>>
      const order = ORDER[tongue]
      speakFor(order[0], tongue)
      const today = guideDay(now)
      const over = isOver(game, now)
      const ahead = !over && game.status !== 'postponed'
      const first = onClock(game, 0)
      const lead = opening(game, now)
      const picture = `/api/game?id=${game.id}&as=png&l=${tongue}&c=${order[0]}`
      const link = site.address + paths[tongue]
      const rounds = roundLine(game.round)
      const others = gamesOf(rows, day)
        .filter((g) => g.id !== game.id && !isOver(g, now))
        .sort((a, b) => Number(b.leagueId === game.leagueId) - Number(a.leagueId === game.leagueId))
        .slice(0, 8)
      const dayName = day === today ? t('Soccer on TV today') : t('Soccer on TV, {day}', { day: shortDay(day) })
      const dayLink = day < today ? ROOT[tongue] : dayPath(day, today, tongue)
      const body = `<nav class="trail" aria-label="${escape(t('Where you are'))}"><a href="${dayLink}">${escape(day < today ? t('Soccer on TV today') : dayName)}</a></nav>
<h1>${escape(titleOf(game))}</h1>
<p class="kind">${escape(kindOf(game))}</p>
<p class="lead">${escape(lead)}${ahead ? ` ${escape(places[order[0]].line)}` : ''}</p>
${ahead && rounds ? `<p>${escape(rounds)}</p>\n` : ''}${
        ahead
          ? `<h2>${escape(t('Where to watch'))}</h2>
${order.map((c) => places[c].card).join('\n')}
<p class="small">${escape(t('Prices are for the cheapest monthly plan with live soccer, as of {day}. Tax may be added.', { day: longDay(PRICES[order[0]].reviewedOn) }))}</p>
`
          : ''
      }${
        ahead && !hourUnknown(game)
          ? `<h2>${escape(t('Kickoff time'))}</h2>
<div class="card"><table>
${CLOCKS[tongue]
  .map(([zone, label]) => {
    const at = formatKickoff(game.kickoffUtc, zone)
    return `<tr><th scope="row">${escape(t(label))}</th><td><time datetime="${game.kickoffUtc}">${escape(`${capital(at.day)}, ${at.clock}`)}</time></td></tr>`
  })
  .join('\n')}
<tr id="own" hidden><th scope="row">${escape(t('Your clock'))}</th><td><time datetime="${game.kickoffUtc}"></time></td></tr>
</table></div>
`
          : ''
      }<a class="cta" href="/game/${game.id}">${escape(t('Open this game in Pitchside'))}</a>
<p class="small">${escape(t('Pitchside shows every game of your teams, on your clock, and which of your apps has it.'))}</p>
${
  others.length
    ? `<h2>${escape(t('More games that day'))}</h2>
<ul class="more">${others.map((g) => `<li><a href="${pathOf(g, tongue)}"><span>${escape(titleOf(g))}</span><small>${escape(`${clockLine(g)} · ${leagueName(g.leagueId)}`)}</small></a></li>`).join('')}</ul>
`
    : ''
}`
      const sure = Object.fromEntries(COUNTRIES.map((c) => [c, ahead ? places[c].sure : []])) as Record<Country, string[]>
      const brief = order.filter((c) => places[c].brief).map((c) => t('In {place}: {channels}.', { place: said(BOOKS[c].place), channels: places[c].brief }))
      return sheet(
        {
          title: ahead ? t('{matchup}: TV channel and time, {day}', { matchup: titleOf(game), day: first.monthDay }) : titleOf(game),
          description: [lead, ...(ahead ? brief : [])].join(' '),
          paths,
          useful: ahead && COUNTRIES.some((c) => places[c].known),
          body,
          picture,
          script: ahead && !hourUnknown(game) ? OWN_CLOCK : undefined,
          data: [
            ...gameData(game, site, link, picture, sure, now),
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: t('Soccer on TV today'), item: site.address + ROOT[tongue] },
                ...(day > today ? [{ '@type': 'ListItem', position: 2, name: dayName, item: `${site.address}${dayLink}` }] : []),
                { '@type': 'ListItem', position: day > today ? 3 : 2, name: titleOf(game), item: link },
              ],
            },
          ],
        },
        site,
      )
    },
  }
}

/* ---------- when there is no such page, and the list of all of them ---------- */

/** For an address that leads nowhere: say so, and offer today's games. */
export function lostPage(tongue: Language, site: Site): string {
  speakFor(ORDER[tongue][0], tongue)
  return sheet(
    {
      title: t('This game is not in our schedule'),
      description: t('It may have been called off, or the address may have a mistake.'),
      paths: ROOT,
      useful: false,
      body: `<h1>${escape(t('This game is not in our schedule'))}</h1>
<p class="lead">${escape(t('It may have been called off, or the address may have a mistake.'))}</p>
<a class="cta" href="${ROOT[tongue]}">${escape(t('Soccer on TV today'))}</a>`,
    },
    site,
  )
}

/** The list of pages a search engine reads: these days, and every game on them that somebody shows. */
export function sitemap(rows: AfFixture[], today: string, days: number, site: Site, now = new Date()): string {
  const last = later(today, days - 1)
  const shown = (game: Fixture) =>
    COUNTRIES.some((country) => {
      speakFor(country, 'en')
      return accessFor(game, []).state !== 'unknown'
    })
  const pages: Record<Language, string>[] = Array.from({ length: days }, (_, i) => later(today, i)).map((day) => inEach((l) => dayPath(day, today, l)))
  for (const game of gamesOf(rows)) {
    const day = guideDay(game.kickoffUtc)
    if (day < today || day > last || isOver(game, now) || game.status === 'postponed' || !shown(game)) continue
    pages.push(inEach((l) => pathOf(game, l)))
  }
  const link = (path: string) => escape(site.address + path)
  const entry = (paths: Record<Language, string>, tongue: Language) =>
    `<url><loc>${link(paths[tongue])}</loc>${LANGUAGES.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${link(paths[l])}"/>`).join('')}</url>`
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${pages.flatMap((paths) => LANGUAGES.map((l) => entry(paths, l))).join('\n')}
</urlset>
`
}
