/* What our server would send Apple during Liverpool's next game, written by its real code, for the walk on a simulated
   iPhone:  node .github/iphone/goal-payloads.mjs <folder> <phone's day, for the clock>
     goal.json  the alert about a goal      lock.json  how the lock screen goes on      game.txt  the game's number */
import { mkdirSync, writeFileSync } from 'node:fs'
import { gameOf, goalNote, liveState } from '../../api/_app.js'
import { alertPush } from '../../api/_push.js'

const SITE = 'https://pitchside-multibrands1.vercel.app'
const LIVERPOOL = 40
const folder = process.argv[2]
mkdirSync(folder, { recursive: true })

const [next] = (await (await fetch(`${SITE}/api/football/fixtures?team=${LIVERPOOL}&next=1`)).json()).response
const side = next.teams.home.id === LIVERPOOL ? 'home' : 'away'
const now = Date.now()
const fan = { country: 'us', language: process.env.WALK_LANGUAGE ?? 'en', voice: null }
const scored = { type: 'Goal', detail: 'Normal Goal', team: { id: LIVERPOOL }, player: { name: 'F. Wirtz' }, time: { elapsed: 23, extra: null } }
const at = (short, elapsed, goals, events = [], began = null) => ({
  ...next,
  fixture: { ...next.fixture, periods: { first: began, second: null }, status: { short, elapsed, extra: null } },
  goals: side === 'home' ? { home: goals, away: 0 } : { home: 0, away: goals },
  events,
})
const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date(next.fixture.date)).replaceAll('-', '')
const { leagues = {} } = await (await fetch(`${SITE}/api/broadcasts?leagues=eng.1&date=${day}`)).json()
const listings = Object.fromEntries(Object.entries(leagues).map(([slug, events]) => [`${slug}|${day}`, events]))

const first = at('1H', 23, 1, [scored])
const note = goalNote({ kind: 'goal', row: first, side, player: scored.player.name, minute: '23' }, gameOf(first), fan, listings)
writeFileSync(`${folder}/goal.json`, JSON.stringify(alertPush('x', note, String(next.fixture.id), now).body))
const began = Math.floor(now / 1000) - 22 * 60
writeFileSync(`${folder}/lock.json`, JSON.stringify([at('1H', 22, 0, [], began), at('1H', 23, 1, [scored], began), at('HT', 45, 1, [scored])].map((row) => liveState(row, fan, false, now))))
writeFileSync(`${folder}/game.txt`, String(next.fixture.id))
console.log(note.title, '/', note.body)
