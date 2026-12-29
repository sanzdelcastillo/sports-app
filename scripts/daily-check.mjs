/* Asks the live app what a fan's phone asks it, and says in plain words what does not work.
     node scripts/daily-check.mjs            prints the report; ends with an error when something is wrong
   .github/workflows/daily-check.yml runs it every morning. When something is wrong it opens an issue, which GitHub
   mails to the owner, and closes it once everything works again. */
import { appendFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { claims, outletsIn } from '../api/_app.js'
import { SOURCES } from './read-schedules.mjs'

const SITE = process.env.PITCHSIDE_SITE || 'https://pitchside-multibrands1.vercel.app'
const DAY = 86_400_000
const HOUR = 3_600_000

/** Competitions that between them play almost every week of the year, by the data source's numbers. */
const LEAGUES = [39, 140, 135, 78, 61, 94, 88, 40, 2, 3, 848, 253, 262, 71, 128, 254, 307, 203, 188, 1, 4, 5, 9, 10, 13, 16]
/** Those whose U.S. channels are nearly always listed a few days ahead, under the listing's own names. */
const LISTED = { 39: 'eng.1', 140: 'esp.1', 135: 'ita.1', 2: 'uefa.champions', 253: 'usa.1' }
/** The robot reads the broadcasters' schedules twice a day and tests our channels every Monday. */
const SCHEDULES_GO_STALE = 3
const TEST_GOES_STALE = 9
/** How many days the lists of who shows what may go unread before someone should look at them again. */
const LISTS_GO_STALE = 60
/** How many days of games are laid beside those lists, and how long before a contract ends the check asks who is next. */
const GAMES_BESIDE_LISTS = 7
const CONTRACT_NOTICE = 14

const ymd = (at) => new Date(at).toISOString().slice(0, 10)
/** The listing files a game under its day on the U.S. East Coast. */
const easternDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(iso)).replaceAll('-', '')
const pause = (ms) => new Promise((go) => setTimeout(go, ms))

async function get(path, read = (r) => r.json()) {
  let trouble
  for (let tries = 1; tries <= 3; tries += 1) {
    try {
      const r = await fetch(`${SITE}${path}`, { signal: AbortSignal.timeout(30_000), headers: { 'user-agent': 'Pitchside daily check' } })
      if (r.ok) return await read(r)
      trouble = `it answered ${r.status}`
    } catch (error) {
      trouble = error instanceof Error && error.name === 'TimeoutError' ? 'it took more than 30 seconds' : 'it did not answer'
    }
    await pause(tries * 5000)
  }
  throw new Error(trouble)
}

/* Each looks at one answer and returns what is wrong with it, or nothing. */

export function gamesTrouble(week, now = Date.now()) {
  const rows = week?.response ?? []
  if (week?.missing?.length) return `the schedule has holes: nothing came for ${week.missing.join(', ')}`
  const ahead = rows.filter((g) => Date.parse(g.fixture.date) > now).length
  return ahead ? '' : 'the schedule shows no games at all in the next seven days, in any of the big competitions'
}

/** A game that began more than four hours ago is over. If most of them have no result, the scores have stopped. */
export function scoresTrouble(week, now = Date.now()) {
  const begun = (week?.response ?? []).filter((g) => {
    const since = now - Date.parse(g.fixture.date)
    return since > 4 * HOUR && since < 4 * DAY && !['PST', 'CANC', 'ABD', 'AWD', 'WO', 'TBD', 'SUSP', 'INT'].includes(g.fixture.status.short)
  })
  if (begun.length < 3) return ''
  const settled = begun.filter((g) => ['FT', 'AET', 'PEN'].includes(g.fixture.status.short) && g.goals.home !== null && g.goals.away !== null).length
  return settled / begun.length < 0.7 ? `only ${settled} of the last ${begun.length} games that ended have a final score` : ''
}

/** Too few games to judge says nothing: a quiet midweek is not a fault. */
export function channelsTrouble(events) {
  const named = events.filter((e) => e.names?.length).length
  if (events.length < 6) return ''
  return named / events.length < 0.4 ? `only ${named} of the ${events.length} big games in the next four days name their U.S. channel; most should by now` : ''
}

export function listsTrouble(source, now = Date.now()) {
  const days = [...source.matchAll(/reviewedOn: '(\d{4}-\d{2}-\d{2})'/g)].map((m) => Math.floor((now - Date.parse(m[1])) / DAY))
  const oldest = Math.max(...days)
  return oldest > LISTS_GO_STALE ? `nobody has read one of the lists of who shows what, or of prices, for ${oldest} days, and both change` : ''
}

/**
 * Does our list of who shows what hold? `list` is what it claims, `games` the games of the last days: the number of
 * their competition, and the outlets that the listings name for them. Three things are wrong: a claim the listings
 * contradict; one that nobody bears out, because no listing ever names a game of that competition and nobody has read
 * it up lately (that is how Portugal's league stood on the wrong service for months); and a contract about to end.
 */
export function claimsTrouble(list, games, now = Date.now()) {
  return list
    .flatMap((claim) => {
      const theirs = games.filter((g) => g.league === claim.number)
      const named = theirs.filter((g) => g.on.length)
      const borneOut = named.filter((g) => g.on.some((id) => claim.on.includes(id))).length
      const notes = []
      if (named.length >= 3 && borneOut < named.length / 2) {
        const others = named.flatMap((g) => g.on)
        const most = [...new Set(others)].sort((a, b) => others.filter((x) => x === b).length - others.filter((x) => x === a).length)[0]
        notes.push(`our list has ${claim.name} on ${claim.said}, but the listings name that for only ${borneOut} of its last ${named.length} games, and mostly say "${most}"`)
      } else if (!named.length && theirs.length >= 4 && !(claim.vouched && now - Date.parse(claim.vouched) < LISTS_GO_STALE * DAY)) {
        notes.push(`nobody bears out that ${claim.name} is on ${claim.said}: none of its last ${theirs.length} games is in the listings, and nobody has looked it up lately`)
      }
      if (claim.ends && now > Date.parse(claim.ends) - CONTRACT_NOTICE * DAY) notes.push(`the contract that puts ${claim.name} on ${claim.said} ends on ${claim.ends}, and our list does not say who has it next`)
      return notes
    })
    .join('; ')
}

/** `about` is what /api/broadcasts?about=checks answers. `expected` are the broadcasters whose schedules the robot knows. */
export function schedulesTrouble(about, now = Date.now(), expected = []) {
  const list = about?.schedules ?? []
  if (!list.length) return "the live app cannot read the broadcasters' schedules"
  const old = list.map((s) => ({ ...s, days: Math.floor((now - Date.parse(s.readAt)) / DAY) })).filter((s) => s.days >= SCHEDULES_GO_STALE)
  return [
    ...old.map((s) => `the schedule of ${s.by} has not been read for ${s.days} days, so its new channels are missing`),
    ...expected.filter((by) => !list.some((s) => s.by === by)).map((by) => `the schedule of ${by} cannot be read at all, so its channels are missing`),
  ].join('; ')
}

export function testTrouble(about, now = Date.now()) {
  const last = about?.tests?.[0]
  if (!last) return 'the weekly test of the channels has not run yet'
  const days = Math.floor((now - Date.parse(last.at)) / DAY)
  if (days >= TEST_GOES_STALE) return `the weekly test of the channels has not run for ${days} days`
  if (!last.wrong && last.right >= last.asked * 0.9) return ''
  return `the last weekly test found ${last.right} of ${last.asked} channels right. ${last.notes.slice(0, 5).join('. ')}`.replace(/\.$/, '')
}

/** The games of the last days in the competitions on our list, with the outlets the live app has for each of them. */
async function channelsLately(list, now) {
  const codes = new Map(list.map((c) => [c.number, c.code]))
  const { response } = await get(`/api/week?from=${ymd(now - GAMES_BESIDE_LISTS * DAY)}&to=${ymd(now)}&leagues=${[...codes.keys()].join(',')}`)
  const days = new Map()
  for (const g of response) {
    if (Date.parse(g.fixture.date) > now || ['PST', 'CANC', 'ABD', 'AWD', 'WO', 'TBD'].includes(g.fixture.status.short)) continue
    const day = easternDay(g.fixture.date)
    days.set(day, new Set([...(days.get(day) ?? []), codes.get(String(g.league.id))]))
  }
  const numbers = new Map(list.map((c) => [c.code, c.number]))
  const games = []
  // One day after the other: the free feed behind it is asked for a few competitions at a time.
  for (const [day, wanted] of days) {
    const { leagues } = await get(`/api/broadcasts?leagues=${[...wanted].sort().join(',')}&date=${day}`)
    for (const [code, events] of Object.entries(leagues ?? {})) games.push(...events.map((e) => ({ league: numbers.get(code), on: outletsIn(e.names) })))
  }
  return games
}

export async function check(now = Date.now()) {
  const results = []
  const run = async (name, ask) => {
    let trouble
    try {
      trouble = await ask()
    } catch (error) {
      trouble = error instanceof Error ? error.message : 'it did not answer'
    }
    results.push({ name, trouble: trouble || '' })
  }
  let week = null
  await run('The app opens', async () => ((await get('/', (r) => r.text())).includes('id="root"') ? '' : 'the page came back empty'))
  await run('Football data', async () => ((await get('/api/football/status')).response?.subscription?.active ? '' : 'the football data plan is not answering as an active plan'))
  await run('Schedule', async () => {
    week = await get(`/api/week?from=${ymd(now - 3 * DAY)}&to=${ymd(now + 6 * DAY)}&leagues=${LEAGUES.join(',')}`)
    return gamesTrouble(week, now)
  })
  await run('Scores', async () => (week ? scoresTrouble(week, now) : ''))
  await run('Channels', async () => {
    const soon = (week?.response ?? []).filter((g) => LISTED[g.league.id] && Date.parse(g.fixture.date) > now && Date.parse(g.fixture.date) < now + 4 * DAY)
    const days = new Map()
    for (const g of soon) {
      const day = easternDay(g.fixture.date)
      days.set(day, new Set([...(days.get(day) ?? []), LISTED[g.league.id]]))
    }
    const events = []
    for (const [day, slugs] of days) {
      const answer = await get(`/api/broadcasts?leagues=${[...slugs].sort().join(',')}&date=${day}`)
      events.push(...Object.values(answer.leagues ?? {}).flat())
    }
    if (soon.length >= 6 && !events.length) return `the list of U.S. channels has nothing for ${soon.length} big games in the next four days`
    return channelsTrouble(events)
  })
  let about = null
  await run("Broadcasters' own schedules", async () => schedulesTrouble((about = await get('/api/broadcasts?about=checks')), now, SOURCES.map((s) => s.by)))
  await run('Weekly test of the channels', async () => (about ? testTrouble(about, now) : ''))
  await run('Tables', async () => {
    const { seasons } = await get('/api/seasons')
    const table = await get(`/api/football/standings?league=39&season=${seasons['39']}`)
    const rows = table.response?.[0]?.league?.standings?.[0]?.length ?? 0
    return rows >= 18 ? '' : `the Premier League table has ${rows} clubs`
  })
  await run('Headlines', async () => {
    const { items } = await get('/api/news')
    const newest = Math.max(0, ...(items ?? []).map((i) => Date.parse(i.publishedAt) || 0))
    return now - newest < 36 * HOUR ? '' : 'the newest headline is more than a day and a half old'
  })
  await run('Calendar', async () => ((await get('/calendar.ics?teams=33,40,42,49,50,529,541&country=us', (r) => r.text())).includes('BEGIN:VEVENT') ? '' : 'the calendar that updates itself came back without games'))
  await run('Alerts and widget', async () => (Array.isArray((await get('/api/kickoffs?teams=33,40,42,49,50,529,541&country=us')).games) ? '' : 'the iPhone would get no kickoffs from the server'))
  const game = (week?.response ?? []).find((g) => Date.parse(g.fixture.date) > now)
  if (game) await run('Pictures of shared games', async () => ((await get(`/api/game?id=${game.fixture.id}&as=png`, async (r) => r.headers.get('content-type'))) === 'image/png' ? '' : 'the picture did not come back'))
  await run('Pages for search engines', async () => {
    const day = await get('/soccer', (r) => r.text())
    if (!day.includes('<h1>')) return "today's page came back empty"
    const link = /<h2><a href="([^"]+)"/.exec(day)?.[1]
    return !link || (await get(link, (r) => r.text())).includes('"@type":"SportsEvent"') ? '' : 'the page of a game came back empty'
  })
  await run('Lists of who shows what', async () => {
    const { readFileSync } = await import('node:fs')
    const unread = listsTrouble(['rights/us', 'rights/ca', 'rights/mx', 'prices'].map((name) => readFileSync(new URL(`../src/data/${name}.ts`, import.meta.url), 'utf8')).join('\n'), now)
    const list = claims()
    return [unread, claimsTrouble(list, await channelsLately(list, now), now)].filter(Boolean).join('; ')
  })
  return results
}

export function report(results, owner = '') {
  const broken = results.filter((r) => r.trouble)
  const fine = results.filter((r) => !r.trouble).map((r) => r.name)
  if (!broken.length) return `Everything works: ${fine.join(', ')}.\n`
  return `${owner ? `Good morning @${owner}. ` : ''}This morning's look at ${SITE} found ${broken.length === 1 ? 'something' : `${broken.length} things`} that ${broken.length === 1 ? 'does' : 'do'} not work.

${broken.map((r) => `- **${r.name}:** ${r.trouble}.`).join('\n')}

${fine.length ? `Working as usual: ${fine.join(', ')}.\n\n` : ''}What to do: open Claude and say "Pitchside's daily check found a problem", and paste the lines above. Trouble at a data source often passes by itself within a few hours; this note closes itself once everything works again.
`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const results = await check()
  if (process.env.REHEARSE === 'true') results.push({ name: 'Test message', trouble: 'nothing is broken, this only shows what a warning looks like' })
  const broken = results.filter((r) => r.trouble)
  for (const r of results) console.log(`${r.trouble ? 'WRONG' : 'ok   '} ${r.name}${r.trouble ? `: ${r.trouble}` : ''}`)
  const text = report(results, process.env.OWNER)
  if (process.env.REPORT) writeFileSync(process.env.REPORT, text)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `broken=${broken.map((r) => r.name).join(', ')}\n`)
  else if (broken.length) process.exitCode = 1
}
