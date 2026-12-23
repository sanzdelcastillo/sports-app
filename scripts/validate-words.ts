/**
 * Checks the app's Spanish: every phrase the code asks for has one, nothing on a screen skips the word list, and dates,
 * names and sentences come out the way a fan in Mexico or Miami would write them.
 * Run: npm test
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { parseRss, sizedPictures } from '../api/news.js'
import { FAMOUS } from '../src/data/famous'
import { FOLLOWABLE_COMPETITIONS, LEAGUES } from '../src/data/leagues'
import { GUIDE } from '../src/data/rights/guide'
import { BOOKS, COUNTRIES } from '../src/data/rights'
import { followableTeams, getTeam } from '../src/data/teams'
import { accessFor, broadcastFromListing, setCountry } from '../src/data/watch'
import type { DestinationId, Fixture, LeagueId } from '../src/domain/types'
import { alertWords } from '../src/lib/alertText'
import { buildIcs } from '../src/lib/ics'
import { calendarLink } from '../src/lib/calendarLink'
import { LANGUAGES, phoneLanguage } from '../src/lib/language'
import { groupName, injuryName, leagueName, leagueShort, leagueTitle, positionName, sideName, sourceLeague } from '../src/lib/names'
import { gameShareText } from '../src/lib/shareGame'
import { buildWeekText } from '../src/lib/shareWeek'
import { agoLabel, dayLabel, formatKickoff, longDay, monthAndDay, setZone, untilLabel, weekdayOf, zoneName } from '../src/lib/time'
import { andList, count, language, orList, said, speak, t, tn, tooEarly, type Phrase } from '../src/lib/words'
import { cityOf, zoneGroups } from '../src/lib/zones'
import { planCalendar, planKickoffs } from '../src/server/calendar'
import { broadcastsFromNames } from '../src/services/broadcasts'
import { eventDetail, mapEvents, mapStats, placeOf } from '../src/services/matchExtras'
import { followInterests, isForYou, isWomensStory, type Headline } from '../src/services/news'
import { injuryLine } from '../src/services/players'
import { dayChip, dayName, dayWord, whenWord } from '../src/services/tonight'
import { searchLocal } from '../src/lib/teamSearch'
import { searchLeagues } from '../src/services/leagues'
import { SPANISH } from '../src/words/es'

let failures = 0
function expect(condition: boolean, message: string): void {
  if (!condition) failures += 1
  console.log(`  ${condition ? 'ok  ' : 'FAIL'} ${message}`)
}
/** Passes when the list is empty, and names what is in it otherwise. */
const none = (list: string[], message: string) => expect(list.length === 0, list.length ? `${message}: ${list.slice(0, 12).join(' / ')}${list.length > 12 ? ` and ${list.length - 12} more` : ''}` : message)

const phrases: Record<string, string | readonly [string, string]> = SPANISH.phrases
const things: Record<string, readonly [string, string]> = SPANISH.things

console.log('Every phrase')
none(tooEarly, 'nothing asks for a phrase before the language is known')

const SRC = fileURLToPath(new URL('../src', import.meta.url))
const files: string[] = []
const walk = (dir: string) => {
  for (const name of readdirSync(dir)) {
    const at = path.join(dir, name)
    if (statSync(at).isDirectory()) walk(at)
    else if (/\.tsx?$/.test(name)) files.push(at)
  }
}
walk(SRC)

const asked = new Set<string>()
/** Texts in the code that no call to t() names: lists of labels, and the services with their descriptions. */
const written = new Set<string>()
const counted = new Set<string>()
const bare: string[] = []
/** Names that are the same in every language, and signs. */
const SAME = /^(Pitchside|Pitch|side|vs|Siri|English|Español|[^\p{L}]*)$/u
const SPOKEN = new Set(['aria-label', 'title', 'placeholder', 'alt', 'body', 'actionLabel', 'label'])
for (const file of files) {
  if (file.includes(`${path.sep}words${path.sep}`) || file.endsWith(`lib${path.sep}words.ts`)) continue
  const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const here = path.relative(SRC, file)
  const text = (node?: ts.Node) => (node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : null)
  const visit = (node: ts.Node): void => {
    const own = text(node)
    if (own !== null) written.add(own)
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression)) {
      const at = { t: 0, tn: 2, count: 1 }[node.expression.text]
      const phrase = at === undefined ? null : text(node.arguments[at])
      if (phrase !== null) (node.expression.text === 'count' ? counted : asked).add(phrase)
    }
    if (ts.isJsxText(node) && !SAME.test(node.text.trim())) bare.push(`${here}: ${node.text.trim().slice(0, 60)}`)
    if (ts.isJsxAttribute(node) && ts.isIdentifier(node.name) ? SPOKEN.has(node.name.text) : ts.isJsxAttribute(node) && SPOKEN.has(node.name.getText())) {
      const value = text((node as ts.JsxAttribute).initializer)
      if (value !== null && !SAME.test(value)) bare.push(`${here}: ${value}`)
    }
    // {on ? 'Yes' : 'No'} straight on the page
    if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent) && node.expression) {
      const spoken = (e: ts.Expression): void => {
        if (ts.isParenthesizedExpression(e)) spoken(e.expression)
        else if (ts.isConditionalExpression(e)) [e.whenTrue, e.whenFalse].forEach(spoken)
        else if (ts.isBinaryExpression(e)) [e.left, e.right].forEach(spoken)
        else if (text(e) !== null && !SAME.test(text(e)!)) bare.push(`${here}: ${text(e)}`)
        else if (ts.isTemplateExpression(e) && [e.head.text, ...e.templateSpans.map((s) => s.literal.text)].some((part) => /\p{L}{2,}/u.test(part))) bare.push(`${here}: ${e.getText().slice(0, 60)}`)
      }
      spoken(node.expression)
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
}
none([...asked].filter((p) => !(p in phrases)), `all ${asked.size} phrases the screens ask for have their Spanish`)
none([...counted].filter((p) => !(p in things)), 'and so has everything the app counts')
none(bare, 'no words on a screen that skip the list')
/** Put together where it is used: "Round of " and a number. */
const BUILT = ['Round of 32']
none(Object.keys(phrases).filter((p) => !asked.has(p) && !written.has(p) && !BUILT.includes(p)), 'no Spanish left over from a phrase nobody uses')

const carried = [
  ...COUNTRIES.flatMap((c) => {
    const b = BOOKS[c]
    return [b.name, b.place, b.noListing, b.usual, ...b.providers.flatMap((p) => [p.name, p.shortName, p.blurb]), ...b.friendlies.map((f) => f.label)]
  }),
  ...FOLLOWABLE_COMPETITIONS.map((g) => g.group),
  ...GUIDE.map((g) => g.group),
  ...['FT', 'AET', 'Pens', 'Postponed', 'Cancelled', 'Abandoned', 'Time TBD'],
  ...mapStats([
    { team: { id: 1, name: 'A' }, statistics: ['expected_goals', 'Ball Possession', 'Total Shots', 'Shots on Goal', 'Shots off Goal', 'Blocked Shots', 'Shots insidebox', 'Shots outsidebox', 'Corner Kicks', 'Fouls', 'Offsides', 'Yellow Cards', 'Red Cards', 'Goalkeeper Saves', 'goals_prevented', 'Total passes', 'Passes accurate', 'Passes %', 'Free Kicks'].map((type) => ({ type, value: 1 })) },
    { team: { id: 2, name: 'B' }, statistics: [{ type: 'Fouls', value: 1 }] },
  ], '1').map((s) => s.label),
]
/** A service's own name needs no Spanish, unless there are English words in it. */
const isName = (one: string) => one.split(' ').length <= 5 && (one === 'Cable' || !/\b(or|with|and|cable|satellite|package|Pay)\b/i.test(one))
none([...new Set(carried)].filter((one) => !(one in phrases) && !isName(one)), 'the services, their descriptions, the competition groups and the match stats too')

console.log('Good Spanish')
const pairs = Object.entries(phrases).flatMap(([en, es]) => (typeof es === 'string' ? [[en, es]] : es.map((one) => [en, one]))) as [string, string][]
const blanks = (s: string) => [...new Set(s.match(/\{\w+\}|<\/?\w+>/g) ?? [])].sort().join()
none(pairs.filter(([en, es]) => blanks(en) !== blanks(es)).map(([en]) => en), 'the same blanks and links in both')
none(pairs.filter(([, es]) => /\s{2}|^\s|\s$|\s[.,;:!?]/.test(es)).map(([, es]) => es), 'no stray spaces')
none(pairs.filter(([, es]) => (es.match(/\?/g) ?? []).length !== (es.match(/¿/g) ?? []).length || (es.match(/!/g) ?? []).length !== (es.match(/¡/g) ?? []).length).map(([, es]) => es), 'questions open with ¿')
none(pairs.filter(([en, es]) => /\.$/.test(en) !== /\.$/.test(es) && !/\{time\}[^{]*$|\{ago\}\.$|\{hora\}/.test(en) && !/^Pens$|^PENS$|^\{season\} season\. Form/.test(en) && en !== 'the U.S.' && !/(EE\. UU|Pen|PEN)\.$/.test(es)).map(([en]) => en), 'a sentence that ends in English ends in Spanish')
none(pairs.filter(([, es]) => /\b(the|and|with|your|games?|watch|from|yet|teams?)\b/i.test(es.replace(/\{\w+\}|<\/?\w+>/g, '')) && !/Fanatiz|Fubo|TV by the|NEXT/.test(es)).map(([, es]) => es), 'no English left inside')
none(pairs.filter(([, es]) => /\b(vosotros|vuestr[oa]s?|móvil|ordenador|fichero|usted|vídeo|calendaris)\b/i.test(es)).map(([, es]) => es), 'one voice: "tú", and the words of this side of the Atlantic')
none(pairs.filter(([, es]) => /[‘’]/.test(es)).map(([, es]) => es), 'plain quotation marks')

/* ---------- From here on in Spanish ---------- */
speak('es', SPANISH)
setZone('America/New_York')
const NY = 'America/New_York'
const noon = new Date('2026-12-21T17:00:00Z')

console.log('The language')
expect(phoneLanguage(['es-MX', 'en-US']) === 'es' && phoneLanguage(['es-419']) === 'es' && phoneLanguage(['fr-CA', 'es-US']) === 'es' && phoneLanguage(['en-US', 'es']) === 'en' && phoneLanguage(['fr-CA']) === 'en' && phoneLanguage([]) === 'en', "the first language on the phone's list that the app speaks")
expect(LANGUAGES.map((l) => l.name).join() === 'English,Español', 'each language under its own name')

console.log('Days, times and numbers')
const kick = formatKickoff('2026-12-26T17:30:00Z', NY)
expect(kick.time === '12:30 p.m. EST' && kick.clock === '12:30 p.m.' && kick.day === 'sáb 26 dic' && kick.time24 === '12:30', 'a kickoff: "sáb 26 dic", "12:30 p.m. EST"')
expect(formatKickoff('2026-12-26T17:30:00Z', 'America/Mexico_City').time === '11:30 a.m.', 'in Mexico without letters nobody there uses')
expect(dayLabel('2026-12-21T23:00:00Z', noon, NY) === 'Hoy' && dayLabel('2026-12-22T20:00:00Z', noon, NY) === 'Mañana' && dayLabel('2026-12-20T20:00:00Z', noon, NY) === 'Ayer' && dayLabel('2026-12-26T17:30:00Z', noon, NY) === 'Sáb 26 dic', 'today, tomorrow, yesterday, and a day by name')
expect(longDay('2026-12-21') === '21 de diciembre de 2026' && monthAndDay('2026-12-21') === '21 de diciembre' && weekdayOf('2026-12-26', 'long') === 'Sábado' && weekdayOf('2026-12-23', 'short') === 'Mié', 'days in full')
expect(zoneName(noon, NY) === 'hora del Este' && zoneName(noon, 'America/Los_Angeles') === 'hora del Pacífico' && zoneName(noon, 'Europe/Madrid') === 'hora de Madrid' && zoneName(noon, 'America/Mexico_City') === 'hora del centro de México', 'whose clock it is')
expect(untilLabel('2026-12-21T20:00:00Z', noon) === 'En 3 h' && untilLabel('2026-12-26T17:30:00Z', noon) === 'En 5 días' && agoLabel('2026-12-21T16:55:00Z', noon) === 'hace 5 min', 'how long until, and since')
expect(count(1, 'game') === '1 partido' && count(3, 'team') === '3 equipos' && count(1, 'season') === '1 temporada', '"1 partido", "3 equipos"')
expect(tn(1, '{n} headline held back', '{n} headlines held back') === '1 titular oculto' && tn(4, '{n} headline held back', '{n} headlines held back') === '4 titulares ocultos', 'one, or several')
expect(t('first at {time}', { time: '1:45 p.m.' }) === 'el primero a la 1:45 p.m.' && t('first at {time}', { time: '2:45 p.m.' }) === 'el primero a las 2:45 p.m.', '"a la 1:45", "a las 2:45"')
expect(t('It is {weekday} {time} in {city}.', { weekday: 'lun', time: '10:01 p.m.', city: 'Miami' }) === 'Hora en Miami: lun 10:01 p.m.', 'never two full stops')
expect(orList(['ViX', 'OneFootball']) === 'ViX u OneFootball' && orList(['HBO Max', 'FOX One']) === 'HBO Max o FOX One' && andList(['Sky', 'izzi']) === 'Sky e izzi' && andList(['A', 'B', 'Peacock']) === 'A, B y Peacock', '"o" and "u", "y" and "e"')
const evening = new Date('2026-12-22T01:00:00Z')
expect(dayWord(0, evening) === 'Esta noche' && whenWord(1, evening) === 'mañana' && whenWord(5, evening) === 'el sábado' && dayChip(5, evening) === 'Sáb 26' && dayName(5, evening) === 'sábado', 'tonight, tomorrow, on Saturday')

console.log('Names')
expect(sideName('Germany') === 'Alemania' && sideName('USA') === 'Estados Unidos' && sideName('Mexico U20') === 'México Sub-20' && sideName('Spain Women') === 'España Femenil' && sideName('Ivory Coast') === 'Costa de Marfil', 'countries, youth sides and women’s sides')
expect(sideName('Bayern Munich') === 'Bayern Múnich' && sideName('Leon') === 'León' && sideName('Club América') === 'América' && sideName('Deportivo La Coruna') === 'Deportivo La Coruña' && sideName('Arsenal') === 'Arsenal', 'clubs the way their fans write them')
expect(leagueName('worldcup') === 'Copa Mundial de la FIFA' && leagueShort('worldcup') === 'Mundial' && leagueShort('goldcup') === 'Copa Oro' && leagueShort('concacafcc') === 'Concachampions' && leagueName('epl') === 'Premier League', 'competitions')
expect(leagueTitle({ id: 'l1', name: 'Super Cup', shortName: 'Super Cup', accent: '', country: 'Germany' }) === 'Supercopa · Alemania', 'leagues nobody wrote down by hand')
expect(sourceLeague('Friendlies') === 'Amistosos' && sourceLeague('World Cup') === 'Mundial' && positionName('Goalkeeper') === 'Portero', "a player's record")
expect(injuryName('Knee Injury') === 'lesión de rodilla' && injuryName('Red Card') === 'tarjeta roja' && injuryName('Something New') === '', 'injuries, and nothing where we have no Spanish')
expect(injuryLine({ type: 'Missing Fixture', reason: 'Knee Injury', date: '2026-12-26T15:00:00Z' }, noon) === 'Baja para el partido del 26 dic: lesión de rodilla.', 'in a plain sentence')
expect(groupName('Eastern Conference') === 'Conferencia Este' && groupName('Group A') === 'Grupo A', 'headings inside a table')
expect(placeOf('Promotion - Champions League (League phase)')?.label === 'Champions League' && placeOf('Relegation - Championship')?.label === 'Descenso', 'what the places in a table mean')
none(FAMOUS.map((f) => sideName(f.name)).filter((n) => /\b(Women|Mexico|Spain|Germany|Brazil|England|Italy)\b/.test(n) && n !== 'New England Revolution'), 'no well-known team keeps an English name')
none([...new Set(Object.values(LEAGUES).flatMap((l) => [leagueName(l), leagueShort(l)]))].filter((n) => /\b(Cup|Women|Friendlies|Qualifying|Nations League|Championship)\b/.test(n) && !/^(FA Cup|Carabao Cup|Leagues Cup|U\.S\. Open Cup|Women's Super League.*|EFL Championship|Championship|USL Championship|Soccer)$/.test(n)), 'nor a competition, except those everyone calls so')
expect(cityOf(NY) === 'Nueva York' && zoneGroups('mx')[0].name === 'México' && zoneGroups('us').some((g) => g.name === 'Europa' && g.zones.some((z) => z.label === 'Londres, Dublín')), 'the list of time zones')

console.log('Where to watch')
const game = (id: string, leagueId: LeagueId, name: string, more: Partial<Fixture> = {}): Fixture => ({ id, leagueId, leagueName: name, kickoffUtc: '2026-12-26T17:30:00Z', venue: 'Estadio', homeTeamId: 'ars', awayTeamId: 'che', homeScore: null, awayScore: null, status: 'scheduled', ...more })
const epl = game('g1', 'epl', 'Premier League')
const listed = (...names: string[]): Fixture => ({ ...epl, broadcasts: broadcastsFromNames(names) })
const label = (f: Fixture, mine: DestinationId[] = []) => accessFor(f, mine).label
expect(label(listed('Peacock'), ['peacock']) === 'En tus apps · Peacock' && label(listed('Peacock')) === 'Necesitas Peacock' && label(epl) === 'Peacock o USA Network · por definir', 'yours, what it needs, and not set yet')
expect(accessFor(listed('USA Net', 'Tele'), ['fubo', 'directv']).where.startsWith('Telemundo') && accessFor(listed('USA Net', 'Tele'), ['directv']).where.startsWith('USA Network'), 'with both to choose from, the broadcast in Spanish comes first')
expect(!/español/.test(label(listed('Tele'), ['fubo'])), 'and needs no note that it is in Spanish')
setCountry('mx')
expect(label(epl) === 'HBO Max o FOX One' && label(epl, ['hbo-max', 'fox']).startsWith('En tus apps'), 'in Mexico')
setCountry('us')
expect(broadcastFromListing('Tele')?.id === 'telemundo', 'listings are still read in English')

console.log('Shared texts, alerts and calendars')
const week = buildWeekText([listed('Peacock')], ['peacock'], { includeAccess: true }, noon)
expect(/^Mis partidos de la semana, 26 dic \(hora del Este\)/.test(week) && week.includes('SÁB 26 DIC') && week.includes('12:30 p.m. EST · Arsenal vs Chelsea · Premier League') && week.includes('Dónde ver: Peacock (en tus apps)'), 'the week as a message')
const share = gameShareText(listed('Peacock'), ['peacock'], { home: 2, away: 1 })
expect(share.includes('Sáb 26 dic · 12:30 p.m. hora del Este') && share.includes('Mi pronóstico: ARS 2–1 CHE') && share.includes('Míralo en tu hora local: '), 'one game as a message')
const alert = alertWords(listed('Peacock'), ['peacock'])
expect(alert.title === 'ARS vs CHE en 15 min' && alert.body === 'Premier League. En Peacock.', 'a kickoff alert')
const file = buildIcs([listed('NBC', 'Tele')], null, 'Pitchside', noon, { site: 'https://site.test', everyHours: 3 })
expect(/Dónde ver: Telemundo \(en español\)\\, NBC\\, Peacock/.test(file.replace(/\r\n /g, '')) && file.split('\r\n').every((line) => new TextEncoder().encode(line).length <= 75), 'a calendar entry, accents and all')
expect(calendarLink(['liv'], 'mx', 'https://site.test')!.https === 'https://site.test/calendar.ics?teams=40&country=mx&lang=es' && calendarLink(['liv'], 'mx', 'https://site.test')!.key === 'teams=40&country=mx', 'the calendar’s address asks for Spanish, and a change of language does not count as a change of teams')
{
  const row = { fixture: { id: 7, date: '2026-12-26T17:30:00+00:00', venue: null, status: { long: '', short: 'NS', elapsed: null } }, league: { id: 10, name: 'Friendlies', country: 'World', season: 2026, round: 'x' }, teams: { home: { id: 25, name: 'Germany' }, away: { id: 16, name: 'Mexico' } }, goals: { home: null, away: null } }
  const both = [planCalendar([row as never], ['16'], { country: 'mx', language: 'es' }, noon), planCalendar([row as never], ['16'], { country: 'us' }, noon)]
  const [spanish, english] = both.map((plan) => plan.write({}, 'https://site.test', 3))
  expect(/SUMMARY:Alemania vs México · Amistosos/.test(spanish) && /SUMMARY:Germany vs Mexico · Friendlies/.test(english), 'the server writes two calendars at once, each in its own language')
  const alerts = planKickoffs([row as never], ['16'], { country: 'mx', language: 'es' }, noon).write({})
  expect(alerts.moved.title === 'Cambio de hora' && alerts.moved.locale === 'es-MX' && ['{matchup}', '{now}', '{was}'].every((blank) => alerts.moved.body.includes(blank)) && alerts.games[0].matchup === 'Alemania vs México', 'and the words for a game that moved')
  speak('es', SPANISH)
}

console.log('The match report')
const events = mapEvents([
  { time: { elapsed: 28, extra: null }, team: { id: 57, name: 'x' }, player: { id: 3, name: 'Reinildo' }, assist: { id: null, name: null }, type: 'Card', detail: 'Yellow Card', comments: 'Time wasting' },
  { time: { elapsed: 45, extra: 2 }, team: { id: 42, name: 'x' }, player: { id: 4, name: 'White' }, assist: { id: 5, name: 'Timber' }, type: 'subst', detail: 'Substitution 1' },
  { time: { elapsed: 58, extra: null }, team: { id: 42, name: 'x' }, player: { id: 1, name: 'Saka' }, assist: { id: 2, name: 'Rice' }, type: 'Goal', detail: 'Normal Goal' },
  { time: { elapsed: 60, extra: null }, team: { id: 42, name: 'x' }, player: { id: 1, name: 'Saka' }, assist: { id: null, name: null }, type: 'Var', detail: 'Goal Disallowed - offside' },
], '57')
expect(events.map(eventDetail).join(' | ') === 'Pérdida de tiempo | por Timber | asistencia de Rice | Gol anulado por fuera de lugar', 'cards, substitutions, goals and the VAR')
expect(said('FT') === 'Final' && t('HT') === 'MT' && t('LIVE|clock') === 'VIVO', 'the clock')

console.log('Search in Spanish')
const first = (q: string) => searchLocal(followableTeams(), q, 5)[0]
for (const [q, id] of [['alemania', '25'], ['estados unidos', '2384'], ['inglaterra', '10'], ['brasil', '6'], ['españa', '9'], ['america', '2287'], ['chivas', '2278'], ['mexico femenil', '1729'], ['seleccion mexicana', '16'], ['bayern munich', '157'], ['marsella', '81']] as const) expect(first(q)?.providerId === id, `"${q}" finds ${sideName(getTeam(first(q)?.id ?? '')?.name ?? 'nothing')}`)
const directory = [
  { id: '119', name: 'Superliga', country: 'Denmark', type: 'League' as const, season: 2026 },
  { id: '1', name: 'World Cup', country: 'World', type: 'Cup' as const, season: 2026 },
  { id: '22', name: 'CONCACAF Gold Cup', country: 'World', type: 'Cup' as const, season: 2025 },
  { id: '78', name: 'Bundesliga', country: 'Germany', type: 'League' as const, season: 2026 },
]
expect(searchLeagues(directory, 'dinamarca')[0]?.id === '119' && searchLeagues(directory, 'mundial')[0]?.id === '1' && searchLeagues(directory, 'copa oro')[0]?.id === '22' && searchLeagues(directory, 'alemania')[0]?.id === '78' && searchLeagues(directory, 'germany')[0]?.id === '78', 'leagues by their Spanish name or country, and still in English')

console.log('Headlines in Spanish')
const stories = parseRss(`<rss><channel>
<item><title>Manotazo del Barça a las dudas</title><link>https://as.com/futbol/manotazo-f202612-n/</link><pubDate>Mon, 21 Dec 2026 22:08:51 GMT</pubDate><category>Fútbol femenino</category><media:content url="https://img.asmedia.epimg.net/resizer/v2/ABC.jpg?auth=0a1b" type="image/jpeg" medium="image"/></item>
<item><title><![CDATA[Santiago Baños queda fuera del América]]></title><link><![CDATA[https://espndeportes.espn.com/futbol/mexico/nota/_/id/1]]></link><pubDate>Mon, 21 Dec 2026 21:41:28 EST</pubDate></item>
</channel></rss>`, 'AS') as Headline[]
expect(stories[0].womens === true && stories[1].womens === undefined && isWomensStory(stories[0]), 'a story filed under the women’s game says so')
expect(stories[0].image === 'https://img.asmedia.epimg.net/resizer/v2/ABC.jpg?auth=0a1b&width=360' && sizedPictures('https://vdmedia.as.com/x.jpg').image === 'https://vdmedia.as.com/x.jpg', 'pictures in a size for a phone')
expect(stories[1].publishedAt === '2026-12-22T02:41:28.000Z', 'the hour of each story')
const story = (title: string): Headline => ({ title, link: 'https://example.com/x', source: 'x', publishedAt: null })
const fan = (id: string) => followInterests([getTeam(id) ? id : `t${id}`])
expect(isForYou(stories[1], followInterests(['t2287'])) && !isForYou(story('México debuta en la Copa América'), followInterests(['t2287'])), 'news of América, not of the Copa América')
expect(isForYou(story('El Madrid cierra el año con goleada'), fan('rma')) && !isForYou(story('El Atlético de Madrid sale de su crisis'), fan('rma')), '"el Madrid" is Real Madrid, and Atlético de Madrid is not')
expect(isForYou(story('¿Messi jugará en México? Cruz Azul podría enfrentar al Inter Miami'), fan('mia')) && !isForYou(story('Inter Miami conoce a su rival'), followInterests(['t505'])), 'Inter Miami is not Inter')
expect(isForYou(story('Mbappé, el rey de la Champions'), followInterests(['league:ucl'])) && !isForYou(stories[0], fan('bar')), 'a competition by its short name, and women’s stories for those who follow a women’s side')

expect(language() === 'es', 'and all of that was in Spanish')
speak('en')
expect(t('Hide scores' satisfies Phrase) === 'Hide scores' && sideName('Germany') === 'Germany' && dayLabel('2026-12-26T17:30:00Z', noon, NY) === 'Sat, Dec 26', 'and back in English, English')

if (failures) {
  console.log(`\n${failures} check(s) failed`)
  process.exit(1)
}
console.log('\nAll checks passed')
