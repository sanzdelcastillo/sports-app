/**
 * Checks the "My apps" labelling rules without a browser.
 * Run: npm run check:access
 */
import { accessFor, broadcastFromListing, CARRIED_BY, coverageFor, destinationsForFixture, mappedRouteIds, PROVIDER_BY_ID, PROVIDERS, RIGHTS_REVIEWED_ON } from '../src/data/watch'
import { broadcastsFromNames, easternDay, listingSlug, matchListings, nameScore } from '../src/services/broadcasts'
// @ts-expect-error plain JS function module
import { compact as compactListings } from '../api/broadcasts.js'
import type { DestinationId, Fixture, LeagueId } from '../src/domain/types'
import { diffWeek, mergeChanges, snapshotWeek } from '../src/lib/changes'
import { buildIcs, escapeIcs } from '../src/lib/ics'
import { buildWeekText } from '../src/lib/shareWeek'
import { favoritesComplete } from '../src/services/fixtures'
import { anyInPlay, applyLive, type LiveUpdate } from '../src/services/livescores'
import { mapLineups, mapStandings, seasonFor, shapeOf } from '../src/services/matchExtras'
import { mapFixture, statusOf, teamFromProvider } from '../src/services/apiFootball'
import { inferStatus, involvesTeam, scoreLabel } from '../src/lib/status'
import { liveClockLabel } from '../src/components/LiveClock'
import { mapEvents, mapStats } from '../src/services/matchExtras'
import { getLeague, leagueIdFromFollow } from '../src/data/leagues'
import { leagueForEntry, searchLeagues } from '../src/services/leagues'
import { followKeywords, isForYou } from '../src/services/news'
// @ts-expect-error plain JS function module
import { parseRss, sizedPictures } from '../api/news.js'
import { getTeam } from '../src/data/teams'
import { decodeSetup, encodeSetup } from '../src/lib/setupCode'
import { gameShareText } from '../src/lib/shareGame'
import { mapPlayerSeason, sumCareer, totals, wikiNameCandidates, type PlayerCompetitionStats } from '../src/services/players'
import { playerKeywords } from '../src/screens/Player'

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
expect(accessFor(buli, []).state === 'free', 'Bundesliga → free even with nothing ticked')
expect(accessFor(buli, []).destination.shortName === 'Fandango', 'Bundesliga free destination is Fandango')
expect(accessFor(other, ['peacock', 'espn-plus']).state === 'unknown', 'unmapped competition → unknown regardless of apps')
expect(accessFor(ucl, ['paramount-plus']).state === 'owned', 'UCL + Paramount+ ticked → owned')
expect(accessFor(ucl, []).label === 'Needs Paramount+', 'missing label names the service')
const laliga = fixture('liga-1', 'laliga', 'La Liga')
const viaHulu = accessFor(laliga, ['hulu-live'])
expect(viaHulu.state === 'owned' && viaHulu.openName === 'ESPN+' && viaHulu.label === 'In your apps · ESPN+' && viaHulu.where === 'ESPN+ (with Hulu Live)', 'La Liga is yours through Hulu + Live TV, which includes ESPN+ — watched in the ESPN app')

console.log('A selected-games outlet never claims a game')
const someBuli = accessFor(buli, ['usa-network'])
expect(someBuli.state === 'free' && someBuli.destination.id === 'fandango', 'ticking USA Network does not mark every Bundesliga game as yours')
expect(destinationsForFixture(buli, []).some((d) => d.id === 'usa-network' && d.some), 'USA Network is still shown as a selected-games option')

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
expect(accessFor(strange, ['peacock']).label === 'Needs Some New Channel' && accessFor(strange, ['peacock']).destination.id === 'other-tv', 'an outlet we do not know is shown by its listed name')
expect(accessFor(listed(laliga, 'ESPN Deportes', 'ESPN+'), ['espn-unlimited']).label === 'In your apps · ESPN+', 'ESPN Unlimited includes ESPN+')
const friendly = { ...fixture('fr-1', 'l10', 'Friendlies'), homeTeamId: 'usa-test', awayTeamId: 'che' }
expect(accessFor(listed(friendly, 'TNT'), ['hbo-max']).openName === 'HBO Max', 'a TNT game is yours through HBO Max')
expect(accessFor(listed(friendly, 'TNT'), ['fubo']).state === 'missing', 'Fubo has no TNT')

console.log('Listings feed helpers')
expect(broadcastFromListing('USA Net')?.id === 'usa-network' && broadcastFromListing('CBSSN')?.id === 'cbs-sports' && broadcastFromListing('Tele')?.id === 'telemundo', 'feed names map to our outlets')
expect(broadcastFromListing('  ') === null, 'blank names are dropped')
expect(easternDay('2026-12-06T00:30:00Z') === '20261205', 'a 7:30 pm ET kickoff files under that Eastern day')
expect(listingSlug(epl) === 'eng.1' && listingSlug(friendly) === 'fifa.friendly' && listingSlug(other) === null, 'league codes: known, friendlies, none')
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
const cov = coverageFor([epl, ucl, buli, other, listed(epl, 'Peacock')], ['peacock'])
expect(cov.total === 5, 'total counts every fixture')
expect(cov.owned === 1 && cov.free === 1 && cov.missing === 1 && cov.pending === 1 && cov.unknown === 1, 'one of each state')
expect(cov.gaps.length === 1 && cov.gaps[0].shortName === 'Paramount+' && cov.gaps[0].games === 1, 'gap names Paramount+ once')

console.log('Share text')
const text = buildWeekText([listed(epl, 'Peacock'), buli, fixture('done', 'epl', 'Premier League', 'final')], ['peacock'], { includeAccess: true })
expect(text.includes('Peacock (in your apps)'), 'share text marks owned games')
expect(text.includes('Fandango (free)'), 'share text marks free games')
expect(!text.includes('done'), 'share text skips finished games')
expect(!/\b1\s*[–-]\s*0\b/.test(text), 'share text never includes a score')
const plain = buildWeekText([ucl, onUsa], ['youtube-tv'], { includeAccess: false })
expect(!plain.includes('(not in your apps)') && !plain.includes('YouTube TV'), 'includeAccess=false drops personal notes and the sender\'s TV package')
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
expect(isForYou({ title: 'Odegaard double leads Arsenal to victory', link: 'x', source: 'x', publishedAt: null }, playerKeywords('M. Ødegaard')), 'a headline spelled "Odegaard" finds the player stored as "Ødegaard"')

console.log('Rights map hygiene')
expect(/^\d{4}-\d{2}-\d{2}$/.test(RIGHTS_REVIEWED_ON), 'RIGHTS_REVIEWED_ON is a date')
const ids = new Set<DestinationId>()
for (const p of PROVIDERS) {
  expect(!ids.has(p.id), `provider id ${p.id} is unique`)
  ids.add(p.id)
  expect(p.url.startsWith('https://'), `${p.shortName} has an https url`)
}
expect(mappedRouteIds().every((id) => id in PROVIDER_BY_ID), 'every outlet in the competition map is a known app or channel')
expect(
  Object.entries(CARRIED_BY).every(([id, carriers]) => id in PROVIDER_BY_ID && (carriers ?? []).every((c) => c in PROVIDER_BY_ID && PROVIDER_BY_ID[c].kind !== 'linear')),
  'every channel is carried only by known apps or TV packages',
)
for (const old of ['apple-tv-mls', 'peacock', 'espn-plus', 'paramount-plus', 'bein', 'univision', 'dazn', 'fox', 'usa-network', 'nbc', 'cbs-sports', 'fandango'] as DestinationId[]) {
  expect(old in PROVIDER_BY_ID, `saved tick "${old}" from the earlier version still means something`)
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
expect(ics.includes('Peacock (in your apps)'), 'access note in description')
expect(ics.split('BEGIN:VEVENT').length - 1 === 2, 'one VEVENT per fixture')
expect(escapeIcs('a,b;c\nd') === 'a\\,b\\;c\\nd', 'escapes commas, semicolons, newlines')
expect(ics.split('\r\n').every((line) => line.length <= 75), 'no line exceeds 75 characters')

console.log('Last-good cache and merge precedence')
const seedLike = fixture('same-id', 'epl', 'Premier League')
const liveMoved = { ...seedLike, kickoffUtc: '2026-09-19T16:30:00Z' }
const win = favoritesComplete([liveMoved], ['ars'], new Date('2026-09-18T00:00:00Z'), new Date('2026-09-21T00:00:00Z'), [seedLike])
expect(win.fixtures.find((f) => f.id === 'same-id')?.kickoffUtc === liveMoved.kickoffUtc, 'live kickoff beats cached copy of the same game')
const offline = favoritesComplete([], ['ars'], new Date('2026-09-18T00:00:00Z'), new Date('2026-09-21T00:00:00Z'), [seedLike])
expect(offline.fixtures.some((f) => f.id === 'same-id'), 'cached fixtures fill the week when live is empty')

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

console.log('Live clock, scores and match report')
expect(scoreLabel(null, 'live') === '0' && scoreLabel(null, 'final') === '—' && scoreLabel(null, 'scheduled') === '—', 'live with no score reads 0; unknown finals stay blank')
const liveFx = { ...cupTie!, status: 'live' as const, liveMinute: 23, livePeriod: '1H', liveMinuteAt: new Date(Date.now() - 95_000).toISOString() }
expect(liveClockLabel(liveFx).text === '24:35', 'clock counts seconds between feed updates')
expect(liveClockLabel({ ...liveFx, liveMinute: 44, liveMinuteAt: new Date(Date.now() - 130_000).toISOString() }).text === "45+1'", 'clock stops at the end of the half and shows added time')
expect(liveClockLabel({ ...liveFx, livePeriod: 'HT' }).text === 'HT', 'half time')
const ev = mapEvents([
  { time: { elapsed: 58, extra: null }, team: { id: 42, name: 'Arsenal' }, player: { id: 1, name: 'Bruno' }, assist: { id: 2, name: 'Rice' }, type: 'Goal', detail: 'Normal Goal' },
  { time: { elapsed: 28, extra: null }, team: { id: 57, name: 'Ipswich' }, player: { id: 3, name: 'Reinildo' }, assist: { id: null, name: null }, type: 'Card', detail: 'Yellow Card', comments: 'Foul' },
  { time: { elapsed: 45, extra: 2 }, team: { id: 42, name: 'Arsenal' }, player: { id: 4, name: 'White' }, assist: { id: 5, name: 'Timber' }, type: 'subst', detail: 'Substitution 1' },
], '57')
expect(ev.map((e) => e.kind).join(',') === 'yellow,sub,goal', 'events sorted by minute with kinds')
expect(ev[2].side === 'away' && ev[2].detail === 'assist Rice' && ev[1].detail === 'for Timber' && ev[1].extra === 2, 'sides, details and added time')
const st = mapStats([
  { team: { id: 57, name: 'Ipswich' }, statistics: [{ type: 'Shots on Goal', value: 3 }, { type: 'Ball Possession', value: '38%' }, { type: 'expected_goals', value: '0.8' }] },
  { team: { id: 42, name: 'Arsenal' }, statistics: [{ type: 'Shots on Goal', value: 5 }, { type: 'Ball Possession', value: '62%' }, { type: 'expected_goals', value: '2.1' }] },
], '57')
expect(st[0].label === 'Ball Possession' && st[0].percent && st[0].away === 62 && st[1].label.includes('xG'), 'possession first, percent parsed, xG labelled')

console.log('Lineups and standings')
const lu = mapLineups([
  { team: { id: 57, name: 'Ipswich' }, coach: { id: 1, name: 'K. McKenna' }, formation: '4-2-3-1', startXI: [{ player: { id: 10, name: 'A. Palmer', number: 1, pos: 'G', grid: '1:1' } }, { player: { id: 11, name: 'L. Davis', number: 3, pos: 'D', grid: '2:1' } }], substitutes: [{ player: { id: 12, name: 'C. Walton', number: 28, pos: 'G', grid: null } }] },
  { team: { id: 42, name: 'Arsenal' }, coach: { id: 2, name: 'M. Arteta' }, formation: '4-3-3', startXI: [], substitutes: [] },
], '57')
expect(lu.home.shape === '4-2-3-1' && lu.home.coach === 'K. McKenna' && lu.home.starters[0].row === 1 && lu.home.starters[0].cutoutUrl?.includes('/players/10'), 'lineup with formation, coach, grid and photo')
expect(lu.home.bench.length === 1 && lu.home.bench[0].slot === 'SUB' && lu.away.starters.length === 0, 'bench and empty side')
expect(shapeOf([{ id: 'a', name: 'x', number: 1, slot: 'GK', row: 1 }, { id: 'b', name: 'y', number: 2, slot: 'DEF', row: 2 }, { id: 'c', name: 'z', number: 3, slot: 'DEF', row: 2 }]) === '2', 'shape counted from rows when no formation string')
const rows = mapStandings([{ league: { id: 135, season: 2026, standings: [[{ rank: 1, team: { id: 487, name: 'Lazio', logo: null }, points: 10, goalsDiff: 5, form: 'DWWW', all: { played: 4, win: 3, draw: 1, lose: 0 } }]] } }])
expect(rows.length === 1 && rows[0].form === 'DWWW' && rows[0].teamProviderId === '487' && rows[0].group === undefined, 'standings mapped; single table carries no section label')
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
expect(playerKeywords('B. Saka', 'Bukayo Saka').includes('bukayo saka') && !playerKeywords('D. Silva').includes('silva'), 'news keywords: full name always, short surnames never')
expect(followKeywords([], [{ name: 'E. Haaland', fullName: 'Erling Haaland' }]).includes('erling haaland'), 'followed players feed the news filter')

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

console.log('Setup code')
const setup = { follows: ['ars', 't133600'], subscribed: ['peacock' as const], watchLater: ['x1'], hideScores: true }
const code = encodeSetup(setup)
expect(code.startsWith('PS1.') && !code.includes('+') && !code.includes('/'), 'code is prefixed and URL-safe')
const back = decodeSetup(code)
expect(JSON.stringify(back) === JSON.stringify(setup), 'setup survives a round trip')
expect(decodeSetup('garbage') === null && decodeSetup('PS1.@@@') === null, 'bad codes are rejected')
expect(decodeSetup(encodeSetup({ ...setup, subscribed: ['nope' as never] }))?.subscribed.length === 0, 'unknown apps are dropped on restore')

if (failures) {
  console.log(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nAll access checks passed')
