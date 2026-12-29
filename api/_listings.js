/* Channels read by hand from the broadcaster's own list, for games the automatic listing has not named yet.
   The automatic listing always wins as soon as it names a channel; a game that moves to another day stops matching
   and goes back to "not set yet". Living on the server, a change here reaches every phone at once, no app update.

   To add a week: add the day (U.S. Eastern, YYYYMMDD) with one line per game: home, away, channels.
   Club names are written the way the automatic listing writes them; see NAMES in scripts/validate-access.ts.
   A list with `country` is about Canada ('ca') or Mexico ('mx') instead of the U.S. A list with `adds` names more
   channels for games that already have one, such as the broadcast in Spanish; it never names a game's only channel. */

const PEACOCK = ['Peacock']
const USA = ['USA Network']
const NBC = ['NBC', 'Peacock']
const TELEMUNDO = ['Telemundo']
const UNIVERSO = ['Universo']

export const CHECKED = [
  {
    league: 'eng.1',
    by: 'NBC Sports',
    source: 'https://www.nbcsports.com/soccer/news/premier-league-schedule-for-2026-27-season-released',
    checked: '2026-12-21',
    days: {
      20261226: [
        ['Aston Villa', 'Leeds United', USA],
        ['Everton', 'Sunderland', USA],
        ['Fulham', 'Brighton & Hove Albion', PEACOCK],
        ['Ipswich Town', 'Brentford', PEACOCK],
        ['Tottenham Hotspur', 'AFC Bournemouth', PEACOCK],
        ['Hull City', 'Liverpool', NBC],
        ['Newcastle United', 'Manchester City', NBC],
      ],
      20261227: [
        ['Coventry City', 'Chelsea', USA],
        ['Manchester United', 'Nottingham Forest', USA],
        ['Crystal Palace', 'Arsenal', NBC],
      ],
      20261229: [
        ['Hull City', 'Leeds United', PEACOCK],
        ['Tottenham Hotspur', 'Brighton & Hove Albion', PEACOCK],
        ['Everton', 'Manchester City', USA],
      ],
      20261230: [
        ['Coventry City', 'Brentford', PEACOCK],
        ['Crystal Palace', 'AFC Bournemouth', PEACOCK],
        ['Fulham', 'Arsenal', PEACOCK],
        ['Manchester United', 'Sunderland', PEACOCK],
        ['Newcastle United', 'Nottingham Forest', PEACOCK],
        ['Aston Villa', 'Liverpool', USA],
        ['Ipswich Town', 'Chelsea', PEACOCK],
      ],
      20270101: [['Leeds United', 'Everton', USA]],
      20270102: [
        ['Brighton & Hove Albion', 'Manchester United', USA],
        ['Arsenal', 'Ipswich Town', PEACOCK],
        ['Brentford', 'Crystal Palace', PEACOCK],
        ['Liverpool', 'Coventry City', USA],
        ['Nottingham Forest', 'Fulham', PEACOCK],
        ['Sunderland', 'Hull City', PEACOCK],
        ['AFC Bournemouth', 'Aston Villa', NBC],
      ],
      20270103: [
        ['Chelsea', 'Newcastle United', USA],
        ['Manchester City', 'Tottenham Hotspur', USA],
      ],
    },
  },
  {
    league: 'eng.1',
    adds: true,
    by: 'Telemundo',
    source: 'https://nbcuniversalnewsgroup.com/telemundo/2026/12/21/telemundo-deportes-programming-premier-league-festive-fixtures-and-nfls-sunday-night-football-headline-holiday-sports-coverage/',
    checked: '2026-12-22',
    days: {
      20261226: [
        ['Aston Villa', 'Leeds United', UNIVERSO],
        ['Everton', 'Sunderland', UNIVERSO],
        ['Hull City', 'Liverpool', ['Telemundo', 'Universo']],
        ['Newcastle United', 'Manchester City', ['Telemundo', 'Universo']],
      ],
      20261227: [
        ['Coventry City', 'Chelsea', TELEMUNDO],
        ['Manchester United', 'Nottingham Forest', TELEMUNDO],
        ['Crystal Palace', 'Arsenal', TELEMUNDO],
      ],
      20261229: [['Everton', 'Manchester City', UNIVERSO]],
      20261230: [['Aston Villa', 'Liverpool', UNIVERSO]],
    },
  },
  {
    // Telemundo's own list ends on December 30. For these games two TV guides, written independently, say the same.
    league: 'eng.1',
    adds: true,
    by: 'Live Soccer TV and Fútbol en vivo USA',
    source: 'https://www.livesoccertv.com/schedules/2027-01-02/ and https://www.livesoccertv.com/schedules/2027-01-03/, https://www.futbolenvivousa.com/',
    checked: '2026-12-28',
    days: {
      20270102: [
        ['Brighton & Hove Albion', 'Manchester United', TELEMUNDO],
        ['Liverpool', 'Coventry City', TELEMUNDO],
        ['AFC Bournemouth', 'Aston Villa', UNIVERSO],
      ],
      20270103: [
        ['Chelsea', 'Newcastle United', UNIVERSO],
        ['Manchester City', 'Tottenham Hotspur', TELEMUNDO],
      ],
    },
  },
]

const plain = (name) =>
  String(name)
    .normalize('NFD')
    .replace(/\p{Mn}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(afc|fc)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/**
 * Fill in the games of one league-day that the automatic listing left without a channel, then add what an `adds` list
 * knows. Filled games say who published the channel (`by`) and when we read it (`checked`).
 */
export function fillFromChecked(league, date, events, country = 'us', lists = CHECKED) {
  const here = lists.filter((l) => l.league === league && (l.country ?? 'us') === country && l.days[date])
  if (!here.length) return events
  const find = (adds, ev) => {
    for (const l of here.filter((one) => Boolean(one.adds) === adds)) {
      const row = l.days[date].find(([home, away]) => plain(home) === plain(ev.home) && plain(away) === plain(ev.away))
      if (row) return { names: row[2], by: l.by, checked: l.checked }
    }
    return null
  }
  return events.map((ev) => {
    const hit = ev.names.length ? null : find(false, ev)
    const told = hit ? { ...ev, names: [...hit.names], by: hit.by, checked: hit.checked } : ev
    const more = told.names.length ? find(true, ev) : null
    return more ? { ...told, names: [...new Set([...told.names, ...more.names])] } : told
  })
}
