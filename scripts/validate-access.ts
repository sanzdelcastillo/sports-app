/**
 * Checks the app's rules without a browser or a connection: channel labels, searches, tables, hidden scores, saved
 * choices, and what the server will and will not answer. Every fault found in the December 2026 audit has a check here,
 * so it cannot come back unnoticed.
 * Run: npm test
 */
import { readdirSync, readFileSync } from 'node:fs'
import { BOOKS, COUNTRIES, guessCountry } from '../src/data/rights'
import { accessFor, broadcastFromListing, coverageFor, destinationsForFixture, isKnownService, listingNote, mappedRouteIds, providerOf, setCountry, setVoice, voiceNow } from '../src/data/watch'
import { broadcastsFromNames, easternDay, listingSlugs, matchListings, nameScore } from '../src/services/broadcasts'
// @ts-expect-error plain JS function module
import { compact as compactListings } from '../api/broadcasts.js'
import type { DestinationId, Fixture, LeagueId } from '../src/domain/types'
import { currentChanges, diffWeek, mergeChanges, snapshotWeek } from '../src/lib/changes'
import { inkOn, isLightColor } from '../src/lib/color'
import { buildBill, cheapestSet } from '../src/lib/bill'
import { matchMinute, picksFor } from '../src/lib/freeTime'
import { DERBIES, derbyOf, roundLine, tableLine } from '../src/lib/stakes'
import { SPANISH } from '../src/words/es'
import { PRICES } from '../src/data/prices'
import { findClashes } from '../src/lib/conflicts'
import { buildIcs, downloadGames, escapeIcs } from '../src/lib/ics'
import { notificationId } from '../src/lib/alertText'
import { calendarLink } from '../src/lib/calendarLink'
import { buildWeekText } from '../src/lib/shareWeek'
import { dayChip, dayFromNow, dayWord, evening } from '../src/services/tonight'
import { planCalendar, planKickoffs } from '../src/server/calendar'
// @ts-expect-error plain JS function module
import { isUpToDate } from './build-server.mjs'
// @ts-expect-error plain JS function module
import { questions } from '../api/_fan.js'
import { buildWeek } from '../src/services/fixtures'
import { anyInPlay, applyLive, carryClocks, type LiveUpdate } from '../src/services/livescores'
import { eventDetail, mapLineups, mapStandings, placeOf, seasonFor, shapeOf, type StandingRow } from '../src/services/matchExtras'
import { mapFixture, statusOf, teamFromProvider, type AfFixture } from '../src/services/apiFootball'
import { CUP_CITIES, CUP_GAMES, CUP_GROUPS } from '../src/data/womensWorldCup'
import { cupRows, cupTree, roadFrom, sideLabel } from '../src/lib/cup'
import { inferStatus, involvesTeam, scoreLabel } from '../src/lib/status'
import { liveClockLabel } from '../src/components/LiveClock'
import { mapEvents, mapStats, type MatchEvent } from '../src/services/matchExtras'
import { worthOf } from '../src/lib/worth'
import { spokenGame } from '../src/lib/spoken'
import { scaleFor, stepFor } from '../src/lib/textSize'
import { mapLeaders, type RawLeader } from '../src/services/leaders'
import { absentees, mapMeetings, tally, type RawAbsence } from '../src/services/preview'
import { anythingFree, freeOn, shownOn, weekendDays } from '../src/services/tonight'
import { GUIDE, guideRows, OVER_FOR_NOW } from '../src/data/rights/guide'
import { FOLLOWABLE_COMPETITIONS, getLeague, isWomensLeague, leagueIdFromFollow } from '../src/data/leagues'
import { entryTitle, leagueForEntry, searchLeagues } from '../src/services/leagues'
import { followInterests, isForYou, isWomensStory, mentionsClub, playerWords, type Headline } from '../src/services/news'
// @ts-expect-error plain JS function module
import { mergeFeeds, parseRss, sizedPictures } from '../api/news.js'
// @ts-expect-error plain JS function module
import { admit, forgetVisitors, originAllowed, overLimit, remembered } from '../api/_guard.js'
// @ts-expect-error plain JS function module
import { CHECKED, fillFromChecked } from '../api/_listings.js'
// @ts-expect-error plain JS function module
import { addSchedule } from '../api/_schedules.js'
// @ts-expect-error plain JS function module
import { eastern, hourOf, readAll, readBein, readNbc, readTsn, tsnChannel } from './read-schedules.mjs'
// @ts-expect-error plain JS function module
import { ask as askSource, bodyIsClean, forgetAnswers, freshness, isAppQuestion } from '../api/_source.js'
// @ts-expect-error plain JS function module
import { publicStatus } from '../api/football.js'
// @ts-expect-error plain JS function module
import { readCalendar } from '../api/ics.js'
// @ts-expect-error plain JS function module
import { currentSeasons } from '../api/seasons.js'
// @ts-expect-error plain JS function module
import { daysBetween, pick, trim } from '../api/week.js'
import { FAMOUS } from '../src/data/famous'
import { canonicalFollow, followableTeams, getTeam, registerTeams, shortLabel, teamByProviderId } from '../src/data/teams'
import { searchLocal } from '../src/lib/teamSearch'
import { POPULAR_TABLES, searchClubTables, searchTables, tableButtons, yourTables } from '../src/lib/tableSearch'
import { countryName } from '../src/lib/text'
import { count, speak } from '../src/lib/words'
import { currentZone, dayLabel, formatKickoff, phoneZone, setZone, weekWindow, zoneName } from '../src/lib/time'
import { cityOf, isZone, zoneGroups } from '../src/lib/zones'
import { leagueName } from '../src/lib/names'
import { decodeSetup, encodeSetup } from '../src/lib/setupCode'
import { gameChatUrl, gameShareText } from '../src/lib/shareGame'
import { MOST_IN_PICTURE, weekendPlan } from '../src/lib/shareWeekend'
import { page } from '../api/game.js'
import { channelsTrouble, claimsTrouble, gamesTrouble, listsTrouble, report, schedulesTrouble, scoresTrouble, testTrouble } from './daily-check.mjs'
import { claims, outletsIn } from '../src/server/claims'
import { judge } from './channel-test'
import { planCard } from '../src/server/card'
import { ageFrom, injuryLine, isCountrySide, mapPlayerSeason, sumCareer, totals, wikiNameCandidates, type PlayerCompetitionStats } from '../src/services/players'

speak('en') // the Spanish has checks of its own: validate-words.ts

let failures = 0
function expect(condition: boolean, message: string) {
  if (condition) {
    console.log(`  ok   ${message}`)
  } else {
    failures += 1
    console.log(`  FAIL ${message}`)
  }
}

function fixture(id: string, leagueId: LeagueId, leagueName: string, status: Fixture['status'] = 'scheduled'): Fixture {
  return {
    id,
    leagueId,
    leagueName,
    kickoffUtc: '2026-09-19T14:00:00Z',
    venue: 'Test Ground',
    homeTeamId: 'ars',
    awayTeamId: 'che',
    homeScore: status === 'scheduled' ? null : 1,
    awayScore: status === 'scheduled' ? null : 0,
    status,
  }
}

const epl = fixture('epl-1', 'epl', 'Premier League')
const ucl = fixture('ucl-1', 'ucl', 'UEFA Champions League')
const buli = fixture('buli-1', 'bundesliga', 'Bundesliga')
const other = fixture('oth-1', 'other', 'Soccer')

/** The same game once the broadcaster has named its outlets. */
const listed = (f: Fixture, ...names: string[]): Fixture => ({ ...f, broadcasts: broadcastsFromNames(names) })

console.log('Access states: competition map (game not listed yet)')
expect(accessFor(epl, ['peacock']).state === 'pending', 'Premier League, not listed, Peacock only → not set yet (could be USA Network)')
expect(accessFor(epl, []).label === 'Peacock or USA Network · not set yet', 'pending label names both outlets')
expect(accessFor(epl, ['peacock', 'youtube-tv']).state === 'owned', 'Peacock + a package with USA Network → yours whichever it lands on')
expect(accessFor(epl, ['peacock', 'fubo']).state === 'pending', 'Fubo has no USA Network, so Peacock + Fubo still waits for the listing')
const freeBuli = listed(buli, 'Fandango')
expect(accessFor(freeBuli, []).state === 'free', 'Bundesliga on Fandango → free even with nothing ticked')
expect(accessFor(freeBuli, []).destination.shortName === 'Fandango', 'Bundesliga free destination is Fandango')
expect(accessFor(other, ['peacock', 'espn-plus']).state === 'unknown', 'unmapped competition → unknown regardless of apps')
expect(accessFor(ucl, ['paramount-plus']).state === 'owned', 'UCL + Paramount+ ticked → owned')
expect(accessFor(ucl, []).label === 'Needs Paramount+', 'missing label names the service')
const laliga = fixture('liga-1', 'laliga', 'La Liga')
const viaHulu = accessFor(laliga, ['hulu-live'])
expect(viaHulu.state === 'owned' && viaHulu.openName === 'ESPN+' && viaHulu.label === 'In your apps · ESPN+' && viaHulu.where === 'ESPN+ (with Hulu Live)', 'La Liga is yours through Hulu + Live TV, which includes ESPN+ — watched in the ESPN app')

console.log('A selected-games outlet never claims a game')
const someBuli = accessFor(buli, ['usa-network'])
expect(someBuli.state === 'pending' && someBuli.destination.id === 'fandango', 'ticking USA Network does not mark every Bundesliga game as yours')
expect(destinationsForFixture(buli, []).some((d) => d.id === 'usa-network' && d.some), 'USA Network is still shown as a selected-games option')

console.log('A guess is never told as a fact')
{
  const facup = fixture('cup-1', 'facup', 'FA Cup')
  const derby: Fixture = { ...fixture('por-1', 'primeira', 'Primeira Liga', 'live'), kickoffUtc: '2026-12-29T20:45:00Z' }
  // December 29, 2026: the app had Benfica v Sporting on Paramount+. It was on beIN SPORTS, which Fubo carries.
  const outlets = (f: Fixture) => destinationsForFixture(f, []).map((d) => d.id)
  expect(!outlets(derby).includes('paramount-plus') && !outlets(listed(derby, 'beIN SPORTS')).includes('paramount-plus'), "Portugal's league is not on Paramount+")
  const onTv = accessFor(listed(derby, 'beIN SPORTS'), ['fubo'])
  expect(onTv.label === 'In your apps · beIN' && onTv.openName === 'Fubo' && onTv.where === 'beIN (on Fubo)', 'a beIN game on TV is yours with Fubo, and the button opens Fubo')
  const inApp = accessFor(listed(derby, 'beIN SPORTS CONNECT'), ['fubo'])
  expect(inApp.label === 'In your apps · beIN CONNECT' && inApp.openName === 'beIN CONNECT' && /signed in with Fubo/.test(inApp.destination.note), "one that is only in beIN's own app opens that app, signed in with Fubo")
  expect(accessFor(derby, []).label === 'Needs beIN CONNECT' && accessFor(derby, ['bein']).state === 'owned' && accessFor(derby, ['bein-connect']).state === 'owned', 'with no listing at all it is still in that app, which has every game')
  expect(outlets(listed(derby, 'beIN SPORTS')).join() === 'bein,bein-connect', 'and both are named when it is on TV')

  const guess = accessFor(facup, [])
  expect(guess.state === 'pending' && guess.usual && guess.label === 'Usually on ESPN+' && guess.where === 'ESPN+ (not confirmed)', 'a usual home reads "usually" while nobody has named the game')
  expect(accessFor(facup, ['espn-plus']).label === guess.label && accessFor(facup, ['espn-plus']).state === 'pending', 'also for a fan who has it: it is not in their apps before somebody says so')
  expect(/^Usually here\. Not confirmed for this game\./.test(accessFor(facup, ['espn-plus']).destination.note) && /usual U\.S\. home/.test(listingNote(facup)), "and the game's page says why")
  const told = accessFor(listed(facup, 'ESPN+'), ['espn-plus'])
  expect(told.label === 'In your apps · ESPN+' && !told.usual && accessFor(listed(facup, 'ESPN+'), []).label === 'Needs ESPN+', 'once it is listed there, it says so plainly')
  expect(accessFor(ucl, []).label === 'Needs Paramount+' && listingNote(ucl) === 'Paramount+ has every game of this competition.' && /usual U\.S\. home/.test(listingNote(buli)), 'a service that has every game by contract needs no listing')
  expect(accessFor(buli, []).label === 'Usually on Fandango' && accessFor(buli, ['peacock']).label === 'Usually on Fandango', 'the Bundesliga: usually free, and a commentary in Spanish does not settle it for a fan who wants English')
  setVoice('es')
  expect(accessFor(buli, ['peacock']).label === 'In your apps · Peacock' && accessFor(buli, []).usual, 'but it does for one who wants Spanish and has Peacock')
  setVoice(null)

  expect(evening([facup], ['espn-plus']).yours.length === 0 && evening([facup], ['espn-plus']).elsewhere.length === 1, '"on your apps tonight" leaves a guess out')
  const { sure, maybe } = shownOn([facup, listed({ ...facup, id: 'cup-2' }, 'ESPN+')], 'espn-plus')
  expect(sure.map((f) => f.id).join() === 'cup-2' && maybe.map((f) => f.id).join() === 'cup-1', 'and what one app shows keeps the two apart')
  expect(buildWeekText([facup], [], { includeAccess: false }, new Date('2026-09-18T12:00:00Z')).includes('Watch: ESPN+ (not confirmed)'), 'a shared week says that it is not confirmed')
  expect(buildIcs([facup], null, 'My Week', new Date('2026-09-14T00:00:00Z')).includes('ESPN+ (not confirmed)'), 'and so does a calendar')
  const bill = buildBill([{ ...facup, kickoffUtc: '2027-01-09T15:00:00Z' }], ['espn-plus'], [], new Date('2026-12-29T12:00:00Z'))
  expect(bill.lines[0].games.length === 1 && bill.lines[0].advice === 'keep', 'the soccer bill is a sum about weeks ahead, so there a usual home counts')

  const seriea = (day: string): Fixture => ({ ...fixture('ita-1', 'seriea', 'Serie A'), kickoffUtc: `${day}T18:45:00Z` })
  expect(accessFor(seriea('2027-05-30'), []).label === 'Needs Paramount+' && accessFor(seriea('2027-08-21'), []).label === 'No U.S. listing yet', 'the day a contract is over, the list stops claiming that competition by itself')
  expect(['dfbpokal', 'saudipro', 'spfl', 'usopencup'].every((id) => accessFor(fixture('x', id as LeagueId, 'x'), ['espn-plus', 'fubo', 'paramount-plus']).state === 'unknown'), 'nothing is claimed where only some games are shown, or nobody has them')
  setCountry('ca')
  expect(accessFor(buli, ['dazn']).label === 'In your apps · DAZN' && !accessFor(buli, []).usual, 'in Canada, where no list names every game, the list of who shows what stays all there is')
  setCountry('us')
  const days = COUNTRIES.flatMap((c) => [...Object.entries(BOOKS[c].ends), ...Object.entries(BOOKS[c].vouched).map(([id, v]) => [id, v!.on] as const)].map(([id, day]) => [c, id, day] as const))
  expect(days.length > 10 && days.every(([c, id, day]) => /^20\d\d-\d\d-\d\d$/.test(day!) && BOOKS[c].map[id]?.length), 'every contract and every look-up on record is about a competition on the list')
}

console.log('Access states: listed for this game')
const onUsa = listed(epl, 'USA Net')
expect(accessFor(onUsa, ['peacock']).label === 'Needs USA Network', 'a USA Network game is not "in your apps" for a Peacock-only fan')
const usaViaYtv = accessFor(onUsa, ['youtube-tv'])
expect(usaViaYtv.state === 'owned' && usaViaYtv.label === 'In your apps · USA Network' && usaViaYtv.openName === 'YouTube TV', 'USA Network game is yours through YouTube TV, and the button opens YouTube TV')
expect(usaViaYtv.where === 'USA Network (on YouTube TV)', 'plain-words version says the channel and the package')
expect(accessFor(onUsa, ['fubo']).state === 'missing', 'Fubo does not carry USA Network')
expect(accessFor(onUsa, ['sling-blue']).state === 'owned' && accessFor(onUsa, ['sling-orange']).state === 'missing', 'Sling Blue has USA Network, Sling Orange does not')
expect(accessFor(listed(epl, 'Peacock'), ['peacock']).label === 'In your apps · Peacock', 'a Peacock game is yours with Peacock')
expect(accessFor(listed(epl, 'Peacock'), ['youtube-tv']).label === 'Needs Peacock', 'a Peacock-only game needs Peacock even with a TV package')
const onNbc = listed(epl, 'NBC', 'Tele')
expect(accessFor(onNbc, ['peacock']).state === 'owned' && accessFor(onNbc, ['peacock']).destination.id === 'peacock', 'NBC Premier League games also stream on Peacock')
expect(accessFor(onNbc, ['fubo']).destination.id === 'nbc', 'the same game is NBC through Fubo')
expect(accessFor(onNbc, ['peacock', 'fubo']).destination.id === 'peacock', 'with both, the app is offered before the TV channel')
const esOnly = accessFor(listed(epl, 'USA Net', 'Tele'), ['fubo'])
expect(esOnly.state === 'owned' && esOnly.label === 'In your apps · Telemundo (Spanish)', 'only the Spanish feed is yours → says so')
expect(accessFor(listed(epl, 'USA Net', 'Tele'), ['fubo', 'directv']).label === 'In your apps · USA Network', 'English beats Spanish when both are yours')
const strange = listed(epl, 'Some New Channel')
expect(accessFor(strange, ['peacock']).label === 'On Some New Channel' && accessFor(strange, ['peacock']).destination.id === 'other-tv', 'an outlet we do not know is shown by its listed name')
expect(accessFor(listed(laliga, 'ESPN Deportes', 'ESPN+'), ['espn-unlimited']).label === 'In your apps · ESPN+', 'ESPN Unlimited includes ESPN+')
const friendly = { ...fixture('fr-1', 'l10', 'Friendlies'), homeTeamId: 'usa-test', awayTeamId: 'che' }
expect(accessFor(listed(friendly, 'TNT'), ['hbo-max']).openName === 'HBO Max', 'a TNT game is yours through HBO Max')
expect(accessFor(listed(friendly, 'TNT'), ['fubo']).state === 'missing', 'Fubo has no TNT')

console.log('Listings feed helpers')
expect(broadcastFromListing('USA Net')?.id === 'usa-network' && broadcastFromListing('CBSSN')?.id === 'cbs-sports' && broadcastFromListing('Tele')?.id === 'telemundo', 'feed names map to our outlets')
expect(broadcastFromListing('  ') === null, 'blank names are dropped')
expect(easternDay('2026-12-06T00:30:00Z') === '20261205', 'a 7:30 pm ET kickoff files under that Eastern day')
expect(listingSlugs(epl).join() === 'eng.1' && listingSlugs(friendly).join() === 'fifa.friendly' && listingSlugs(other).length === 0, 'league codes: known, friendlies, none')
expect(listingSlugs({ leagueId: 'nwsl', leagueName: 'NWSL' }).length === 1 && listingSlugs({ leagueId: 'l666', leagueName: 'Friendlies Women' }).length === 2, "women's leagues and friendlies are looked up too")
expect(nameScore('Bournemouth', 'AFC Bournemouth') === 1 && nameScore('Brighton', 'Brighton & Hove Albion') === 1, 'short and long club names agree')
expect(nameScore('Atlético Madrid', 'Atletico Madrid') === 1 && nameScore('Bayern München', 'Bayern Munich') === 1, 'accents and spellings agree')
expect(nameScore('Manchester United', 'Manchester City') < 1 && nameScore('Arsenal', 'Chelsea') === 0, 'different clubs do not agree')
const fxA = { ...fixture('m-1', 'epl', 'Premier League'), homeTeamId: 'ars', awayTeamId: 'che', kickoffUtc: '2026-12-13T14:00:00Z' }
const fxB = { ...fixture('m-2', 'epl', 'Premier League'), homeTeamId: 'liv', awayTeamId: 'mun', kickoffUtc: '2026-12-13T14:00:00Z' }
const feed = [
  { date: '2026-12-13T14:00Z', home: 'Liverpool', away: 'Manchester United', names: ['USA Net'] },
  { date: '2026-12-13T14:00Z', home: 'Arsenal', away: 'Chelsea', names: ['Peacock'] },
  { date: '2026-12-13T16:30Z', home: 'Aston Villa', away: 'Everton', names: ['NBC'] },
]
const paired = matchListings([fxA, fxB], feed)
expect(paired.get('m-1')?.names[0] === 'Peacock' && paired.get('m-2')?.names[0] === 'USA Net', 'two games at the same kickoff get their own listings')
expect(matchListings([fxA], [feed[2]]).size === 0, 'a game at another time is not matched')
expect(matchListings([fxA], [{ date: '2026-12-13T14:00Z', home: 'Liverpool', away: 'Chelsea', names: ['NBC'] }, feed[0]]).size === 0, 'one right club and one wrong club is not a match')
const listingRows = compactListings({ events: [{ date: '2026-12-13T19:00Z', competitions: [{ competitors: [{ homeAway: 'home', team: { displayName: 'Crystal Palace' } }, { homeAway: 'away', team: { displayName: 'Manchester United' } }], broadcasts: [{ market: 'national', names: ['USA Net'] }], geoBroadcasts: [{ media: { shortName: 'USA Net' }, region: 'us' }] }] }, { date: 'x' }] })
expect(listingRows.length === 1 && listingRows[0].home === 'Crystal Palace' && listingRows[0].names.join() === 'USA Net', 'the listings endpoint keeps teams, kickoff and de-duplicated outlets')

console.log('Coverage roll-up')
const cov = coverageFor([epl, ucl, freeBuli, other, listed(epl, 'Peacock')], ['peacock'])
expect(cov.total === 5, 'total counts every fixture')
expect(cov.owned === 1 && cov.free === 1 && cov.missing === 1 && cov.pending === 1 && cov.unknown === 1, 'one of each state')
expect(cov.gaps.length === 1 && cov.gaps[0].shortName === 'Paramount+' && cov.gaps[0].games === 1, 'gap names Paramount+ once')

console.log('Share text')
const text = buildWeekText([listed(epl, 'Peacock'), freeBuli, fixture('done', 'epl', 'Premier League', 'final')], ['peacock'], { includeAccess: true })
expect(text.includes('Peacock (in your apps)'), 'share text marks owned games')
expect(text.includes('Fandango (free)'), 'share text marks free games')
expect(!text.includes('done'), 'share text skips finished games')
expect(!/\b1\s*[–-]\s*0\b/.test(text), 'share text never includes a score')
const plain = buildWeekText([ucl, onUsa], ['youtube-tv'], { includeAccess: false })
expect(!plain.includes('(not in your apps)') && !plain.includes('YouTube TV'), 'includeAccess=false drops personal notes and the sender\'s TV package')
const onThree = listed(epl, 'USA Net', 'Telemundo', 'Peacock')
const senders: DestinationId[][] = [[], ['peacock'], ['telemundo'], ['youtube-tv']]
expect(new Set(senders.map((apps) => buildWeekText([onThree], apps, { includeAccess: false }))).size === 1, 'and then the text is the same whichever apps the sender has')
expect(buildWeekText([epl], ['peacock'], { includeAccess: true }).includes('Peacock or USA Network (channel not set yet)'), 'share text is honest about a game with no listing yet')

console.log('News pictures')
const feedXml = `<rss><channel>
<item><title><![CDATA[One]]></title><link>https://example.com/a?x=1&amp;y=2</link><pubDate>Sun, 13 Dec 2026 23:23:53 GMT</pubDate><media:thumbnail width="240" height="135" url="https://ichef.bbci.co.uk/ace/standard/240/cpsprodpb/33a7/live/abc.jpg"/></item>
<item><title>Two</title><link>https://example.com/b</link><enclosure type="image/jpg" url="https://e2.365dm.com/26/12/1920x1080/skysports-x_1.jpg?2026" length="1" /></item>
<item><title>Three</title><link>https://example.com/c</link><enclosure type="audio/mpeg" url="https://example.com/pod.mp3" /></item>
<item><title>Four</title><link>https://example.com/d</link><media:thumbnail url="http://insecure.example.com/p.jpg"/></item>
<item><title>Five</title><link>https://example.com/e</link><media:content medium="image" url="https://cdn.example.com/photo?id=5&amp;w=600"/></item>
</channel></rss>`
const stories = parseRss(feedXml, 'Test')
expect(stories.length === 5 && stories[0].link === 'https://example.com/a?x=1&y=2', 'headlines still parse, links still decode')
expect(stories[0].image === 'https://ichef.bbci.co.uk/ace/standard/320/cpsprodpb/33a7/live/abc.jpg.webp' && stories[0].imageLarge === 'https://ichef.bbci.co.uk/ace/standard/800/cpsprodpb/33a7/live/abc.jpg.webp', 'a BBC picture comes in a row size and a top-story size, in the lighter format')
expect(sizedPictures('https://ichef.bbci.co.uk/images/ic/480xn/p0pqm949.png').image === 'https://ichef.bbci.co.uk/images/ic/320xn/p0pqm949.png.webp', "the BBC's other picture address is resized the same way")
expect(stories[1].image === 'https://e2.365dm.com/26/12/384x216/skysports-x_1.jpg?2026' && stories[1].imageLarge === 'https://e2.365dm.com/26/12/768x432/skysports-x_1.jpg?2026', 'a Sky picture is shrunk from its 1920px original')
expect(stories[2].image === null && stories[2].imageLarge === null, 'a podcast attachment is not a picture')
expect(stories[3].image === null, 'a picture on an insecure (http) address is left out')
expect(stories[4].image === 'https://cdn.example.com/photo?id=5&w=600' && stories[4].imageLarge === stories[4].image, 'a picture from an unknown server passes through unchanged')

console.log('Names with accents')
expect(isForYou({ title: 'Odegaard double leads Arsenal to victory', link: 'x', source: 'x', publishedAt: null }, [{ words: playerWords({ name: 'M. Ødegaard' }) }]), 'a headline spelled "Odegaard" finds the player stored as "Ødegaard"')

console.log('Rights map hygiene, country by country')
for (const country of COUNTRIES) {
  const b = BOOKS[country]
  setCountry(country)
  expect(/^\d{4}-\d{2}-\d{2}$/.test(b.reviewedOn), `${b.name}: the list has the day it was last checked`)
  expect(new Set(b.providers.map((p) => p.id)).size === b.providers.length, `${b.name}: no service is listed twice`)
  expect(b.providers.every((p) => p.url.startsWith('https://')), `${b.name}: every service has a secure address`)
  expect(mappedRouteIds().every((id) => providerOf(id)), `${b.name}: every outlet in the competition map is a service the fan can see`)
  expect(
    Object.entries(b.carriedBy).every(([id, carriers]) => providerOf(id as DestinationId) && (carriers ?? []).every((c) => providerOf(c) && providerOf(c)!.kind !== 'linear')),
    `${b.name}: every channel is carried only by known apps or TV packages`,
  )
}
for (const old of ['apple-tv-mls', 'peacock', 'espn-plus', 'paramount-plus', 'bein', 'univision', 'dazn', 'fox', 'usa-network', 'nbc', 'cbs-sports', 'fandango'] as DestinationId[]) {
  expect(isKnownService(old), `saved tick "${old}" from the earlier version still means something`)
}

console.log('Canada and Mexico')
expect(guessCountry('America/Toronto') === 'ca' && guessCountry('America/Mexico_City') === 'mx' && guessCountry('America/New_York') === 'us' && guessCountry('Europe/Madrid') === 'us', 'a first guess of the country from the time zone')
const inCountry = (country: 'us' | 'ca' | 'mx', f: Fixture, mine: DestinationId[] = []) => {
  setCountry(country)
  const a = accessFor(f, mine)
  const said = { ...a, note: listingNote(f), all: destinationsForFixture(f, mine) }
  setCountry('us')
  return said
}
const peacockGame = { ...epl, broadcasts: broadcastsFromNames(['Peacock']) }
expect(inCountry('ca', peacockGame).destination.id === 'fubo' && !inCountry('ca', peacockGame).all.some((d) => d.id === 'peacock'), 'Canada: the Premier League is on Fubo, and a U.S. listing never leaks in')
expect(inCountry('ca', peacockGame, ['dazn-plus']).state === 'owned', 'Canada: DAZN+ covers the Premier League through Fubo Sports')
expect(inCountry('ca', ucl, ['dazn']).label === 'In your apps · DAZN', 'Canada: the Champions League is on DAZN')
expect(inCountry('ca', ucl, ['cable-ca']).state === 'missing', 'Canada: selected Champions League games on TSN never count as the whole competition')
expect(inCountry('mx', peacockGame, ['hbo-max']).state === 'pending' && inCountry('mx', peacockGame, ['hbo-max']).label === 'HBO Max or FOX One', 'Mexico: two services share the Premier League, so one of them alone is not a yes')
expect(inCountry('mx', peacockGame, ['hbo-max', 'fox']).state === 'owned', 'Mexico: with both of them, every Premier League game is covered')
expect(/share the competition in Mexico/.test(inCountry('mx', peacockGame).note), 'Mexico: the game page says the two services share it')
const homeOf = (name: string) => ({ ...fixture(`mx-${name}`, 'ligamx', 'Liga MX'), homeTeamId: teamFromProvider({ id: 990000 + name.length * 7 + name.charCodeAt(0), name, country: 'Mexico' }).id })
expect(inCountry('mx', homeOf('Guadalajara Chivas')).destination.id === 'prime-video', 'Mexico: Chivas at home is on Prime Video')
expect(inCountry('mx', homeOf('Club America'), ['cable-mx']).state === 'owned', 'Mexico: América at home is on TUDN with a pay-TV package')
expect(inCountry('mx', homeOf('Tigres UANL')).label === 'Free on Azteca 7', 'Mexico: Tigres at home is free on Azteca 7')
expect(inCountry('mx', homeOf('Club Queretaro')).destination.id === 'fox', 'Mexico: Querétaro at home is on FOX One')
expect(inCountry('mx', homeOf('Leon')).destination.id === 'fox' && inCountry('mx', homeOf('Atletico San Luis')).destination.id === 'disney-plus', 'Mexico: León on FOX One, San Luis on Disney+')
expect(inCountry('us', peacockGame, ['peacock']).state === 'owned', 'back in the U.S., the listing for the game counts again')
const onTsn = (...names: string[]) => listed(laliga, ...names)
expect(inCountry('ca', laliga, ['tsn-plus']).label === 'In your apps · TSN Premium' && inCountry('ca', laliga, ['cable-ca']).label === 'TSN or TSN Premium · not set yet', 'Canada: TSN Premium has all of La Liga; the TSN channels may get a game')
expect(inCountry('ca', onTsn('TSN Premium'), ['cable-ca']).label === 'Needs TSN Premium' && inCountry('ca', onTsn('TSN4'), ['cable-ca']).label === 'In your apps · TSN4' && inCountry('ca', onTsn('TSN4')).label === 'Needs TSN', "Canada: TSN's own schedule says which, down to the number of the channel")
expect(inCountry('ca', onTsn('TSN3/4'), ['tsn-plus']).where === 'TSN3/4 (on TSN Premium)' && /^From the TSN schedule/.test(inCountry('ca', { ...laliga, broadcasts: broadcastsFromNames(['TSN4'], 'TSN', '2026-12-22') }).note), 'Canada: and the game page says who said so')

console.log('The U.S. clubs of Liga MX, and Peacock in Spanish')
{
  const mxAtHome = (name: string, mine: DestinationId[] = [], ...names: string[]) => inCountry('us', names.length ? listed(homeOf(name), ...names) : homeOf(name), mine)
  expect(['Guadalajara Chivas', 'Tigres UANL', 'FC Juarez'].every((c) => mxAtHome(c).label === 'Needs Peacock (Spanish)' && mxAtHome(c, ['peacock']).label === 'In your apps · Peacock (Spanish)'), 'Chivas, Tigres and Juárez at home: Peacock has every one, in Spanish')
  expect(mxAtHome('Tigres UANL', ['fubo']).state === 'owned' && mxAtHome('Tigres UANL', ['youtube-tv']).label === 'Telemundo or Universo · not set yet', 'with a TV package it depends on whether it carries both channels')
  expect(/^Peacock has this game whatever happens/.test(inCountry('us', homeOf('Tigres UANL')).note) && /^The broadcaster has not said/.test(inCountry('us', homeOf('Atlas')).note), 'and the game page says which part is settled')
  expect(mxAtHome('Club Necaxa', ['fox']).label === 'In your apps · FOX Deportes (Spanish)', 'Necaxa at home is on FOX')
  expect(['Monterrey', 'Club Tijuana', 'Santos Laguna', 'Club America', 'Leon'].every((c) => mxAtHome(c, ['univision']).label === 'ViX or TUDN · not set yet' && mxAtHome(c, ['univision', 'youtube-tv']).state === 'owned'), 'the other fourteen are on ViX or on TUDN, and ViX alone is not a yes')
  expect(mxAtHome('Cruz Azul', ['univision'], 'TUDN').state === 'missing' && mxAtHome('Leon', ['univision'], 'TUDN', 'ViX').state === 'owned', 'until TelevisaUnivision says which')
  const seriea = fixture('ita-1', 'seriea', 'Serie A')
  expect(inCountry('us', seriea, ['peacock']).label === 'In your apps · Peacock (Spanish)' && inCountry('us', listed(seriea, 'Paramount+'), ['peacock']).label === 'In your apps · Peacock (Spanish)', 'every Serie A game is on Peacock in Spanish, whatever the listing names')
  expect(inCountry('us', seriea, ['peacock', 'paramount-plus']).label === 'In your apps · Paramount+', 'and a fan with both gets the one in English first')
  expect(accessFor(epl, ['peacock']).label.startsWith('Peacock or USA Network') && !/Spanish/.test(accessFor(listed(epl, 'Peacock'), ['peacock']).label), 'the Premier League there stays in English')
  expect(destinationsForFixture(listed(seriea, 'Paramount+'), []).filter((d) => !d.some).map((d) => d.id).join() === 'paramount-plus,peacock', 'nothing else is claimed')
}

console.log('Why a game matters')
{
  const club = (n: number, name: string) => teamFromProvider({ id: 970000 + n, name, country: 'England' }).id
  const sides = ['Alfa', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel'].map((name, i) => ({ id: club(i, name), number: String(970000 + i), name }))
  const table = (points: number[], more: Partial<Record<number, Partial<StandingRow>>> = {}): StandingRow[] =>
    points.map((p, i) => ({ teamProviderId: sides[i].number, team: sides[i].name, rank: i + 1, played: 15, won: 0, drawn: 0, lost: 0, goalDiff: 0, points: p, form: 'WDLWD', note: i < 2 ? 'Promotion - Champions League (League phase)' : i > 5 ? 'Relegation - Second' : undefined, ...more[i] }))
  const says = (a: number, b: number, rows: StandingRow[], mine: number[] = [], round = 'Regular Season - 16') => tableLine({ ...fixture('st', 'epl', 'Premier League'), homeTeamId: sides[a].id, awayTeamId: sides[b].id, round }, rows, new Set(mine.map((i) => sides[i].id)))
  const usual = table([33, 31, 29, 25, 20, 14, 12, 5])
  expect(says(0, 1, usual) === 'First against second, 2 points apart.' && says(1, 0, table([33, 33, 29, 25, 20, 14, 12, 5])) === 'First against second, level on points.', 'first against second')
  expect(says(1, 4, usual) === 'As it stands, a win takes Bravo to the top of the table.' && says(2, 4, table([32, 31, 29, 25, 20, 14, 12, 5])) === 'As it stands, a win brings Charlie level with Alfa at the top.', 'to the top only when the points alone settle it, level when they do not')
  expect(says(5, 0, usual) === 'As it stands, a win puts Alfa 5 points clear at the top.', 'how far clear')
  expect(says(3, 6, table([40, 31, 29, 25, 20, 14, 12, 5])) === 'As it stands, a win lifts Golf out of the relegation places.' && !/relegation/.test(says(3, 6, table([40, 31, 29, 25, 20, 15, 12, 5])) ?? ''), 'out of the relegation places, and not when that would take goals')
  expect(says(2, 4, table([40, 31, 29, 25, 20, 14, 12, 5])) === 'As it stands, a win takes Charlie into the places for the Champions League.', 'into the places for the big cup')
  expect(says(3, 2, table([40, 31, 28, 27, 20, 14, 12, 5], { 3: { form: 'WWWWW' } })) === 'Delta have won their last five league games.' && says(4, 7, table([40, 31, 27, 25, 20, 14, 12, 2], { 7: { form: 'LDLLD' } })) === 'Hotel are without a win in their last five league games.', 'a run of five')
  expect(says(4, 3, table([40, 34, 30, 26, 25, 24, 12, 5])) === '4th against 5th, one point apart.' && says(5, 2, table([50, 40, 30, 26, 25, 24, 12, 5])) === 'Charlie are 3rd, Foxtrot 6th.', 'neighbours in the table, and the plain places when there is nothing else')
  expect(/Bravo/.test(says(0, 3, usual, [3]) ?? 'Bravo') === false && /Golf|Foxtrot/.test(says(6, 0, usual, [6]) ?? ''), "the fan's own side is spoken of first")
  expect(says(0, 1, usual.map((r) => ({ ...r, played: 3 }))) === null && says(0, 1, []) === null, 'nothing while the season is young, or without a table')
  const twice = [...usual.map((r) => ({ ...r, group: 'Liga MX: Apertura' })), ...usual.map((r) => ({ ...r, played: 0, points: 0, group: 'Liga MX: Clausura' }))]
  expect(says(0, 1, twice, [], 'Clausura - 1') === null && says(0, 1, twice, [], 'Apertura - 9') !== null, 'Liga MX: the table of the tournament being played')
  expect(roundLine('Final') === 'The final. The winner takes the trophy.' && roundLine('Semi-finals') === 'A place in the final is at stake.' && roundLine('Round of 16') === 'A place in the quarterfinals is at stake.' && roundLine('3rd Round') === 'A place in the next round is at stake.' && roundLine('Regular Season - 16') === null && roundLine('League Stage - 7') === null && roundLine('Group A - 1') === null, 'cup rounds, and no guess about anything else')
  const derby = (a: string, b: string) => derbyOf({ homeTeamId: teamByProviderId(a)!.id, awayTeamId: teamByProviderId(b)!.id })
  expect(derby('541', '529') === 'El Clásico' && derby('47', '42') === 'The North London derby' && derby('42', '49') === 'A London derby' && derby('42', '40') === null, 'a derby by its name, whoever is at home')
  expect(DERBIES.every(([a, b, name]) => a !== b && Object.hasOwn(SPANISH.phrases, name)), 'every derby has its Spanish')
}

console.log("The Women's World Cup")
{
  const letters = Object.keys(CUP_GROUPS)
  const pairs = new Set(CUP_GAMES.filter((g) => g.stage.length === 1).map((g) => [g.home, g.away].sort().join()))
  expect(CUP_GAMES.length === 64 && pairs.size === 48 && letters.length === 8 && letters.every((l) => CUP_GROUPS[l].length === 4 && CUP_GAMES.filter((g) => g.stage === l).every((g) => CUP_GROUPS[l].includes(g.home) && CUP_GROUPS[l].includes(g.away))), 'eight groups of four, everyone against everyone once, 64 games')
  expect(CUP_GAMES.every((g, i) => g.n === i + 1 && CUP_CITIES[g.city] && !Number.isNaN(Date.parse(g.kickoffUtc))) && CUP_GAMES[0].kickoffUtc === '2027-06-24T19:00:00.000Z' && CUP_GAMES[63].kickoffUtc === '2027-07-25T19:00:00.000Z', 'every game has its number, its hour and its city')
  const slots = CUP_GAMES.filter((g) => g.stage === 'R16').flatMap((g) => [g.home, g.away])
  expect(slots.length === 16 && letters.every((l) => slots.includes(`1${l}`) && slots.includes(`2${l}`)), 'the first two of each group go through, each to one game')
  const leads = cupTree().flatMap((half) => [half.semi, ...half.quarters.flatMap((q) => [q.game, ...q.from])])
  expect(leads.length === 14 && new Set(leads.map((g) => g.n)).size === 14 && roadFrom('H')[0].game.n === 56 && roadFrom('H')[1].rival === '1G', 'the bracket holds together from the round of 16 to the final')
  const usa = CUP_GAMES.filter((g) => g.home === 'USA' || g.away === 'USA').map((g) => `${formatKickoff(g.kickoffUtc, 'America/New_York').day} ${formatKickoff(g.kickoffUtc, 'America/New_York').clock} ${CUP_CITIES[g.city].city}`)
  expect(usa.join(' | ') === 'Mon, Jun 28 8:00 PM Porto Alegre | Sun, Jul 4 3:00 PM São Paulo | Thu, Jul 8 8:00 PM Brasília', 'the U.S. games, on the East Coast')
  const row = (venue: string | null, home = 17892, away = 1718) => ({ fixture: { id: 1656959, date: '2027-06-28T18:00:00+00:00', venue: { name: venue }, status: { short: 'NS', elapsed: null } }, league: { id: 8, name: 'World Cup - Women', country: 'World', season: 2027, round: 'Group Stage - 1' }, teams: { home: { id: home, name: 'Philippines W' }, away: { id: away, name: 'USA W' } }, goals: { home: null, away: null } }) as unknown as AfFixture
  expect(mapFixture(row(null))!.kickoffUtc === '2027-06-29T00:00:00.000Z' && /Porto Alegre/.test(mapFixture(row(null))!.venue) && mapFixture(row('Estádio Beira-Rio'))!.kickoffUtc === '2027-06-28T18:00:00.000Z', "the source's stand-in hour gives way to the real one, until it names the stadium itself")
  const seen = cupRows([mapFixture(row(null))!]).filter((r) => r.fixture)
  expect(seen.length === 1 && seen[0].game.n === 15 && sideLabel('P1') === 'Austria or El Salvador' && sideLabel('W49') === 'Winner of game 49' && sideLabel('2B') === 'Second in Group B', 'its games are found in the source, and open places are named by who can take them')
}

console.log('I have two hours')
{
  const now = Date.parse('2026-12-26T14:00:00Z')
  const at = (id: string, time: string, more: Partial<Fixture> = {}): Fixture => ({ ...fixture(id, 'other', 'Soccer'), homeTeamId: 'ars', awayTeamId: 'che', kickoffUtc: `2026-12-26T${time}:00Z`, ...more })
  const pick = (games: Fixture[], hours: number, kept: Fixture[] = [], follows: string[] = []) => picksFor(games, kept, follows, now, hours, now)
  const [whole] = pick([at('w', '14:05')], 2)
  expect(whole.fit === 'whole' && whole.minutes === 115 && pick([at('w', '14:20')], 2)[0].fit === 'first' && pick([at('w', '14:20')], 2)[0].minute === 83, 'a game that fits, and one the fan has to leave')
  const on = pick([at('l', '13:00', { status: 'live', liveMinute: 44, livePeriod: '2H' })], 1)[0]
  expect(on.fit === 'rest' && on.minute === 44 && pick([at('l', '13:00', { status: 'live', liveMinute: 45, livePeriod: 'HT' })], 1)[0].minute === null, 'a game that has begun, by its own clock')
  expect(pick([at('late', '15:45')], 2).length === 0 && pick([at('late', '15:45')], 3)[0].fit === 'first' && pick([at('over', '11:00', { status: 'final' })], 2).length === 0, 'too little of a game is not offered, nor one that is over')
  const other = at('o', '14:00', { homeTeamId: 'liv', awayTeamId: 'mci' })
  expect(pick([other, at('mine', '14:10')], 2, [], ['che'])[0].fixture.id === 'mine', "the fan's own team comes first")
  const saved = at('s', '09:00', { status: 'final', homeScore: 3, awayScore: 3 })
  expect(pick([], 2, [saved])[0].saved && pick([], 2, [saved])[0].fit === 'whole' && pick([], 1, [saved])[0].fit === 'first' && pick([saved], 2, [saved]).length === 1, 'a game kept for later can start whenever the fan does')
  expect(matchMinute(30) === 30 && matchMinute(55) === null && matchMinute(80) === 63 && matchMinute(140) === 90, 'minutes on the clock of the game, half-time left out')
}

console.log('My soccer bill')
{
  const now = new Date('2026-12-22T12:00:00Z')
  const on = (id: string, leagueId: LeagueId, day: string, ...names: string[]): Fixture => ({ ...fixture(id, leagueId, leagueId), kickoffUtc: `${day}T15:00:00Z`, ...(names.length ? { broadcasts: broadcastsFromNames(names) } : {}) })
  const ahead = [on('b1', 'ucl', '2027-01-19'), on('b2', 'epl', '2026-12-26', 'USA Net'), on('b3', 'epl', '2026-12-27', 'NBC'), on('b4', 'epl', '2027-01-16'), on('b5', 'laliga', '2027-01-03', 'ESPN+'), on('b6', 'bundesliga', '2027-01-09'), on('b7', 'ucl', '2027-02-16'), on('b8', 'facup', '2027-02-13')]
  const of = (mine: DestinationId[], follows: string[] = []) => buildBill(ahead, mine, follows, now)
  const line = (mine: DestinationId[], id: DestinationId, follows: string[] = []) => of(mine, follows).lines.find((l) => l.id === id)!
  const two = of(['peacock', 'paramount-plus'])
  expect(two.games.length === 6 && two.owned === 2 && two.free === 1 && two.missing === 2 && two.pending === 1, 'thirty days of games, by who has them')
  expect(two.cost === 21.98 && two.lines.length === 2 && line(['peacock'], 'peacock').only === 1 && line(['peacock'], 'peacock').maybe === 1, 'what it costs, what only that app has, and what could still land there')
  expect(line(['espn-plus', 'espn-unlimited'], 'espn-plus').advice === 'spare' && line(['espn-plus'], 'espn-plus').advice === 'keep', 'an app inside another one is one too many')
  const quiet = buildBill(ahead.filter((f) => f.id !== 'b1'), ['paramount-plus'], [], now).lines[0]
  expect(quiet.advice === 'rest' && quiet.next?.id === 'b7', 'nothing next month: it can rest until the day of its next game')
  expect(line(['apple-tv-mls'], 'apple-tv-mls', ['league:mls']).awaited === 'mls' && line(['apple-tv-mls'], 'apple-tv-mls', ['league:epl']).awaited === null, 'between two seasons it says so, instead of promising an empty year')
  expect(two.extras[0].games > 0 && two.extras.every((e, i, all) => i === 0 || (all[i - 1].price?.monthly ?? 1e9) / all[i - 1].games <= (e.price?.monthly ?? 1e9) / e.games), 'what to add: the most games for the money first')
  expect(two.cheapest!.ids.join() === 'peacock,paramount-plus,espn-plus,sling-blue' && two.cheapest!.cost === 81.96 && two.cheapest!.games === 5, 'the cheapest way to have it all covers a game whose channel is not set on both of them')
  expect(cheapestSet([{ certain: 0b011, options: [] }, { certain: 0b110, options: [] }], [5, 9, 5]) === 0b010 && cheapestSet([{ certain: 0b001, options: [0b010, 0b100] }], [20, 5, 5]) === 0b110, 'one dear service can beat two cheap ones, and two cheap ones a dear one')
  setCountry('mx')
  const inMexico = buildBill([on('m1', 'laliga', '2027-01-03'), on('m2', 'ucl', '2027-01-19')], ['hbo-max'], [], now)
  setCountry('us')
  expect(inMexico.unsold.games === 1 && inMexico.unsold.on.join() === 'sky-mx' && inMexico.cheapest!.ids.join() === 'fox,hbo-max' && inMexico.lines[0].advice === 'wait', 'Mexico: a service without a price of its own is named, not priced')
  expect(COUNTRIES.every((c) => Object.keys(PRICES[c].of).every((id) => BOOKS[c].providers.some((p) => p.id === id && ['subscription', 'bundle'].includes(p.kind)))), 'every price belongs to a service of that country')
}

console.log('Commentary: English, Spanish or either')
{
  const both = listed(epl, 'USA Net', 'Tele')
  const heard = (voice: 'en' | 'es' | 'fr' | 'any' | null, f: Fixture, mine: DestinationId[] = []) => {
    setVoice(voice)
    const a = accessFor(f, mine)
    setVoice(null)
    return a.label
  }
  expect(heard('es', both, ['youtube-tv']) === 'In your apps · Telemundo' && heard('en', both, ['youtube-tv']) === 'In your apps · USA Network', 'one game, two commentaries: the one the fan picked goes first')
  expect(heard(null, both, ['youtube-tv']) === 'In your apps · USA Network', 'until they pick, it follows the language of the app')
  expect(heard('es', both) === 'Needs Telemundo' && heard('en', both) === 'Needs USA Network' && heard('any', both) === 'Needs USA Network', 'the same for a fan who has neither')
  expect(heard('es', both, ['usa-network']) === 'In your apps · USA Network', 'what a fan has still beats what they would rather hear')
  expect(heard('any', listed(epl, 'Tele', 'USA Net'), ['youtube-tv']) === 'In your apps · Telemundo (Spanish)', '"either" takes whichever is listed first, and still says when it is in Spanish')
  const twoVoices = listed(laliga, 'ESPN Deportes', 'ESPN+')
  expect(heard('es', twoVoices) === 'Needs ESPN+' && heard('es', twoVoices, ['espn-unlimited']) === 'In your apps · ESPN+', 'La Liga on ESPN+ comes in both, so it counts as Spanish too')
  expect(/^Commentary in English or Spanish\. /.test(destinationsForFixture(laliga, [])[0].note), 'and its line on the game page says so')
  expect(heard('fr', both, ['youtube-tv']) === 'In your apps · USA Network' && heard('es', { ...laliga }, ['peacock']) === 'Needs ESPN+', 'a language nobody offers here changes nothing')
  setCountry('ca')
  setVoice('fr')
  const ligaInFrench = destinationsForFixture(laliga, ['cable-ca']).map((d) => d.id).join()
  expect(voiceNow() === 'fr' && ligaInFrench === 'tsn,tsn-plus,rds', 'Canada: French can be picked, and selected games still come after the sure ones')
  setVoice('es')
  expect(voiceNow() === 'en', 'Canada: Spanish cannot')
  setVoice(null)
  setCountry('us')
  expect(decodeSetup(encodeSetup({ follows: ['ars'], subscribed: [], watchLater: [], hideScores: false, voice: 'any' }))?.voice === 'any' && decodeSetup(encodeSetup({ follows: ['ars'], subscribed: [], watchLater: [], hideScores: false }))?.voice === undefined, 'the choice moves to another phone with the rest')
}

console.log('Free games, one app, and who shows what')
{
  const onNbc = listed({ ...epl, id: 'n1' }, 'NBC')
  const onUsa = listed({ ...epl, id: 'n2' }, 'USA Net')
  const open = { ...epl, id: 'n3' }
  const all = [onNbc, onUsa, open, freeBuli, listed({ ...laliga, id: 'n4' }, 'ESPN+')]
  expect(freeOn(freeBuli)?.id === 'fandango' && freeOn(buli) === null, 'free on an app once it is listed there, and no promise before')
  expect(freeOn(onNbc)?.id === 'nbc' && freeOn(onNbc)?.antenna === true, 'or on broadcast TV with an antenna')
  expect(freeOn(onUsa) === null && freeOn(open) === null, 'a cable game is not free, nor is one whose channel is not set')
  const peacock = shownOn(all, 'peacock')
  expect(peacock.sure.map((f) => f.id).join() === 'n1' && peacock.maybe.map((f) => f.id).join() === 'n3', 'Peacock: what it has for certain, and what it may still get')
  expect(shownOn(all, 'youtube-tv').sure.map((f) => f.id).join() === 'n1,n2' && shownOn(all, 'youtube-tv').maybe.length === 1, 'a TV package: the games on the channels it carries')
  expect(shownOn([{ ...onNbc, status: 'final' }], 'peacock').sure.length === 0, 'finished games are not on any list')
  const at = (iso: string) => weekendDays(new Date(iso)).join()
  expect(at('2026-12-22T17:00:00Z') === '2026-12-25,2026-12-26,2026-12-27' && at('2026-12-26T17:00:00Z') === '2026-12-26,2026-12-27' && at('2026-12-27T17:00:00Z') === '2026-12-27', 'the weekend is Friday to Sunday, and what is left of it once it has begun')
  setCountry('ca')
  expect(!anythingFree(), 'Canada has no free games on the list, so nothing promises any')
  setCountry('us')
  expect(anythingFree(), 'the U.S. does')
  const inGuide = new Set([...GUIDE.flatMap((g) => g.ids), ...OVER_FOR_NOW])
  const mapped = Object.values(BOOKS).flatMap((b) => [...Object.entries(b.map).filter(([, r]) => r?.length).map(([id]) => id), ...Object.keys(b.byClub)])
  expect(mapped.every((id) => inGuide.has(id)), `"who shows what" leaves out nothing the app knows (missing: ${mapped.filter((id) => !inGuide.has(id)).join() || 'none'})`)
  const rowsOf = (c: 'us' | 'ca' | 'mx') => GUIDE.flatMap((g) => guideRows(BOOKS[c], g))
  const row = (c: 'us' | 'ca' | 'mx', id: string) => rowsOf(c).find((r) => r.league === id)?.lines
  expect(row('us', 'epl')![0].either.join() === 'peacock,usa-network' && row('ca', 'ucl')![0].all.join() === 'dazn' && row('mx', 'laliga')![0].all.join() === 'sky-mx', 'the Premier League in the U.S., the Champions League in Canada, La Liga in Mexico')
  expect(GUIDE.every((g) => g.ids.every((id) => leagueName(id) !== 'Soccer')), 'every competition on the list has its name')
  expect(row('mx', 'ligamx')!.length === 9 && row('mx', 'ligamx')!.at(-1)!.clubs!.length === 0 && row('us', 'nwsl')![0].varies, 'Liga MX club by club, and the NWSL game by game')
  const known = (c: 'us' | 'ca' | 'mx') => new Set(BOOKS[c].providers.map((p) => p.id))
  expect((['us', 'ca', 'mx'] as const).every((c) => rowsOf(c).every((r) => r.lines.every((l) => [...l.all, ...l.either, ...l.some].every((id) => known(c).has(id))))), 'every outlet on the list is one the app can name')
}

console.log('Before a game, and top scorers')
{
  const side = (id: number, name: string, winner: boolean | null = null) => ({ id, name, winner })
  const met = (id: number, date: string, home: [number, string], away: [number, string], score: [number, number], short = 'FT', winner?: 'home' | 'away') => ({
    fixture: { id, date, status: { long: '', short, elapsed: 90 } },
    league: { id: 39, name: 'Premier League', country: 'England', season: 2025, round: 'Regular Season - 1' },
    teams: { home: side(...home, winner === 'home'), away: side(...away, winner === 'away') },
    goals: { home: score[0], away: score[1] },
  })
  const [ars, che]: [number, string][] = [[42, 'Arsenal'], [49, 'Chelsea']]
  const past = mapMeetings(
    [
      met(1, '2024-01-01T15:00:00Z', ars, che, [2, 0]),
      met(2, '2025-03-01T15:00:00Z', che, ars, [1, 1], 'PEN', 'away'),
      met(3, '2026-05-01T15:00:00Z', che, ars, [3, 2]),
      met(4, '2026-09-19T14:00:00Z', ars, che, [9, 9]),
      { ...met(5, '2026-08-01T15:00:00Z', ars, che, [0, 0], 'CANC'), goals: { home: null, away: null } },
    ] as never,
    { id: '4', kickoffUtc: '2026-09-19T14:00:00Z' },
  )
  expect(past.map((m) => m.game.id).join() === '3,2,1', 'past meetings: newest first, without the game itself and without one that was never played')
  expect(past[1].onPens === 'away' && past[0].onPens === undefined, 'a shootout says who came through')
  expect(JSON.stringify(tally(past, 'ars')) === '{"home":1,"draws":1,"away":1}' && JSON.stringify(tally(past.slice(0, 1), 'che')) === '{"home":1,"draws":0,"away":0}', 'wins counted for the clubs, wherever each game was played')
  const out = (id: number, name: string, team: number, type: string, reason: string): RawAbsence => ({ player: { id, name, type, reason }, team: { id: team } })
  const list = [out(1, 'B. Saka', 42, 'Questionable', 'Injury'), out(2, 'C.  Baleba', 42, 'Missing Fixture', 'Thigh Injury'), out(2, 'C. Baleba', 42, 'Missing Fixture', 'Thigh Injury'), out(3, 'M. Ugarte', 49, 'Missing Fixture', 'Knee Injury - ACL'), out(4, 'C. Wood', 49, 'Missing Fixture', 'Jumpers Knee')]
  expect(absentees(list, '42').map((p) => `${p.name}:${p.reason}:${p.doubtful}`).join() === 'C. Baleba:thigh injury:false,B. Saka::true', 'who is out: each once, the sure ones first, and "injury" alone is not a reason')
  expect(absentees(list, '49').map((p) => p.reason).join() === "ACL injury,jumper's knee", 'reasons in plain words')
  const scorer = (id: number, name: string, ...lines: [team: number, club: string, goals: number, assists: number, games: number, pens: number][]): RawLeader => ({
    player: { id, name },
    statistics: lines.map(([t, club, goals, assists, games, pens]) => ({ team: { id: t, name: club }, games: { appearences: games }, goals: { total: goals, assists }, penalty: { scored: pens } })),
  })
  const raw = [scorer(1, 'E. Haaland', [50, 'Manchester City', 15, 0, 16, 1]), scorer(2, 'A. Edward', [66, 'Aston Villa', 8, 0, 15, 0]), scorer(3, 'H. Barnes', [34, 'Newcastle', 8, 3, 16, 1]), scorer(4, 'M. Moved', [40, 'Liverpool', 4, 1, 9, 0], [35, 'Bournemouth', 3, 2, 6, 0]), scorer(5, 'N. Obody', [40, 'Liverpool', 0, 9, 9, 0])]
  expect(mapLeaders(raw, 'goals').map((r) => `${r.place}:${r.total}`).join() === '1:15,2:8,2:8,4:7', 'top scorers: level players share a place, and a move inside the league adds up')
  expect(mapLeaders(raw, 'goals')[3].team === 'Bournemouth' && mapLeaders(raw, 'assists')[0].name === 'N. Obody', 'under the club they play for now, and assists have a list of their own')
}

console.log('Larger letters, and what a screen reader hears')
{
  expect(scaleFor(17) === 1 && scaleFor(14) === 1 && scaleFor(23) === 1.35 && scaleFor(53) === 2 && scaleFor(Number.NaN) === 1, "the phone's text size: never smaller than ours, and up to twice")
  expect(stepFor(1) === null && stepFor(1.12) === null && stepFor(1.35) === 'large' && stepFor(1.65) === 'larger', 'and two steps at which the pages take another shape')
  const now = new Date('2026-09-19T12:00:00Z')
  const heard = (f: Fixture, masked = false, where?: string) => spokenGame(f, { masked, where, now })
  expect(/^Arsenal vs Chelsea, Today, \d{1,2}:00 [AP]M, Premier League, In your apps, Peacock$/.test(heard(epl, false, 'In your apps · Peacock')), 'a game to come: who, when, which competition and where')
  expect(heard({ ...epl, status: 'live', homeScore: 2, awayScore: 1 }) === 'Arsenal vs Chelsea, Live now, Arsenal 2, Chelsea 1, Premier League', 'a live one: the score')
  expect(heard({ ...epl, status: 'final', homeScore: 2, awayScore: 1 }, true) === 'Arsenal vs Chelsea, Played, Score hidden, Premier League', 'a covered one: that it is covered, and nothing more')
  const pages = readdirSync(new URL('../src', import.meta.url), { recursive: true }).map(String).filter((f) => f.endsWith('.tsx'))
  const loose = pages.flatMap((file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').split('\n').map((line, i) => [file, i + 1, line] as const)).filter(([, , line]) => /[←→↗›★]/.test(line) && !/<Sign>|^\s*(\*|\/\/|\/\*)|^\s*[←→↗›★]\s*$/.test(line))
  expect(loose.length === 0, `no arrow or star that would be read aloud${loose.length ? `: ${loose.map(([file, n]) => `${file}:${n}`).join(', ')}` : ''}`)
}

console.log('The daily check')
{
  const now = Date.parse('2026-12-22T12:00:00Z')
  const played = (hoursAgo: number, short: string, goals: [number | null, number | null] = [1, 0]) => ({ fixture: { id: 1, date: new Date(now - hoursAgo * 3_600_000).toISOString(), status: { short } }, league: { id: 39 }, goals: { home: goals[0], away: goals[1] } })
  const good = { missing: [], response: [played(10, 'FT'), played(20, 'FT'), played(30, 'PEN'), played(-20, 'NS', [null, null])] }
  expect(gamesTrouble(good, now) === '' && scoresTrouble(good, now) === '', 'a normal day raises no alarm')
  expect(/no games at all/.test(gamesTrouble({ missing: [], response: [played(10, 'FT')] }, now)) && /holes.*2026-12-24/.test(gamesTrouble({ missing: ['2026-12-24'], response: good.response }, now)), 'an empty week or a missing day does')
  expect(/only 1 of the last 4 games/.test(scoresTrouble({ response: [played(10, 'FT'), played(9, '2H'), played(20, 'NS', [null, null]), played(21, 'NS', [null, null])] }, now)), 'so do games that never got their final score')
  expect(scoresTrouble({ response: [played(1, '1H'), played(2, '2H'), played(90, 'PST', [null, null])] }, now) === '', 'games still on, or called off, do not')
  const events = (named: number, all: number) => Array.from({ length: all }, (_, i) => ({ names: i < named ? ['Peacock'] : [] }))
  expect(channelsTrouble(events(9, 10)) === '' && channelsTrouble(events(0, 3)) === '' && /only 1 of the 10/.test(channelsTrouble(events(1, 10))), 'channels: most games should name one, and a quiet midweek proves nothing')
  expect(listsTrouble("reviewedOn: '2026-12-21'", now) === '' && /for 92 days/.test(listsTrouble("reviewedOn: '2026-12-21' reviewedOn: '2026-09-21'", now)), 'the oldest list of who shows what decides when to read them again')
  // The mistake of December 29, 2026, and how it would have been found the next morning.
  const wrong = [{ number: '94', name: 'Primeira Liga', on: ['paramount-plus'], said: 'Paramount+' }]
  const portugal = (...names: string[][]) => names.map((n) => ({ league: '94', on: outletsIn(n) }))
  expect(/nobody bears out that Primeira Liga is on Paramount\+: none of its last 5 games/.test(claimsTrouble(wrong, portugal([], [], [], [], []), now)), 'a claim that no listing ever bears out is reported')
  expect(claimsTrouble([{ ...wrong[0], vouched: '2026-12-20' }], portugal([], [], [], [], []), now) === '' && claimsTrouble([{ ...wrong[0], vouched: '2026-09-20' }], portugal([], [], [], [], []), now) !== '', 'unless somebody has looked it up in the last two months')
  expect(/listings name that for only 0 of its last 3 games, and mostly say "bein"/.test(claimsTrouble(wrong, portugal(['beIn Sports'], ['beIn Sports'], ['beIn Sports'], []), now)), 'so is one that the listings contradict')
  expect(claimsTrouble(wrong, portugal([], [], []), now) === '' && claimsTrouble(wrong, portugal(['Paramount+'], ['Paramount+'], ['Golazo'], []), now) === '', 'a few games prove nothing, and neither does one on another channel')
  const ending = { ...wrong[0], vouched: '2026-12-20', ends: '2027-01-02' }
  expect(/contract that puts Primeira Liga on Paramount\+ ends on 2027-01-02/.test(claimsTrouble([ending], [], now)) && claimsTrouble([{ ...ending, ends: '2027-06-30' }], [], now) === '', 'and a contract is mentioned two weeks before it ends')
  const list = claims()
  const claimed = (code: string) => list.find((c) => c.code === code)
  expect(list.length > 25 && claimed('por.1')?.said === 'beIN CONNECT' && claimed('por.1')!.on.includes('bein') && claimed('sco.1') === undefined && claimed('ger.dfb_pokal') === undefined, 'the check reads the real list, and leaves out what the list does not claim')
  const text = report([{ name: 'Channels', trouble: 'none' }, { name: 'Scores', trouble: '' }], 'someone')
  expect(/Good morning @someone/.test(text) && /\*\*Channels:\*\* none\./.test(text) && /Working as usual: Scores/.test(text), 'the message says what is wrong, what is not, and what to do')
}

console.log('The weekend as a picture')
{
  const tuesday = new Date('2026-12-22T17:00:00Z')
  const on = (id: string, kickoffUtc: string, more: Partial<Fixture> = {}): Fixture => ({ ...epl, id, kickoffUtc, ...more })
  const plan = weekendPlan([on('sun', '2026-12-27T15:00:00Z'), on('sat', '2026-12-26T15:00:00Z'), on('wed', '2026-12-23T15:00:00Z'), on('done', '2026-12-26T12:00:00Z', { status: 'final' }), on('off', '2026-12-26T13:00:00Z', { status: 'postponed' })], tuesday)
  expect(plan.games.map((f) => f.id).join() === 'sat,sun' && plan.left === 0, 'the games from Friday to Sunday that are still to come, in order')
  const many = weekendPlan(Array.from({ length: 14 }, (_, i) => on(`g${i}`, `2026-12-26T${String(10 + (i % 12)).padStart(2, '0')}:00:00Z`, i === 13 ? { mustWatch: true } : {})), tuesday)
  expect(many.games.length === MOST_IN_PICTURE && many.left === 4 && many.games.some((f) => f.id === 'g13'), 'a full weekend keeps the best ones and says how many more there are')
}

console.log('Worth your time?')
{
  const goal = (minute: number, side: 'home' | 'away', kind: MatchEvent['kind'] = 'goal'): MatchEvent => ({ minute, side, kind, player: 'x' })
  const game = (homeScore: number, awayScore: number, events: MatchEvent[], statusDetail = 'FT', stats: { label: string; home: number; away: number }[] = []) => worthOf({ homeScore, awayScore, statusDetail }, { events, stats })
  expect(game(3, 2, [goal(10, 'home'), goal(20, 'away'), goal(50, 'away'), goal(70, 'home'), goal(90, 'home')]) === 'must', 'five goals and a late winner → do not miss it')
  expect(game(2, 2, [goal(5, 'home'), goal(15, 'home'), goal(70, 'away'), goal(88, 'away')]) === 'must', 'two down and level at the end → the same')
  expect(game(2, 1, [goal(10, 'home'), goal(40, 'away'), goal(60, 'home')]) === 'good', 'a close one with three goals → a good game')
  expect(game(2, 0, [goal(10, 'home'), goal(40, 'home')]) === 'recap' && game(0, 0, []) === 'recap' && game(3, 0, [goal(10, 'home'), goal(40, 'home'), goal(80, 'home')]) === 'recap', 'quiet, or over early → the highlights will do')
  expect(game(0, 0, [], 'Pens', [{ label: 'Shots', home: 22, away: 18 }]) === 'good', 'no goals, but chances and a shootout → worth it')
  expect(game(1, 1, [goal(10, 'home'), goal(87, 'home', 'own-goal')]) === game(1, 1, [goal(10, 'home'), goal(87, 'away')]), 'an own goal counts for the side that got it, whoever the source names')
  expect(worthOf({ homeScore: 4, awayScore: 3, statusDetail: 'FT' }, null) === 'must' && worthOf({ homeScore: 1, awayScore: 0, statusDetail: 'FT' }, null) === 'recap', 'without the details the result alone gives a careful answer')
}

console.log('Schedule changes between visits')
const before = snapshotWeek({}, [epl, ucl])
const moved = { ...epl, kickoffUtc: '2026-09-19T16:30:00Z' }
const postponed = { ...ucl, status: 'unknown' as const, statusDetail: 'Postponed' }
const diffs = diffWeek(before, [moved, postponed, buli])
expect(diffs.length === 2, 'one move and one postponement detected, new game ignored')
expect(diffs.some((d) => d.kind === 'moved' && d.fixtureId === 'epl-1' && d.from === epl.kickoffUtc), 'move keeps the old kickoff')
expect(diffs.some((d) => d.kind === 'postponed' && d.fixtureId === 'ucl-1'), 'postponement flagged from status detail')
expect(diffWeek(before, [{ ...epl, status: 'final', kickoffUtc: '2026-09-19T16:30:00Z' }]).length === 0, 'finished games never count as moved')
expect(mergeChanges(diffs, diffs).length === 2, 'merging the same changes twice does not duplicate')
const after = snapshotWeek(before, [moved])
expect(after['epl-1'].kickoffUtc === moved.kickoffUtc, 'snapshot updates to the new kickoff')
const old = snapshotWeek({ stale: { kickoffUtc: '2026-01-01T00:00:00Z', status: 'final' } }, [], new Date('2026-09-14T00:00:00Z'))
expect(!('stale' in old), 'snapshot drops entries older than two weeks')

console.log('Calendar file')
const ics = buildIcs([listed(epl, 'Peacock'), buli], ['peacock'], 'My Week', new Date('2026-09-14T00:00:00Z'))
expect(ics.startsWith('BEGIN:VCALENDAR\r\n'), 'starts with VCALENDAR')
expect(ics.includes('UID:epl-1@pitchside.app'), 'UID is the stable fixture id')
expect(ics.includes('DTSTART:20260919T140000Z'), 'kickoff written in UTC')
expect(ics.includes('DURATION:PT2H'), 'two-hour duration')
expect(ics.includes('Watch: Peacock') && !ics.includes('in your apps'), 'the channel is in the notes, and nothing about which apps the fan pays for')
expect(ics.split('BEGIN:VEVENT').length - 1 === 2, 'one VEVENT per fixture')
expect(escapeIcs('a,b;c\nd') === 'a\\,b\\;c\\nd', 'escapes commas, semicolons, newlines')
expect(ics.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75), 'no line exceeds 75 bytes, accents included')
expect(!buildIcs([{ ...epl, venue: '' }], []).includes('LOCATION'), 'no empty place when the venue is unknown')
{
  // On the web the file is part of the address our server is asked for. Open that address and read what it gives away.
  const opened: string[] = []
  Object.assign(globalThis, { window: { location: { assign: (address: string) => opened.push(address) } } })
  for (const apps of senders) await downloadGames('my-week', [onThree], apps)
  Reflect.deleteProperty(globalThis, 'window')
  const files = opened.map((address) => String(readCalendar(new URL(address, 'https://pitchside.test').searchParams.get('d'), null)).replace(/DTSTAMP:.*/g, ''))
  expect(files.length === 4 && files[0].includes('Watch: USA Network\\, Peacock\\, Telemundo (Spanish)'), 'a file from the website names every channel')
  expect(new Set(files).size === 1, 'and is the same whichever apps the fan has, because it passes through our server')
}

console.log('Last-good cache and merge precedence')
const seedLike = fixture('same-id', 'epl', 'Premier League')
const liveMoved = { ...seedLike, kickoffUtc: '2026-09-19T16:30:00Z' }
const [from, to] = [new Date('2026-09-18T00:00:00Z'), new Date('2026-09-21T00:00:00Z')]
const win = buildWeek([liveMoved], ['ars'], from, to, [seedLike])
expect(win.fixtures.find((f) => f.id === 'same-id')?.kickoffUtc === liveMoved.kickoffUtc, 'live kickoff beats cached copy of the same game')
const offline = buildWeek([], ['ars'], from, to, [seedLike])
expect(offline.fixtures.some((f) => f.id === 'same-id') && offline.usedSaved, 'the saved week fills in when nothing fresh arrives, and says so')
expect(buildWeek([{ ...seedLike, kickoffUtc: '2026-10-20T14:00:00Z' }], ['ars'], from, to, [seedLike]).fixtures.length === 0, 'a game moved out of the week does not linger at its old time')
expect(buildWeek([fixture('not-mine', 'epl', 'Premier League')], ['liv'], from, to).fixtures.length === 0, 'games of teams the fan does not follow stay out')
expect(buildWeek([seedLike], ['ars', 'che'], from, to).fixtures[0].mustWatch === true, 'two followed clubs against each other is a must-watch')

console.log('Seasons, lineups, shape')
expect(seasonFor('epl', '2026-09-19T14:00:00Z') === '2026', 'mapped leagues use the provider season')
expect(seasonFor('mls', '2026-09-19T14:00:00Z') === '2026', 'MLS uses the calendar year')
console.log('Live scores')
const live: LiveUpdate[] = [
  { fixtureId: 'epl-1', homeScore: 1, awayScore: 0, status: 'live', statusDetail: "67'", liveMinute: 67, livePeriod: '2H' },
  { fixtureId: 'ucl-1', homeScore: 2, awayScore: 2, status: 'final', statusDetail: 'FT' },
  { fixtureId: 'other', homeScore: 0, awayScore: 0, status: 'live', statusDetail: 'HT', livePeriod: 'HT' },
]
const applied = applyLive([epl, ucl, buli], live)
expect(applied[0].homeScore === 1 && applied[0].status === 'live', 'live score overlays the fixture')
expect(applied[1].status === 'final' && applied[1].awayScore === 2, 'finished score overlays the fixture')
expect(applied[2] === buli, 'untouched fixture keeps identity')
const same = [epl]
expect(applyLive(same, []) === same, 'empty update returns the same array')
expect(anyInPlay([epl], new Date('2026-09-19T14:30:00Z')), 'thirty minutes after kickoff counts as in play')
expect(!anyInPlay([epl], new Date('2026-09-19T18:00:00Z')), 'four hours after kickoff does not')
expect(!anyInPlay([{ ...epl, status: 'final' }], new Date('2026-09-19T14:30:00Z')), 'finished games never poll')

console.log('Provider fixtures and unknown opponents')
const cupTie = mapFixture({
  fixture: { id: 999001, date: '2026-09-15T19:00:00+00:00', status: { long: 'Not Started', short: 'NS', elapsed: null }, venue: { id: 1, name: 'Portman Road', city: 'Ipswich' } },
  league: { id: 48, name: 'League Cup', country: 'England', season: 2026, round: 'Round of 32' },
  teams: { home: { id: 57, name: 'Ipswich' }, away: { id: 42, name: 'Arsenal' } },
  goals: { home: null, away: null },
})
expect(cupTie?.kickoffUtc === '2026-09-15T19:00:00.000Z', 'provider timestamps are read as UTC')
expect(cupTie?.leagueId === 'eflcup' && cupTie.leagueName === 'EFL Cup', 'League Cup recognised as EFL Cup')
expect(getTeam(cupTie?.awayTeamId ?? '')?.id === 'ars', 'known club keeps its core id')
expect(getTeam(cupTie?.homeTeamId ?? '')?.id === 'ips' && cupTie?.round === 'Round of 32', 'core club by provider id; round kept')
const stranger = mapFixture({
  fixture: { id: 999003, date: '2026-09-20T17:00:00+00:00', status: { long: 'Not Started', short: 'NS', elapsed: null } },
  league: { id: 119, name: 'Superliga', country: 'Denmark', season: 2026 },
  teams: { home: { id: 400, name: 'FC Copenhagen', logo: 'https://x/400.png' }, away: { id: 401, name: 'Brøndby' } },
  goals: { home: null, away: null },
})
expect(stranger?.leagueId === 'l119' && getTeam(stranger.homeTeamId)?.name === 'FC Copenhagen' && getTeam(stranger.homeTeamId)?.badgeUrl === 'https://x/400.png', 'a game from any league creates clubs and league on sight')
expect(accessFor(stranger!, ['peacock']).state === 'unknown', 'no U.S. rights guess for an unmapped league')
expect(statusOf('2H') === 'live' && statusOf('AET') === 'final' && statusOf('PST') === 'postponed' && statusOf('NS') === 'scheduled', 'status codes map')
const liveRaw = mapFixture({
  fixture: { id: 999004, date: '2026-09-14T16:30:00+00:00', status: { long: 'Second Half', short: '2H', elapsed: 54, extra: null } },
  league: { id: 135, name: 'Serie A', country: 'Italy', season: 2026 },
  teams: { home: { id: 895, name: 'Como' }, away: { id: 523, name: 'Parma' } },
  goals: { home: 1, away: 0 },
})
expect(liveRaw?.status === 'live' && liveRaw.liveMinute === 54 && liveRaw.livePeriod === '2H' && liveRaw.statusDetail === "54'", 'live minute and period carried')

console.log('Competition follows')
const uclGame = { ...cupTie!, leagueId: 'ucl' as const, homeTeamId: 't1', awayTeamId: 't2' }
expect(involvesTeam(uclGame, 'league:ucl') && !involvesTeam(uclGame, 'league:uel'), 'a followed competition covers its games')
expect(!involvesTeam(uclGame, 'ars'), 'club follow still needs the club on the pitch')
expect(leagueIdFromFollow('league:worldcup') === 'worldcup' && leagueIdFromFollow('ars') === null, 'follow ids parse')

console.log('Any league')
const dir = [
  { id: '128', name: 'Liga Profesional Argentina', country: 'Argentina', type: 'League' as const, season: 2026 },
  { id: '119', name: 'Superliga', country: 'Denmark', type: 'League' as const, season: 2026 },
  { id: '307', name: 'Pro League', country: 'Saudi-Arabia', type: 'League' as const, season: 2026 },
  { id: '129', name: 'Primera B Nacional', country: 'Argentina', type: 'League' as const, season: 2026 },
]
expect(searchLeagues(dir, 'denmark').some((e) => e.id === '119'), 'country name finds a league')
expect(searchLeagues(dir, 'saudi').some((e) => e.id === '307'), 'partial country search')
expect(searchLeagues(dir, 'argentina').length === 2, 'both Argentine leagues match')
const danish = leagueForEntry(dir[1])
expect(danish.id === 'l119' && danish.currentSeason === 2026 && danish.country === 'Denmark', 'unmapped league registered from the provider with season and country')
expect(getLeague('l119').name === 'Superliga' && getLeague('nope').name === 'Soccer', 'getLeague resolves dynamic ids and never returns undefined')
expect(leagueIdFromFollow('league:l119') === 'l119', 'dynamic league follows parse')

console.log('Tables, in a section of their own')
expect(yourTables(['ars', 'liv', 'league:ucl', 'rma', 'nobody']).join() === 'epl,ucl,laliga', "your clubs' leagues and your competitions, once each, in your order")
const buttons = tableButtons(['ars'], ['l119', 'epl'])
expect(buttons.yours.join() === 'epl' && buttons.others[0] === 'l119' && !buttons.others.includes('epl'), 'yours first, then the ones looked up lately, none of them twice')
expect(tableButtons([], []).others.join() === POPULAR_TABLES.join(), 'a fan who follows nothing still gets the popular tables')
const tableDir = [
  { id: '479', name: 'Canadian Premier League', country: 'Canada', alt: 'cpl canpl canada', table: true },
  { id: '39', name: 'Premier League', country: 'England', alt: 'epl english premier league prem england', table: true },
  { id: '45', name: 'FA Cup', country: 'England', table: false },
  { id: '40', name: 'EFL Championship', country: 'England', alt: 'efl england second division', table: true },
  { id: '142', name: 'Liga F · Spain', country: 'Spain', alt: 'liga f femenina women spain', table: true },
  { id: '140', name: 'La Liga', country: 'Spain', table: true },
  { id: '624', name: 'Carioca - 1', country: 'Brazil', table: true },
  { id: '72', name: 'Serie B', country: 'Brazil', table: true },
]
const found = (q: string) => searchTables(tableDir, q).map((e) => e.id).join()
expect(found('premier').startsWith('39,'), '"premier" means England first')
expect(found('spain') === '140,142' && found('england') === '39,40', 'a country gives its biggest league first, and no cup without a table')
expect(found('brazil') === '72,624', 'national leagues come before regional ones')
const spursTable = searchClubTables(followableTeams(), 'spurs')[0]
expect(spursTable?.name.startsWith('Tottenham') && spursTable.leagueId === 'epl', 'a club leads to its own league')
expect(searchClubTables(followableTeams(), 'uswnt').length === 0, 'a country has no league table to show')
expect(countryName('Saudi-Arabia') === 'Saudi Arabia' && countryName('Trinidad-And-Tobago') === 'Trinidad and Tobago' && countryName('Guinea-Bissau') === 'Guinea-Bissau', 'country names read normally')
expect(entryTitle(tableDir[4]) === 'Liga F' && entryTitle(tableDir[1]) === 'Premier League', 'a name does not repeat its country')

console.log('Live clock, scores and match report')
expect(scoreLabel(null, 'live') === '0' && scoreLabel(null, 'final') === '—' && scoreLabel(null, 'scheduled') === '—', 'live with no score reads 0; unknown finals stay blank')
const liveFx = { ...cupTie!, status: 'live' as const, liveMinute: 23, livePeriod: '1H', liveMinuteAt: new Date(Date.now() - 95_000).toISOString() }
expect(liveClockLabel(liveFx).text === '24:35', 'clock counts seconds between feed updates')
expect(liveClockLabel({ ...liveFx, liveMinute: 44, liveMinuteAt: new Date(Date.now() - 130_000).toISOString() }).text === "45+1'", 'clock stops at the end of the half and shows added time')
expect(liveClockLabel({ ...liveFx, livePeriod: 'HT' }).text === 'HT', 'half time')
expect(liveClockLabel({ ...liveFx, liveMinute: 120, livePeriod: 'P' }).text === 'PENS' && liveClockLabel({ ...liveFx, liveMinute: 71, livePeriod: 'INT' }).text === "71'" && !liveClockLabel({ ...liveFx, livePeriod: 'SUSP' }).running, 'the clock stands still during penalties and while a game is stopped')
const ev = mapEvents([
  { time: { elapsed: 58, extra: null }, team: { id: 42, name: 'Arsenal' }, player: { id: 1, name: 'Bruno' }, assist: { id: 2, name: 'Rice' }, type: 'Goal', detail: 'Normal Goal' },
  { time: { elapsed: 28, extra: null }, team: { id: 57, name: 'Ipswich' }, player: { id: 3, name: 'Reinildo' }, assist: { id: null, name: null }, type: 'Card', detail: 'Yellow Card', comments: 'Foul' },
  { time: { elapsed: 45, extra: 2 }, team: { id: 42, name: 'Arsenal' }, player: { id: 4, name: 'White' }, assist: { id: 5, name: 'Timber' }, type: 'subst', detail: 'Substitution 1' },
], '57')
expect(ev.map((e) => e.kind).join(',') === 'yellow,sub,goal', 'events sorted by minute with kinds')
expect(ev[2].side === 'away' && eventDetail(ev[2]) === 'assist Rice' && eventDetail(ev[1]) === 'for Timber' && ev[1].extra === 2, 'sides, details and added time')
const st = mapStats([
  { team: { id: 57, name: 'Ipswich' }, statistics: [{ type: 'Shots on Goal', value: 3 }, { type: 'Ball Possession', value: '38%' }, { type: 'expected_goals', value: '0.8' }] },
  { team: { id: 42, name: 'Arsenal' }, statistics: [{ type: 'Shots on Goal', value: 5 }, { type: 'Ball Possession', value: '62%' }, { type: 'expected_goals', value: '2.1' }] },
], '57')
expect(st[0].label === 'Possession' && st[0].percent && st[0].away === 62 && st[1].label.includes('xG'), 'possession first, percent parsed, xG labelled')
expect(st.every((x) => !/insidebox|outsidebox|expected_goals|Ball Possession/.test(x.label)), "no stat keeps the source's raw name")

console.log('Lineups and standings')
const lu = mapLineups([
  { team: { id: 57, name: 'Ipswich' }, coach: { id: 1, name: 'K. McKenna' }, formation: '4-2-3-1', startXI: [{ player: { id: 10, name: 'A. Palmer', number: 1, pos: 'G', grid: '1:1' } }, { player: { id: 11, name: 'L. Davis', number: 3, pos: 'D', grid: '2:1' } }], substitutes: [{ player: { id: 12, name: 'C. Walton', number: 28, pos: 'G', grid: null } }] },
  { team: { id: 42, name: 'Arsenal' }, coach: { id: 2, name: 'M. Arteta' }, formation: '4-3-3', startXI: [], substitutes: [] },
], '57')
expect(lu.home.shape === '4-2-3-1' && lu.home.coach === 'K. McKenna' && lu.home.starters[0].row === 1 && lu.home.starters[0].cutoutUrl?.includes('/players/10'), 'lineup with formation, coach, grid and photo')
expect(lu.home.bench.length === 1 && lu.home.bench[0].slot === 'SUB' && lu.away.starters.length === 0, 'bench and empty side')
expect(shapeOf([{ id: 'a', name: 'x', number: 1, slot: 'GK', row: 1 }, { id: 'b', name: 'y', number: 2, slot: 'DEF', row: 2 }, { id: 'c', name: 'z', number: 3, slot: 'DEF', row: 2 }]) === '2', 'shape counted from rows when no formation string')
const rows = mapStandings([{ league: { id: 135, season: 2026, standings: [[{ rank: 1, team: { id: 487, name: 'Lazio', logo: null }, points: 10, goalsDiff: 5, form: 'DWWW', all: { played: 4, win: 3, draw: 1, lose: 0 } }]] } }])
expect(rows.length === 1 && rows[0].form === 'WWWD' && rows[0].teamProviderId === '487' && rows[0].group === undefined, 'standings mapped, form turned so the latest game is last; single table carries no section label')
expect(rows[0].won === 3 && rows[0].drawn === 1 && rows[0].lost === 0, 'won, drawn and lost come through')
const mls = mapStandings([{ league: { id: 253, season: 2026, standings: [
  Array.from({ length: 15 }, (_, i) => ({ rank: i + 1, team: { id: 1600 + i, name: `East ${i + 1}`, logo: null }, points: 40 - i, goalsDiff: 0, group: 'Eastern Conference', all: { played: 30, win: 10, draw: 10, lose: 10 } })),
  Array.from({ length: 15 }, (_, i) => ({ rank: i + 1, team: { id: 1700 + i, name: `West ${i + 1}`, logo: null }, points: 40 - i, goalsDiff: 0, group: 'Western Conference', all: { played: 30, win: 10, draw: 10, lose: 10 } })),
] } }])
expect(mls.length === 30 && mls[0].group === 'Eastern Conference' && mls[29].group === 'Western Conference', 'MLS conferences keep their headings')
expect(seasonFor('epl', '2026-09-14T00:00:00Z') === '2026' && seasonFor('l9999', '2026-03-01T00:00:00Z') === '2025', 'season from the provider or a July cut-over guess')
teamFromProvider({ id: 5000, name: 'Real Salt Lake', code: null }, 'mls')
expect(getTeam('t5000')?.shortName === 'RSL', 'short code from initials when the provider has none')

console.log('Stale live games')
const yesterday = { ...cupTie!, status: 'live' as const, kickoffUtc: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(), liveMinute: 90, livePeriod: '2H', liveMinuteAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString() }
expect(inferStatus(yesterday) === 'final', 'a live game from yesterday is never still live')
expect(inferStatus({ ...yesterday, kickoffUtc: new Date(Date.now() - 60 * 60 * 1000).toISOString() }) === 'live', 'a live game from an hour ago still is')
expect(liveClockLabel(yesterday).text === "90'" && !liveClockLabel(yesterday).running, 'clock holds the last minute when the source goes quiet')
expect(liveClockLabel({ ...liveFx, liveMinute: 90, livePeriod: '2H', liveMinuteAt: new Date(Date.now() - 14 * 60_000).toISOString() }).text === "90+14'", 'added time is shown up to a sensible cap')

console.log('Players')
const saka = mapPlayerSeason({
  player: { id: 1460, name: 'B. Saka', firstname: 'Bukayo', lastname: 'Saka', age: 25, nationality: 'England', position: 'Midfielder', number: 7, photo: null, injured: false },
  statistics: [
    { team: { id: 10, name: 'England' }, league: { id: 1, name: 'World Cup' }, games: { appearences: 7, minutes: 357, rating: '7.33' }, shots: { total: 10, on: 7 }, goals: { total: 3, assists: 3 }, passes: { key: 8 }, dribbles: { success: 7 }, cards: { yellow: 0, red: 0 } },
    { team: { id: 42, name: 'Arsenal' }, league: { id: 39, name: 'Premier League' }, games: { appearences: 4, minutes: 337, rating: '7.49' }, shots: { total: 10, on: 8 }, goals: { total: 3, assists: 0 }, passes: { key: 4 }, dribbles: { success: 4 }, cards: { yellow: 0, red: 0 } },
    { team: { id: 42, name: 'Arsenal' }, league: { id: 2, name: 'UEFA Champions League' }, games: { appearences: 1, minutes: 73, rating: '6.64' }, shots: { total: 6, on: 1 }, goals: { total: 0, assists: 0 }, passes: { key: 1 }, dribbles: { success: 2 }, cards: { yellow: 0, red: 0 } },
    { team: { id: 42, name: 'Arsenal' }, league: { id: 999, name: 'Reserve' }, games: { appearences: 0, minutes: 0, rating: null }, shots: { total: null, on: null }, goals: { total: null, assists: null }, passes: { key: null }, dribbles: { success: null }, cards: { yellow: null, red: null } },
  ],
} as never, 2026)
expect(saka.rows.length === 3 && saka.player.teamName === 'Arsenal' && saka.player.fullName === 'Bukayo Saka', 'season mapped; club is the club with most minutes; empty rows dropped')
const clubTotals = totals(saka.rows, true)
expect(clubTotals.apps === 5 && clubTotals.goals === 3 && clubTotals.rating === 7.32, 'club-only totals with minutes-weighted rating')
expect(totals(saka.rows).goals === 6 && totals(saka.rows).assists === 3, 'all-competition totals include the national team')
expect(playerWords({ name: 'B. Saka', fullName: 'Bukayo Saka' }).includes('Bukayo Saka') && !playerWords({ name: 'D. Silva' }).includes('Silva'), 'news words: full name always, very common surnames never')
expect(followInterests([], [{ name: 'E. Haaland', fullName: 'Erling Haaland' }])[0].words.includes('Erling Haaland'), 'followed players feed the news filter')
expect(ageFrom('1992-06-15', new Date(2026, 11, 21)) === 34 && ageFrom('1992-12-22', new Date(2026, 11, 21)) === 33 && ageFrom(undefined) === null, 'age counted from the birthday, not from a number that goes stale')
expect(isCountrySide('Egypt U23') && isCountrySide('Georgia', 'Georgia') && !isCountrySide('Chelsea', 'Egypt') && !isCountrySide('Brazil de Pelotas'), "youth sides and any player's own country count as country, not club")
expect(injuryLine({ type: 'Missing Fixture', reason: 'Knee Injury', date: '2026-12-26T15:00:00Z' }, new Date('2026-12-21T00:00:00Z')) === 'Out of the Dec 26 game: knee injury.' && injuryLine({ type: 'Questionable', reason: 'Inactive', date: '2026-12-13T15:00:00Z' }, new Date('2026-12-21T00:00:00Z')) === 'Was doubtful for the Dec 13 game: inactive.', 'injury news in a plain sentence')

console.log('Career totals')
const mk = (season: number, rows: Partial<PlayerCompetitionStats>[]) => ({ player: { id: '154', name: 'L. Messi' }, season, fetchedAt: '', rows: rows.map((r) => ({ team: 'X', teamProviderId: '1', league: 'L', apps: 0, minutes: 0, rating: null, goals: 0, assists: 0, shots: 0, shotsOn: 0, keyPasses: 0, dribbles: 0, yellow: 0, red: 0, assistsKnown: true, penScored: 0, penMissed: 0, conceded: 0, saves: 0, isNationalTeam: false, ...r })) })
const summed = sumCareer([
  mk(2005, [{ league: 'La Liga', apps: 17, goals: 6, assistsKnown: false }, { league: 'Friendlies Clubs', apps: 5, goals: 4 }]),
  mk(2024, [{ league: 'MLS', apps: 22, goals: 21, assists: 11, penScored: 1 }, { league: 'Friendlies', apps: 4, goals: 2, isNationalTeam: true, team: 'Argentina' }]),
])
expect(summed.club.apps === 39 && summed.club.goals === 27 && summed.club.assists === 11, 'club totals skip club friendlies; unknown assists do not count as zero')
expect(summed.country.apps === 4 && summed.country.goals === 2, 'international friendlies count as caps')
expect(summed.since === 2005 && summed.assistsSince === 2024 && summed.seasonsCounted === 2, 'coverage years reported honestly')

console.log('Wikipedia name candidates')
expect(wikiNameCandidates({ name: 'L. Messi', fullName: 'Lionel Andrés Messi Cuccittini' })[0] === 'Lionel Messi', 'initial + surname expands to the common name')
expect(wikiNameCandidates({ name: 'Lamine Yamal', fullName: 'Lamine Yamal Nasraoui Ebana' })[0] === 'Lamine Yamal', 'display name kept when it is already a full name')
expect(wikiNameCandidates({ name: 'B. Saka', fullName: 'Bukayo Ayoyinka Temidayo Saka' })[0] === 'Bukayo Saka', 'middle names dropped')

console.log('Share this game')
const shareTxt = gameShareText(epl, ['peacock'], { home: 2, away: 1 })
expect(shareTxt.includes('Premier League') && shareTxt.includes('On Peacock') && shareTxt.includes('My call:') && shareTxt.includes('/game/epl-1'), 'share text has league, destination, call and link')
expect(!gameShareText(epl, []).includes('My call'), 'no call line without a prediction')

console.log('Moving to another phone')
const setup = { follows: ['ars', 'por', 'league:ucl'], subscribed: ['peacock' as const], watchLater: ['x1'], hideScores: true, players: [{ id: '154', name: 'L. Messi', fullName: 'Lionel Messi', teamProviderId: '9568', teamName: 'Inter Miami' }] }
const code = encodeSetup(setup)
expect(code.startsWith('PS1.') && !code.includes('+') && !code.includes('/'), 'code is prefixed and safe to paste anywhere')
const back = decodeSetup(code)
expect(back?.follows.join() === setup.follows.join() && back.subscribed.join() === 'peacock' && back.watchLater.join() === 'x1' && back.hideScores, 'teams, competitions, apps, saved games and hidden scores survive')
expect(back?.players?.length === 1 && back.players[0].id === '154' && back.players[0].fullName === 'Lionel Messi', 'favorite players survive')
registerTeams([{ id: 't990001', name: 'Test Rovers', shortName: 'TRO', leagueId: 'l41', country: 'England', stadium: '', badgeUrl: '', providerId: '990001', color: '#17643F', colorSecondary: '#FBF8F0', followable: true }])
const small = encodeSetup({ ...setup, follows: ['t990001'] })
const packed = JSON.parse(Buffer.from(small.slice(4), 'base64url').toString()) as { c: unknown[][] }
expect(packed.c[0][0] === '990001' && packed.c[0][1] === 'Test Rovers', 'a club the other phone has never heard of travels with its name')
const strangers = 'PS1.' + Buffer.from(JSON.stringify({ f: ['t990002'], s: [], w: [], h: 0, c: [['990002', 'New Town FC', 'NTF', 'Wales', 'other']] })).toString('base64url')
expect(decodeSetup(strangers)?.follows[0] === 't990002' && getTeam('t990002')?.name === 'New Town FC', 'and is known by name as soon as the code is read')
expect(decodeSetup(code.replace(/(.{20})/g, '$1\n'))?.follows.length === 3, 'a code broken over several lines still works')
expect(decodeSetup('PS1.' + Buffer.from(JSON.stringify({ f: ['ars'], s: ['peacock'], w: [], h: 0 })).toString('base64url'))?.players === undefined, 'a code from an older version leaves the players on this phone alone')
expect(decodeSetup(encodeSetup({ ...setup, timeZone: 'Europe/Madrid' }))?.timeZone === 'Europe/Madrid' && back?.timeZone === undefined, 'a picked time zone travels too, and "Match phone" leaves the other phone alone')
expect(decodeSetup('PS1.' + Buffer.from(JSON.stringify({ f: [], s: [], w: [], h: 0, z: 'Mars/Olympus' })).toString('base64url'))?.timeZone === undefined, 'a zone nobody knows is dropped')
expect(decodeSetup('garbage') === null && decodeSetup('PS1.@@@') === null, 'bad codes are rejected')
expect(decodeSetup(encodeSetup({ ...setup, subscribed: ['nope' as never] }))?.subscribed.length === 0, 'unknown apps are dropped on restore')
expect(canonicalFollow('t212') === 'por' && canonicalFollow('ars') === 'ars' && canonicalFollow('t990001') === 't990001', 'a club saved under its number is recognized')

console.log('The narrow time column')
{
  const css = readFileSync('src/styles/global.css', 'utf8')
  expect(/\.when-live \.live-clock \.live-clock-text \{[^}]*min-width: 0/.test(css) && /\.when-live \.live-clock \.pulse-dot \{[^}]*display: none/.test(css), 'a running clock such as 67:24 fits beside the game')
  expect(/\.back \{[^}]*gap: 5px/.test(css), 'an arrow keeps its distance from the word beside it')
}

console.log('A color for every well-known club')
const worn = FAMOUS.map((f) => teamByProviderId(f.id)!)
expect(worn.every((team) => /^#[0-9A-F]{6}$/i.test(team.color)), 'every color is written the way the pictures and the widget read it')
expect(worn.filter((team) => team.color.toUpperCase() === '#17643F').length < 20, 'and nearly every well-known club has its own')
const light = (color: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** Every color reads with white or with near-black at better than 4.2 to 1; 4.5 is out of reach for a few reds and blues. */
const readable = (color: string) => {
  const [a, b] = [light(color), light(inkOn(color))]
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.2
}
expect([...followableTeams(), ...worn].every((team) => readable(team.color)), 'its three letters can be read on it')
registerTeams([{ id: 't34', name: 'Newcastle', shortName: 'NEW', leagueId: 'epl', country: 'England', stadium: '', badgeUrl: '', providerId: '34', color: '#17643F', colorSecondary: '#FBF8F0', followable: true }])
expect(teamByProviderId('34')?.color === '#241F20', 'the data source, which has no colors, does not paint it green again')

console.log('Search the way fans type')
const first = (q: string) => searchLocal(followableTeams(), q, 5)[0]?.name
for (const [q, want] of [
  ['man utd', 'Manchester United'], ['spurs', 'Tottenham'], ['lafc', 'LAFC'], ['al nassr', 'Al-Nassr'], ['juve', 'Juventus'], ['barca', 'Barcelona'], ['psg', 'Paris Saint-Germain'], ['usmnt', 'USA'], ['uswnt', 'USA Women'],
  ['angel city', 'Angel City'], ['gotham', 'Gotham FC'], ['chivas', 'Chivas Guadalajara'], ['america', 'Club América'], ['inter miami', 'Inter Miami'], ['atletico', 'Atlético Madrid'], ['wolves', 'Wolverhampton Wanderers'], ['st louis', 'St. Louis City'], ['cf montreal', 'CF Montréal'], ['inter toronto', 'Inter Toronto'], ['york united', 'Inter Toronto'], ['supra', 'Supra du Québec'],
]) expect(first(q) === want, `"${q}" finds ${want} first`)
expect(shortLabel(getTeam('t1718')!) === 'USA W', "the women's side is told apart in small print")

console.log("Women's soccer")
const womens = FOLLOWABLE_COMPETITIONS.find((g) => /women/i.test(g.group))
expect(Boolean(womens && womens.ids.includes('nwsl') && womens.ids.includes('wwc') && womens.ids.includes('uwcl') && womens.ids.every(isWomensLeague)), 'NWSL, the World Cup and the Champions League can be followed')
expect(accessFor(fixture('w-1', 'wwc', "Women's World Cup"), ['netflix']).state === 'owned', "the Women's World Cup is on Netflix")

console.log('Clubs keep their own league')
registerTeams([{ ...getTeam('t543')!, leagueId: 'ucl' }])
expect(getTeam('t543')?.leagueId === 'laliga', 'Real Betis met in a cup is still a La Liga club')

console.log('What the table places mean')
expect(placeOf('Promotion - Champions League (League phase)')?.label === 'Champions League' && placeOf('Relegation - Championship')?.kind === 'down' && placeOf('Relegation Playoffs')?.kind === 'risk', 'big cup, relegation and playoff places are told apart')
expect(placeOf('Promotion - MLS (Play Offs: 1/8-finals)')?.label === 'Playoffs' && placeOf(undefined) === null, 'MLS playoff places; no note, no color')

console.log('News')
const story = (title: string, extra: Partial<Headline> = {}): Headline => ({ title, link: 'https://example.com/x', source: 'x', publishedAt: null, ...extra })
const mensFan = followInterests(['ars'])
const womensFan = followInterests(['t1896', 'league:nwsl'])
expect(isForYou(story('Arsenal sign new winger'), mensFan) && !isForYou(story('Arsenal Women sweep past Charlton'), mensFan), "women's stories stay out of a men's club's news")
expect(isWomensStory(story('Arsenal sweep past Charlton', { womens: true })) && !isForYou(story('Arsenal sweep past Charlton', { womens: true }), mensFan), "also when only the publisher's section says so")
expect(isForYou(story('NWSL sets 2027 opening night'), womensFan), "a fan of the women's game gets its news")
expect(!isForYou(story('International break: what to watch'), followInterests(['t505'])), '"Inter" is not in "international"')
expect(mentionsClub(story('Gakpo nets twice as Liverpool beat Spurs'), [getTeam('tot')!]), 'a headline that would spoil a saved game is recognized, nicknames included')
const merged = mergeFeeds([
  { items: [{ title: 'A', link: 'https://www.bbc.co.uk/sport/football/articles/a1?x=1', publishedAt: '2026-12-20T10:00:00Z' }, { title: 'Clip', link: 'https://www.bbc.co.uk/sport/football/videos/v1', publishedAt: '2026-12-20T11:00:00Z' }] },
  { womens: true, items: [{ title: 'A', link: 'https://www.bbc.co.uk/sport/football/articles/a1?x=2', publishedAt: '2026-12-20T10:00:00Z' }] },
])
expect(merged.length === 1 && merged[0].womens === true, 'one story once, marked, and no clips that only play in Britain')

console.log('Days and times')
const NY = 'America/New_York'
const noon = new Date('2026-12-21T17:00:00Z')
expect(dayLabel('2026-12-21T23:00:00Z', noon, NY) === 'Today' && dayLabel('2026-12-22T04:30:00Z', noon, NY) === 'Today' && dayLabel('2026-12-22T05:30:00Z', noon, NY) === 'Tomorrow', "today and tomorrow by the fan's own clock")
expect(dayLabel('2026-12-26T12:30:00Z', noon, NY) === 'Sat, Dec 26' && formatKickoff('2026-12-26T12:30:00Z', NY).time === '7:30 AM EST', 'other days by name')
const spring = weekWindow(new Date('2027-03-14T17:00:00Z'), NY)
expect(spring.start.toISOString() === '2027-03-07T05:00:00.000Z' && spring.end.toISOString() === '2027-03-22T04:00:00.000Z', 'the week starts and ends at local midnight, also when the clocks change')
expect(count(1, 'competition') === '1 competition' && count(2, 'competition') === '2 competitions', '"1 competition", not "1 competitions"')

console.log('Whose clock')
const sevenThirty = '2026-12-26T12:30:00Z'
setZone('Europe/Madrid')
expect(currentZone() === 'Europe/Madrid' && formatKickoff(sevenThirty).clock === '1:30 PM' && zoneName(noon) === 'Madrid time', 'with Madrid picked, every kickoff is in Madrid time and says so')
expect(dayLabel('2026-12-21T23:30:00Z', noon) === 'Tomorrow' && dayFromNow(0, new Date('2026-12-21T23:30:00Z')) === '2026-12-22', 'and a day begins and ends at midnight in Madrid')
expect(weekWindow(noon).start.toISOString() === '2026-12-13T23:00:00.000Z', 'so does the week')
expect(dayWord(0, new Date('2026-12-21T15:30:00Z')) === 'Tonight' && dayWord(0, new Date('2026-12-21T14:30:00Z')) === 'Today', '"tonight" is the evening there')
expect(buildWeekText([listed(epl, 'Peacock')], [], { includeAccess: false }, noon).includes('(kickoffs in Madrid time)') && gameShareText(epl, []).includes('4:00 PM Madrid time'), 'shared texts name the clock')
setZone(NY)
expect(zoneName(noon) === 'EST' && gameShareText(epl, []).includes('10:00 AM EDT\n'), 'a zone with a short name uses it, once')
setZone(null)
expect(currentZone() === phoneZone(), 'back to "Match phone", the phone decides again')
const places = zoneGroups('mx')
const allPlaces = places.flatMap((g) => g.zones)
expect(places[0].name === 'Mexico' && zoneGroups('us')[0].name === 'United States' && allPlaces.every((z) => isZone(z.id)), 'every place in the list is a real zone, the fan’s own country first')
expect(new Set(allPlaces.map((z) => z.id)).size === allPlaces.length && allPlaces.length > 380, 'no place twice, and nobody is left out')
expect(cityOf('America/New_York') === 'New York' && cityOf('Asia/Kolkata') === 'Mumbai' && cityOf('Asia/Kathmandu') === 'Kathmandu' && !isZone('Mars/Olympus') && !isZone(null), 'places have plain names, and nonsense is refused')

console.log('Buttons that open the service itself')
const opens = (f: Fixture, apps: DestinationId[]) => accessFor(f, apps).openUrl
expect(opens(listed(epl, 'Peacock'), ['peacock']).startsWith('https://www.peacocktv.com/watch/') && opens(listed(epl, 'Peacock'), []).includes('/sports/premier-league'), 'a fan with Peacock gets an address its app takes over; a fan without gets the page about it')
expect(opens(listed(epl, 'USA Net'), ['youtube-tv']) === 'https://tv.youtube.com/live' && accessFor(listed(epl, 'USA Net'), ['cable']).openName === 'USA Network', "a TV package opens its own app; with cable, the channel's app")
const sixDigits = { ...laliga, broadcasts: broadcastsFromNames(['ESPN Deportes', 'ESPN+'], undefined, undefined, '740966') }
expect(accessFor(sixDigits, ['espn-plus']).gameUrl === 'https://www.espn.com/soccer/match/_/gameId/740966' && accessFor(sixDigits, []).gameUrl === undefined, 'an ESPN game opens on its own page')
expect(accessFor(sixDigits, ['youtube-tv']).gameUrl === undefined && !broadcastsFromNames(['Peacock'], undefined, undefined, '740966')[0].page, 'and only there')
expect(COUNTRIES.every((c) => BOOKS[c].providers.every((p) => [p.url, p.app ?? p.url].every((u) => u.startsWith('https://')))), 'every address is a secure one')

console.log('Games that overlap')
const at = (id: string, time: string, extra: Partial<Fixture> = {}) => ({ ...fixture(id, 'epl', 'Premier League'), kickoffUtc: `2026-12-26T${time}:00Z`, ...extra })
expect(findClashes([at('a', '15:00'), at('b', '15:00'), at('c', '15:30')], () => true, (f) => f.id === 'c')[0].live.id === 'c' && findClashes([at('a', '15:00'), at('b', '15:00')], (f) => f.id === 'a', (f) => f.id === 'b')[0].live.id === 'a', "a game of the fan's own club goes first, but not before one they can watch")
const plan = findClashes([at('a', '15:00'), at('b', '15:00'), at('c', '15:00'), at('d', '20:00')], (f) => f.id === 'b')
expect(plan.length === 1 && plan[0].live.id === 'b' && plan[0].later.length === 2, 'games at once become one plan, led by the one in the fan\'s apps')
expect(findClashes([at('a', '12:30'), at('b', '20:00')], () => true).length === 0 && findClashes([at('a', '15:00'), at('b', '15:00', { status: 'postponed' })], () => true).length === 0, 'no clash hours apart, or with a postponed game')
const busy = findClashes(Array.from({ length: 80 }, (_, i) => at(`g${i}`, '15:00')), () => true)
expect(busy.length === 1 && busy[0].later.length === 79, 'eighty cup ties at once make one card, not thousands')

console.log('Changes worth telling')
const later = { fixtureId: 'epl-1', kind: 'moved' as const, from: '2026-12-26T15:00:00Z', to: '2026-12-27T15:00:00Z', detectedAt: '2026-12-20T00:00:00Z' }
expect(currentChanges([later], new Date('2026-12-26T00:00:00Z')).length === 1 && currentChanges([later], new Date('2026-12-28T00:00:00Z')).length === 0, 'a moved game is announced until it has kicked off')

console.log('Live clock between refreshes')
const ticking = { ...epl, status: 'live' as const, liveMinute: 30, livePeriod: '1H', liveMinuteAt: '2026-09-19T14:30:00Z', homeScore: 1, awayScore: 0 }
expect(carryClocks([ticking], [{ ...ticking, liveMinuteAt: '2026-09-19T14:30:40Z' }])[0].liveMinuteAt === ticking.liveMinuteAt, 'the seconds do not jump back when the same minute arrives again')

console.log('Readable on any color')
expect(isLightColor('#FBF8F0') && !isLightColor('#0E3C29') && inkOn('#F58220') === '#121813' && inkOn('#1B2A6B') === '#FFFFFF', 'dark letters on light colors, white on dark ones')

console.log('Pictures switched off')
{
  // The privacy text promises that no other company is asked for a picture then. The shared picture is drawn on the phone.
  const files = readdirSync(new URL('../src', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.tsx'))
  const pieces = files.flatMap((file) => readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').split(/\n(?=(?:export )?(?:default )?function )/))
  const drawing = pieces.filter((piece) => piece.includes('<img') && !piece.includes('share-preview'))
  const heedless = drawing.filter((piece) => !piece.includes('showCrests')).map((piece) => /function (\w+)/.exec(piece)?.[1])
  expect(drawing.length >= 5 && heedless.length === 0, `every part that shows a picture asks the switch first ${heedless.join()}`.trim())
}

console.log('Tonight on your apps')
{
  const at = (id: string, league: LeagueId, name: string, kickoffUtc: string, more: Partial<Fixture> = {}): Fixture => ({ ...fixture(id, league, name), kickoffUtc, ...more })
  const night = [
    at('late', 'epl', 'Premier League', '2026-12-26T20:00:00Z', { broadcasts: broadcastsFromNames(['Peacock']) }),
    at('early', 'laliga', 'La Liga', '2026-12-26T13:00:00Z'),
    at('on', 'ucl', 'UEFA Champions League', '2026-12-26T17:30:00Z', { status: 'live' }),
    at('done', 'epl', 'Premier League', '2026-12-26T12:30:00Z', { status: 'final', broadcasts: broadcastsFromNames(['Peacock']) }),
    at('usa', 'epl', 'Premier League', '2026-12-26T15:00:00Z', { broadcasts: broadcastsFromNames(['USA Network']) }),
    at('free', 'bundesliga', 'Bundesliga', '2026-12-26T14:30:00Z', { broadcasts: broadcastsFromNames(['Fandango']) }),
    at('nowhere', 'copaamerica', 'Copa América', '2026-12-26T14:30:00Z'),
  ]
  const plan = evening(night, ['peacock', 'espn-plus', 'paramount-plus'])
  expect(plan.yours.map((f) => f.id).join() === 'on,early,free,late', 'live first, then by kickoff, only what the fan can watch or what is free')
  expect(plan.elsewhere.map((f) => f.id).join() === 'usa', 'a game on a service the fan lacks is kept apart, and a game nobody shows is left out')
  expect(plan.finished === 1, 'finished games are counted, not listed')
  expect(plan.services.map((s) => `${s.name}:${s.games}`).join() === 'ESPN+:1,Fandango:1,Paramount+:1,Peacock:1', 'one button per app')
  expect(evening(night, ['youtube-tv']).services.some((s) => s.name === 'YouTube TV'), 'a channel inside a TV package counts under the package')
  const evening8 = new Date(2026, 11, 21, 20, 0)
  expect(dayWord(0, evening8) === 'Tonight' && dayWord(0, new Date(2026, 11, 21, 9, 0)) === 'Today' && dayWord(1, evening8) === 'Tomorrow', 'Today in the morning, Tonight in the evening')
  expect(/^Sat 26$/.test(dayChip(5, evening8)) && dayWord(5, evening8) === 'Saturday', 'later days go by name')
}

console.log('A calendar that keeps itself up to date')
{
  const row = (id: number, date: string, home: [number, string], away: [number, string], more: { league?: [number, string, string?]; short?: string } = {}) => ({
    fixture: { id, date, venue: { id: 1, name: 'Ground', city: null }, status: { long: '', short: more.short ?? 'NS', elapsed: null } },
    league: { id: more.league?.[0] ?? 39, name: more.league?.[1] ?? 'Premier League', country: 'England', season: 2026, round: more.league?.[2] ?? 'Regular Season - 18' },
    teams: { home: { id: home[0], name: home[1] }, away: { id: away[0], name: away[1] } },
    goals: { home: 3, away: 1 },
  })
  const now = new Date('2026-12-21T12:00:00Z')
  const rows = [
    row(1, '2026-12-26T17:30:00+00:00', [64, 'Hull City'], [40, 'Liverpool']),
    row(1, '2026-12-27T14:00:00+00:00', [64, 'Hull City'], [40, 'Liverpool']),
    row(2, '2027-05-30T15:00:00+00:00', [40, 'Liverpool'], [35, 'Bournemouth'], { short: 'TBD' }),
    row(3, '2026-12-20T14:00:00+00:00', [51, 'Brighton'], [40, 'Liverpool'], { short: 'FT' }),
    row(4, '2026-12-22T14:00:00+00:00', [999001, 'Tiny Town'], [999002, 'Small City'], { league: [45, 'FA Cup', '4th Qualifying Round'] }),
    row(5, '2026-12-28T14:00:00+00:00', [40, 'Liverpool'], [42, 'Arsenal'], { short: 'PST' }),
  ]
  const plan = planCalendar(rows, ['40'], { country: 'us' }, now)
  expect(plan.games === 4, 'one entry per game, and no qualifying rounds between clubs the fan does not follow')
  expect(plan.listings.some((l) => l.slug === 'eng.1' && l.day === '20261227') && !plan.listings.some((l) => l.day.startsWith('2027')), 'channels are looked up for the days ahead, not for next May')
  const text = plan.write({ 'eng.1|20261227': [{ date: '2026-12-27T14:00Z', home: 'Hull City', away: 'Liverpool', names: ['NBC', 'Telemundo'] }] }, 'https://site.test', 3)
  expect(text.includes('UID:1@pitchside.app') && text.includes('DTSTART:20261227T140000Z') && !text.includes('20261226T173000Z'), 'a game that moved is at its new time, under the same name')
  expect(/Watch: NBC\\, Peacock\\, Telemundo \(Spanish\)/.test(text.replace(/\r\n /g, '')), 'every channel is named, whatever the fan pays for')
  expect(text.includes('DTSTART;VALUE=DATE:20270530') && /time to be confirmed/.test(text.replace(/\r\n /g, '')), 'a day without a time is a whole-day entry')
  expect(/SUMMARY:Postponed: Liverpool vs Arsenal/.test(text), 'a postponed game says so')
  expect(!/3-1|3–1|3 - 1/.test(text) && text.includes('TRANSP:TRANSPARENT'), 'no scores, and nobody is marked busy')
  expect(text.includes('REFRESH-INTERVAL;VALUE=DURATION:PT3H') && text.includes('https://site.test/game/1'), 'asks to be read again every three hours, and links to the game')
  expect(text.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75), 'no line is too long for a calendar')
  const mexico = planCalendar(rows, ['40'], { country: 'mx' }, now)
  expect(mexico.listings.length === 0 && /HBO Max or FOX One/.test(mexico.write({}, 'https://site.test', 3)), 'in Mexico it names who has the competition there')
  planCalendar(rows, ['40'], { country: 'us' }, now)

  const inSpanish = planCalendar(rows, ['40'], { country: 'us', voice: 'es' }, now).write({ 'eng.1|20261227': [{ date: '2026-12-27T14:00Z', home: 'Hull City', away: 'Liverpool', names: ['NBC', 'Telemundo'] }] }, 'https://site.test', 3)
  expect(/Watch: Telemundo \(Spanish\)\\, NBC\\, Peacock/.test(inSpanish.replace(/\r\n /g, '')), 'a fan who wants the Spanish commentary finds it first in the calendar too')
  setVoice('es')
  expect(calendarLink(['liv'], 'us', 'https://site.test')!.query === 'teams=40&country=us&voice=es' && calendarLink(['liv'], 'us', 'https://site.test')!.key === 'teams=40&country=us', 'the address says so, and it is still the same calendar')
  setVoice(null)
  planCalendar(rows, ['40'], { country: 'us' }, now)

  const link = calendarLink(['liv', 'ars', 'league:ucl', 'nobody-knows'], 'ca', 'https://site.test')!
  expect(link.https === 'https://site.test/calendar.ics?teams=40,42&leagues=2&country=ca', 'the address holds clubs, competitions and country, and nothing else')
  expect(link.webcal.startsWith('webcal://site.test/') && link.google.includes(encodeURIComponent(link.webcal)), 'one link for Apple, one for Google')
  expect(calendarLink(['ars', 'league:ucl', 'liv'], 'ca', 'https://site.test')!.key === link.key, 'the order of following does not matter')
  expect(calendarLink([], 'us') === null, 'nobody followed, no calendar')
  const asked = questions(['40'], ['2'], { now: now.getTime() }) as { query: URLSearchParams; cut?: boolean }[]
  expect(asked.length === 11 && asked.filter((q) => q.cut).length === 9 && asked.slice(-1)[0].query.get('date') === '2026-12-22', 'one question per club and competition, plus nine shared days ending tomorrow')
  const { games: alerts, moved: movedWords } = planKickoffs([...rows, row(6, '2027-01-20T20:00:00+00:00', [40, 'Liverpool'], [50, 'Manchester City'])], ['40'], { country: 'us' }, now).write({ 'eng.1|20261227': [{ date: '2026-12-27T14:00Z', home: 'Hull City', away: 'Liverpool', names: ['NBC'] }] })
  expect(alerts.map((a) => a.id).join() === '1,5' && alerts[0].at === '2026-12-27T13:45:00.000Z' && !alerts[0].off, 'alerts for two weeks, a quarter of an hour before the new kickoff')
  expect(alerts[1].off, 'a postponed game takes its alert away')
  expect(alerts[0].note === notificationId('1') && /On Peacock|On NBC/.test(alerts[0].body) && alerts[0].title === 'HUL vs LIV in 15 min', 'filed under the number the app uses, in the words the app uses')
  expect(movedWords.title === 'Kickoff moved' && ['{matchup}', '{now}', '{was}'].every((blank) => movedWords.body.includes(blank)) && movedWords.locale === 'en-US', 'and with the words for a game that moved, for the phone to fill in')
  {
    const kickoff = row(1, '2026-12-26T17:30:00+00:00', [64, 'Hull City'], [40, 'Liverpool'])
    const nbc = { 'eng.1|20261226': [{ date: '2026-12-26T17:30Z', home: 'Hull City', away: 'Liverpool', names: ['NBC', 'Telemundo'] }] }
    const card = planCard(kickoff as never, { country: 'us' }, null, now)!
    expect(card.listings.length === 1 && card.listings[0].slug === 'eng.1', "a shared game's card first asks which channel it is on")
    const english = card.write(nbc)
    expect(english.title === 'Hull City vs Liverpool · Premier League' && english.description === 'Sat, Dec 26, 12:30 PM EST. Watch: NBC, Peacock, Telemundo (Spanish). Open it to see the game in your own time zone.', 'the line a chat shows under the picture')
    const white = planCard({ ...kickoff, teams: { home: { id: 541, name: 'Real Madrid' }, away: { id: 529, name: 'Barcelona' } } } as never, { country: 'us' }, null, now)!.write({})
    expect(/fill="#121813"[^>]*>RMA</.test(white.svg) && /fill="#FFFFFF"[^>]*>BAR</.test(white.svg), 'the letters on a white shirt are dark, on a blue one white')
    const spanish = planCard(kickoff as never, { country: 'mx', language: 'es' }, 'America/Mexico_City', now)!.write({})
    expect(/^Sáb 26 dic, 11:30 a\.m\. hora del centro de México\. Dónde ver: HBO Max o FOX One\./.test(spanish.description) && spanish.language === 'es', 'the same in the language, country and time zone of whoever shared it')
    expect([english, spanish].every((c) => !/>\s*[31]\s*</.test(c.svg) && !/3\s?[–-]\s?1/.test(c.svg + c.description)), 'and never the score, which these rows do hold')
    const odd = planCard({ ...kickoff, teams: { home: { id: 999777, name: 'Brave <b> & "Co"' }, away: { id: 40, name: 'Liverpool' } } } as never, { country: 'us' }, 'not/a zone', now)!.write({})
    expect(!odd.svg.includes('<b>') && odd.svg.includes('&lt;b&gt; &amp; &quot;Co&quot;') && odd.description.includes('EST'), 'odd names cannot break the picture, and an odd time zone is ignored')
    const html = page(odd, 'https://site.test/game/1', 'https://site.test/api/game?id=1&as=png') as string
    expect(!html.includes('<b>') && html.includes('og:image" content="https://site.test/api/game?id=1&amp;as=png"'), 'nor the page')
    const bots = new RegExp(`^${(JSON.parse(readFileSync('vercel.json', 'utf8')) as { rewrites: { has?: { value: string }[] }[] }).rewrites[0].has![0].value}$`)
    expect(['facebookexternalhit/1.1 Facebot Twitterbot/1.0', 'WhatsApp/2.23.20.0 A', 'TelegramBot (like TwitterBot)', 'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)'].every((ua) => bots.test(ua)) && !bots.test('Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1'), 'chat apps get the card, people get the app')
    planCalendar(rows, ['40'], { country: 'us' }, now)
    const plain = gameChatUrl({ ...epl, id: '77' })
    setCountry('ca')
    const fromCanada = gameChatUrl({ ...epl, id: '77' })
    setCountry('us')
    expect(/\/game\/77(\?z=[\w/]+)?$/.test(plain) && /\/game\/77\?c=ca/.test(fromCanada), 'a shared link says how to write its card, and nothing else')
  }
  expect((await isUpToDate()) as boolean, 'the packed copy the server runs is up to date (npm run build:server)')
}

console.log('The server: only what the app asks')
const ask = (q: string) => new URLSearchParams(q)
expect(isAppQuestion('fixtures', ask('live=all')) && isAppQuestion('fixtures', ask('team=529&next=1')), "the app's own questions are answered")
expect(isAppQuestion('fixtures/headtohead', ask('h2h=40-42&last=6')) && isAppQuestion('players/topscorers', ask('league=39&season=2026')) && isAppQuestion('injuries', ask('fixture=1557517')) && !isAppQuestion('injuries', ask('league=39&season=2026')), 'past meetings, top scorers and who is out of a game too')
expect(!isAppQuestion('fixtures', ask('league=39&season=2026')) && !isAppQuestion('odds', ask('')) && !isAppQuestion('fixtures', ask('live=all&x=1')) && !isAppQuestion('constructor', ask('')), 'anything else is refused')
expect(JSON.stringify(publicStatus({ response: { account: { firstname: 'A', email: 'a@b.c' }, subscription: { plan: 'Ultra', end: '2027-01-14' }, requests: { current: 1 } } })).includes('a@b.c') === false, "the status address never shows the owner's details")
expect(!bodyIsClean(JSON.stringify({ errors: { requests: 'limit' }, response: [] })) && bodyIsClean(JSON.stringify({ errors: [], response: [] })), "an error dressed up as an answer is not kept, and an empty answer is fine")
const [liveSeconds] = freshness('fixtures', ask('live=all'))
expect(liveSeconds <= 15, 'live scores are never more than 15 seconds old on the server')
const from1 = (origin?: string) => originAllowed({ headers: { host: 'pitchside-multibrands1.vercel.app', ...(origin ? { origin } : {}) } })
expect(from1('capacitor://localhost') && from1('https://localhost') && from1('https://pitchside-multibrands1.vercel.app') && !from1('https://evil.example') && !from1('https://pitchside-fake.vercel.app'), 'the site and both phone apps may ask, other sites may not')
let refused = 0
for (let i = 0; i < 40; i += 1) if (overLimit({ headers: { 'x-real-ip': '203.0.113.9' } }, 'test', { perMinute: 30, perHour: 100, perDay: 200 }, 1_000_000 + i)) refused += 1
const knock = (method: string) => {
  let status = 200
  const reply = { setHeader: () => undefined, status: (code: number) => ((status = code), reply), json: () => reply, end: () => reply }
  admit({ method, headers: {} }, reply, 'test', null)
  return status
}
expect(knock('GET') === 200 && knock('HEAD') === 200 && knock('POST') === 405, 'a calendar app may ask first whether the calendar is there, and nobody may write to it')
expect(refused === 10 && !overLimit({ headers: { 'x-real-ip': '203.0.113.10' } }, 'test', { perMinute: 30, perHour: 100, perDay: 200 }, 1_000_000), 'one greedy visitor is slowed down, the next one is not')
{
  const visit = (address: string, now: number) => overLimit({ headers: { 'x-real-ip': address } }, 'test', { perMinute: 30, perHour: 100, perDay: 200 }, now)
  forgetVisitors()
  visit('203.0.113.1', 0)
  visit('203.0.113.2', 3_600_000)
  visit('203.0.113.3', 86_400_000 + 60_000)
  expect(remembered() === 2, 'an internet address that has not been back for a day is forgotten')
  for (let i = 0; i < 5100; i += 1) visit(`198.51.${i >> 8}.${i & 255}`, 86_400_000 + 120_000)
  expect(remembered() === 5000, 'and there is never a long list of them')
  forgetVisitors()
}
expect(daysBetween('2026-12-26', '2026-12-28').length === 3 && daysBetween('2026-12-28', '2026-12-26').length === 0 && daysBetween('2026-01-01', '2026-12-31').length <= 21, 'a stretch of days, never a whole year')
const world = [{ fixture: { id: 1, status: { short: 'NS' } }, league: { id: 39 }, teams: { home: { id: 40 }, away: { id: 42 } }, goals: {} }, { fixture: { id: 2, status: { short: 'NS' } }, league: { id: 140 }, teams: { home: { id: 529 }, away: { id: 541 } }, goals: {}, extra: 'x' }]
expect(pick(world, new Set([42]), new Set()).length === 1 && pick(world, new Set(), new Set([140]))[0].fixture.id === 2 && pick(world, new Set([1]), new Set()).length === 0, "one fan's games are cut out of the shared list")
expect(!('extra' in trim(world[1])), 'and carry only what the app shows')
const seasons = currentSeasons([{ league: { id: 253 }, seasons: [{ year: 2026, start: '2026-02-21', end: '2026-12-05', current: false }, { year: 2027, start: '2027-02-19', end: '2027-11-01', current: true }] }, { league: { id: 39 }, seasons: [{ year: 2026, start: '2026-08-15', end: '2027-05-23', current: true }] }])
expect(seasons.seasons[253] === 2027 && seasons.seasons[39] === 2026 && seasons.twoYears.join() === '39', 'the season comes from the source: MLS turned over, England runs across the new year')
expect(readCalendar('x'.repeat(70_000), null) === null, 'an oversized calendar link is refused')

{
  // A pretend data source that refuses anything in a hurry.
  const realFetch = globalThis.fetch
  process.env.APIFOOTBALL_UPSTREAM = 'https://source.test'
  let together = 0
  let most = 0
  let asked = 0
  let grumpy = 1
  globalThis.fetch = (async () => {
    asked += 1
    together += 1
    most = Math.max(most, together)
    await new Promise((done) => setTimeout(done, 5))
    together -= 1
    const body = grumpy-- > 0 ? { errors: { rateLimit: 'Too many requests.' }, response: [] } : { errors: [], response: [{ day: asked }] }
    return new Response(JSON.stringify(body))
  }) as typeof fetch
  const days = daysBetween('2026-12-14', '2026-12-29') as string[]
  const answers = (await Promise.all([...days, ...days].map((d) => askSource('fixtures', ask(`date=${d}`))))) as { clean: boolean }[]
  expect(answers.every((a) => a.clean) && asked === days.length + 1, 'a fresh server fetches sixteen days without a hole, asks each day once, and asks again when told to slow down')
  expect(most <= 5, 'never more than five questions at the same moment')
  const kept = (await askSource('fixtures', ask('date=2026-12-14'), 0)) as { body: string }
  expect(asked === days.length + 1 && kept.body.includes('day'), 'a fresh answer is reused')
  forgetAnswers()
  await askSource('fixtures', ask('date=2026-12-20'), 0)
  globalThis.fetch = (async () => {
    throw new Error('down')
  }) as typeof fetch
  expect(((await askSource('fixtures', ask('date=2026-12-20'))) as { clean: boolean }).clean, "when the source is down, the last hour's schedule stands in")
  await askSource('fixtures', ask('live=all')).then(
    () => expect(false, 'live scores are never served old'),
    () => expect(true, 'live scores are never served old'),
  )
  globalThis.fetch = realFetch
}

console.log("The broadcaster's own list")
const blank = [{ date: '2026-12-26T12:30Z', home: 'Aston Villa', away: 'Leeds United', names: [] as string[] }, { date: '2026-12-26T15:00Z', home: 'Fulham', away: 'Brighton & Hove Albion', names: ['USA Net'] }]
const filled = fillFromChecked('eng.1', '20261226', blank) as (typeof blank[number] & { by?: string })[]
expect(filled[0].names.join() === 'USA Network,Universo' && filled[0].by === 'NBC Sports', 'a game the feed leaves blank gets the channel from the list we read, and the one in Spanish too')
expect(filled[1].names.join() === 'USA Net' && !filled[1].by, 'as soon as the feed names a channel, the feed wins')
expect(fillFromChecked('eng.1', '20261227', blank)[0].names.length === 0, 'a game moved to another day goes back to "not set yet"')
expect((CHECKED as { days: Record<string, unknown[][]> }[]).every((l) => Object.entries(l.days).every(([day, games]) => /^20\d{6}$/.test(day) && games.every((g) => g.length === 3))), 'every line of the list is complete')
const readByHand = { ...epl, broadcasts: broadcastsFromNames(['USA Network'], 'NBC Sports', '2026-12-21') }
expect(accessFor(readByHand, ['peacock']).label === 'Needs USA Network' && accessFor(readByHand, ['youtube-tv']).state === 'owned', 'and it counts like any other listing')

{
  const mxList = [{ league: 'mex.1', country: 'mx', by: 'ViX', checked: '2027-01-07', days: { 20270108: [['Atlas', 'León', ['ViX Premium', 'TUDN']]] } }]
  const mxGame = [{ date: '2027-01-09T03:00Z', home: 'Atlas', away: 'León', names: [] as string[] }]
  expect(fillFromChecked('mex.1', '20270108', mxGame, 'mx', mxList)[0].names.join() === 'ViX Premium,TUDN' && fillFromChecked('mex.1', '20270108', mxGame, 'us', mxList)[0].names.length === 0, 'a list for Mexico is for Mexico alone')
  const onlySpanish = [{ league: 'eng.1', adds: true, by: 'Telemundo', checked: '2026-12-22', days: { 20261226: [['Aston Villa', 'Leeds United', ['Universo']]] } }]
  expect(fillFromChecked('eng.1', '20261226', blank, 'us', onlySpanish)[0].names.length === 0, 'the broadcast in Spanish never stands alone while the one in English is not named')
}

console.log("The broadcasters' schedules, read by a robot")
{
  expect(eastern(2026, 12, 26, 7, 30) === '2026-12-26T12:30:00.000Z' && eastern(2026, 8, 22, 15, 0) === '2026-08-22T19:00:00.000Z' && eastern(2027, 3, 14, 12, 0) === '2027-03-14T16:00:00.000Z', 'hours on the East Coast, summer and winter')
  expect(hourOf('12pm').join() === '12,0' && hourOf('12:15 a.m.').join() === '0,15' && hourOf('Noon').join() === '12,0' && hourOf('7:48am').join() === '7,48' && hourOf('TBD') === null, 'hours the way the pages write them')
  const now = new Date('2026-12-22T12:00:00Z')
  const nbc = readNbc('<p>Saturday 26 December</p><p>7:30am: Aston Villa v Leeds United — USA — <a href="#">Watch on USA</a></p><p>10am: Fulham v Brighton &amp; Hove Albion — Watch live on Peacock</p><p>12:30pm: Hull City v Liverpool — NBC — Watch live on Peacock</p><p>Arsenal 3-0 Coventry City — Recap</p><p>Friday 1 January</p><p>3pm: Leeds United v Everton — USA</p><p>Tuesday 5 January</p><p>2:30pm: Fulham v Chelsea</p>', now)
  expect(nbc.map((g: { day: string; home: string; names: string[] }) => `${g.day} ${g.home}: ${g.names.join('+')}`).join(' | ') === '20261226 Aston Villa: USA Network | 20261226 Fulham: Peacock | 20261226 Hull City: NBC+Peacock | 20270101 Leeds United: USA Network', "NBC's page: only games with a channel, and January is next year")
  const table = (...rows: string[][]) => `<table>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`
  const tsn = readTsn(table(['Date', 'Time (ET)', 'Home', 'Away', 'Network'], ['Sunday, January 3, 2027', '10:15am', 'Real Madrid', 'Getafe', 'TSN4'], ['Sunday, January 3, 2027', '2:48pm', 'Celta', 'Deportivo', 'TSNP'], ['Monday, January 4, 2027', 'TBD', 'Real Betis', 'Alaves', 'TSNP']) + table(['Final', 'Home', 'Away', 'Time (ET)', 'Network'], ['Friday, December 18, 2026', 'Vancouver Whitecaps', 'New England', '9pm', 'TSN1']), 'esp.1', now)
  expect(tsn.map((g: { at: string; names: string[] }) => `${g.at.slice(0, 16)} ${g.names[0]}`).join(' | ') === '2027-01-03T15:15 TSN4 | 2027-01-03T19:48 TSN Premium | 2026-12-19T02:00 TSN1', "TSN's tables, whatever the order of their columns")
  expect(tsnChannel('TSN3/4').join() === 'TSN3/4' && tsnChannel('TSN+').join() === 'TSN Premium' && tsnChannel('CTV') === null, 'and its names for its own channels')
  const rows = [{ ...nbc[0], by: 'NBC Sports', checked: '2026-12-22', family: ['USA Net', 'Peacock', 'NBC'] }]
  const feed = [{ id: '7', date: '2026-12-26T12:30Z', home: 'Aston Villa', homeShort: 'Aston Villa', away: 'Leeds United', awayShort: 'Leeds', names: ['Peacock', 'Tele'] }]
  expect(addSchedule(feed, rows)[0].names.join() === 'USA Network,Tele' && addSchedule(feed, rows)[0].id === '7', "a broadcaster's word about its own channels beats the feed, and other people's channels stay")
  expect(addSchedule([], rows).length === 1 && accessFor({ ...epl, kickoffUtc: '2026-12-26T12:30:00Z', broadcasts: broadcastsFromNames(addSchedule([], rows)[0].names) }, []).label === 'Needs USA Network', 'where there is no feed, the schedule is the list')
  const before = [{ id: 'tsn', by: 'TSN', country: 'ca', readAt: '2026-12-20T00:00:00Z', games: [{ league: 'esp.1', day: '20261220', at: '2026-12-20T15:00:00.000Z', home: 'Celta', away: 'Atletico Madrid', names: ['TSN4'] }, { league: 'esp.1', day: '20261201', at: '2026-12-01T15:00:00.000Z', home: 'Old', away: 'Game', names: ['TSN4'] }] }]
  const get = async (url: string) => (/nbcsports/.test(url) ? '<p>Nothing here any more</p>' : /beinsports/.test(url) ? '{"rows":[{"title":"Club de Soccer"}]}' : table(['Date', 'Time (ET)', 'Home', 'Away', 'Network'], ['Sunday, January 3, 2027', '10:15am', 'Real Madrid', 'Getafe', 'TSN4']))
  const { sources, trouble } = await readAll({ before, now, get, wait: 0 })
  const read = (id: string) => sources.find((s: { id: string }) => s.id === id)
  expect(sources.length === 2 && read('tsn').games.length === 6 && read('tsn').games[0].home === 'Celta' && trouble.length === 1 && /NBC/.test(trouble[0]), 'games just played are kept a few days, and a page nobody can read any more is reported')
  expect(read('bein').games.length === 0 && read('bein').readAt === now.toISOString(), "a week without a game of beIN's leagues has been read all the same")
}

console.log("beIN's own TV guide")
{
  const show = (channel: string, title: string, subTitle: string, from: string, minutes = 125) => ({ title, startDate: from, endDate: new Date(Date.parse(from) + minutes * 60_000).toISOString(), live: true, replay: false, channel: { name: channel }, data: { subTitle } })
  const guide = JSON.stringify({
    rows: [
      show('beIN SPORTS Español', 'Fútbol Portugués Primeira Liga', 'Benfica vs. Sporting CP', '2026-12-29T20:40:00.000Z'),
      show('beIN SPORTS', 'Liga Zon Sagres', 'Benfica vs. Sporting CP', '2026-12-29T20:40:00.000Z'),
      show('beIN SPORTS 3', 'Liga Zon Sagres', 'Benfica vs. Sporting CP', '2026-12-29T20:40:00.000Z'),
      show('beIN SPORTS', 'The Express Preview', '', '2026-12-29T20:30:00.000Z', 10),
      show('beIN SPORTS 4', 'Fútbol Ligue 1', 'FC Lorient vs. AJ Auxerre', '2027-01-02T19:50:00.000Z'),
      show('beIN SPORTS XTRA ñ', 'Fútbol Ligue 1', 'FC Lorient vs. AJ Auxerre', '2027-01-02T19:50:00.000Z', 10),
      show('beIN SPORTS 5', 'Fútbol Ligue 1', 'AS Monaco vs. OGC Nice', '2027-01-02T19:50:00.000Z'),
      show('beIN SPORTS Español', 'Fútbol Ligue 1', 'Monaco FC vs. OGC Nice', '2027-01-02T19:50:00.000Z'),
      show('beIN SPORTS 6', 'Taça de Portugal', 'Gil Vicente FC vs. SC Braga', '2027-01-03T17:55:00.000Z'),
      show('beIN SPORTS 7', 'French Ligue 2 Soccer', 'FC Annecy vs. AS Saint-Etienne', '2027-01-04T19:35:00.000Z'),
      show('beIN SPORTS', 'Turkish Süper Lig Soccer', 'Fenerbahçe SK vs. Kasımpaşa', '2027-01-16T16:50:00.000Z'),
    ],
  })
  const games: { league: string; day: string; at: string; home: string; away: string; names: string[] }[] = readBein(guide)
  expect(
    games.map((g) => `${g.league} ${g.day} ${g.at.slice(11, 16)} ${g.home}: ${g.names.join('+')}`).join(' | ') ===
      'por.1 20261229 20:45 Benfica: beIN SPORTS | fra.1 20270102 20:00 FC Lorient: beIN SPORTS CONNECT | fra.1 20270102 20:00 AS Monaco: beIN SPORTS | tur.1 20270116 17:00 Fenerbahçe SK: beIN SPORTS',
    'each league game once, at its kickoff, on TV or only in the app; no previews, cups or second divisions',
  )
  let refused = ''
  try {
    readBein('{"rows":[]}')
  } catch (error) {
    refused = String(error)
  }
  expect(/came back empty/.test(refused), 'a guide without any program at all is a fault, and not a quiet week')
  const feed = [{ id: '9', date: '2026-12-29T20:45Z', home: 'Benfica', homeShort: 'Benfica', away: 'Sporting CP', awayShort: 'Sporting', names: [] as string[] }]
  const told = addSchedule(feed, [{ ...games[0], by: 'beIN SPORTS', checked: '2026-12-29', family: ['beIN SPORTS', 'beIN SPORTS CONNECT'] }])
  expect(told.length === 1 && told[0].names.join() === 'beIN SPORTS' && told[0].by === 'beIN SPORTS', 'it names the channel where the listings named nobody')
  const french = addSchedule([{ ...feed[0], date: '2027-01-02T20:00Z', home: 'Lorient', homeShort: '', away: 'AJ Auxerre', awayShort: '', names: ['beIn Sports'] }], [{ ...games[1], by: 'beIN SPORTS', checked: '2026-12-29', family: ['beIN SPORTS', 'beIN SPORTS CONNECT'] }])
  expect(french[0].names.join() === 'beIN SPORTS CONNECT', "and has the last word about beIN's own channels")
  expect(nameScore('Lyon', 'Olympique Lyonnais') === 1 && nameScore('Stade Brestois 29', 'Brest') >= 0.5 && nameScore('Rennes', 'Stade Rennais') === 1 && nameScore('Kasimpasa', 'Kasımpaşa') === 1, 'French and Turkish clubs under the names both sides use')
}

console.log('The weekly test of the channels, and what the morning check says about it')
{
  const said = (...names: string[]) => ({ league: 'eng.1', day: '20261226', at: '2026-12-26T12:30:00Z', home: 'Aston Villa', away: 'Leeds United', names })
  const nbcFamily = ['NBC', 'USA', 'USA Net', 'USA Network', 'Peacock']
  const verdict = (theirs: string[], ...ours: string[]) => judge(said(...theirs), ours.length ? listed(epl, ...ours) : epl, nbcFamily).verdict
  expect(verdict(['USA Network'], 'USA Net') === 'right' && verdict(['USA Network'], 'USA Net', 'Universo') === 'right' && verdict(['NBC', 'Peacock'], 'NBC') === 'right', 'the same channel under another name, or with the one in Spanish beside it, is right')
  expect(verdict(['USA Network'], 'Peacock') === 'wrong' && verdict(['Peacock'], 'Peacock', 'NBC') === 'wrong' && verdict(['NBC', 'Peacock'], 'Peacock') === 'wrong', 'another channel, one too many or one too few is wrong')
  expect(verdict(['USA Network']) === 'waiting' && judge(said('USA Network'), undefined).verdict === 'absent', 'and so is told apart from "not set yet" and from a game we do not have')
  setCountry('ca')
  const inCanada = (theirs: string, ours: string) => judge({ ...said(theirs), league: 'esp.1' }, listed(laliga, ours)).verdict
  expect(inCanada('TSN4', 'TSN4') === 'right' && inCanada('TSN4', 'TSN1') === 'wrong' && inCanada('TSN Premium', 'TSN4') === 'wrong', 'in Canada down to the number of the channel')
  setCountry('us')
  const now = Date.parse('2026-12-29T10:23:00Z')
  const read = (day: string) => ({ schedules: [{ by: 'TSN', readAt: `${day}T09:07:00Z` }], tests: [{ at: '2026-12-28T09:41:00Z', asked: 40, right: 40, wrong: 0, waiting: 0, absent: 0, notes: [] as string[] }] })
  expect(schedulesTrouble(read('2026-12-29'), now) === '' && /TSN has not been read for 4 days/.test(schedulesTrouble(read('2026-12-25'), now)) && schedulesTrouble({}, now) !== '', 'a schedule nobody has read for three days is reported')
  expect(/schedule of beIN SPORTS cannot be read at all/.test(schedulesTrouble(read('2026-12-29'), now, ['TSN', 'beIN SPORTS'])) && schedulesTrouble(read('2026-12-29'), now, ['TSN']) === '', 'and so is a broadcaster whose schedule never arrives')
  const tested = (last: object) => testTrouble({ tests: [{ ...read('2026-12-29').tests[0], ...last }] }, now)
  expect(tested({}) === '' && tested({ right: 38, waiting: 2 }) === '' && /38 of 40/.test(tested({ right: 38, wrong: 2, notes: ['one', 'two'] })) && /30 of 40/.test(tested({ right: 30, waiting: 10 })), 'so are wrong channels, and too many that are missing')
  expect(/has not run for 10 days/.test(tested({ at: '2026-12-19T09:41:00Z' })) && testTrouble({}, now) !== '', 'and a test that does not run any more')
}

console.log('When the channel robot is late')
{
  const { checks, readNow, setSchedules } = await import('../api/_schedules.js')
  const realFetch = globalThis.fetch
  const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString()
  const said = (by: string, h: number) => ({ id: by === 'nbc' ? 'nbc-premier-league' : by, by, country: 'us', readAt: hoursAgo(h), games: [] })
  let questions: string[] = []
  /** The robot's file, what our own server would read, and how long that takes. */
  const world = (robot: ReturnType<typeof said>[] | null, own: ReturnType<typeof said>[] | null, takes = 0) => {
    questions = []
    setSchedules(null)
    globalThis.fetch = (async (input: string | URL) => {
      const url = String(input)
      questions.push(url)
      if (url.includes('score.json')) return Response.json({ weeks: [] })
      if (url.includes('about=schedules')) {
        await new Promise((done) => setTimeout(done, takes))
        return own ? Response.json({ sources: own }) : new Response('', { status: 502 })
      }
      return robot ? Response.json({ sources: robot }) : new Response('', { status: 404 })
    }) as typeof fetch
  }
  const ages = async () => (await checks()).schedules.map((s) => `${s.by} ${Math.round((Date.now() - Date.parse(s.readAt)) / 3_600_000)}`).join()
  const askedOurselves = () => questions.some((url) => url.includes('about=schedules'))

  world([said('nbc', 3), said('tsn', 3), said('bein', 3)], [said('nbc', 0)])
  expect((await ages()) === 'nbc 3,tsn 3,bein 3' && !askedOurselves(), 'a robot that came this morning is believed, and nobody else is asked')
  world([said('nbc', 3), said('tsn', 3)], [said('bein', 0)])
  expect((await ages()) === 'nbc 3,tsn 3,bein 0', 'a broadcaster that was added since is read at once, without waiting for the next round')
  world([said('nbc', 30), said('tsn', 30)], [said('nbc', 0), said('tsn', 40)])
  expect((await ages()) === 'nbc 0,tsn 30', 'when it is late the server reads the pages itself, and each broadcaster keeps its newest reading')
  world([said('nbc', 3), said('tsn', 30)], [said('nbc', 5), said('tsn', 0)])
  expect((await ages()) === 'nbc 3,tsn 0', 'the same when it came, but could not read one of them')
  world(null, [said('nbc', 1)])
  expect((await ages()) === 'nbc 1', 'also when its file is gone')
  world([said('nbc', 30)], null)
  expect((await ages()) === 'nbc 30', 'an old reading is better than none')
  world([said('nbc', 30)], [said('nbc', 0)], 2700)
  const asked = Date.now()
  expect((await ages()) === 'nbc 30' && Date.now() - asked < 2650, 'nobody waits long for a reading that is just being made')

  let readings = 0
  const pages = async () => {
    readings += 1
    return { sources: [said('nbc', 0)], trouble: [] }
  }
  const [one, two] = await Promise.all([readNow(pages), readNow(pages)])
  const three = await readNow(pages)
  expect(readings === 1 && one.whole && two.sources.length === 1 && three.at === one.at, 'and the pages are read once an hour at most, whoever asks')
  setSchedules(null)
  globalThis.fetch = realFetch
}

if (failures) {
  console.log(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nAll checks passed')
