/* Channels read by hand from the broadcaster's own list, for games the automatic listing has not named yet.
   The automatic listing always wins as soon as it names a channel; a game that moves to another day stops matching
   and goes back to "not set yet". Living on the server, a change here reaches every phone at once, no app update.

   To add a week: add the day (U.S. Eastern, YYYYMMDD) with one line per game: home, away, channels.
   Club names are written the way the automatic listing writes them; see NAMES in scripts/validate-access.ts. */

const PEACOCK = ['Peacock']
const USA = ['USA Network']
const NBC = ['NBC', 'Peacock']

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
 * Fill in the games of one league-day that the automatic listing left without a channel.
 * Filled games say who published the channel (`by`) and when we read it (`checked`).
 */
export function fillFromChecked(league, date, events, lists = CHECKED) {
  const games = lists.filter((l) => l.league === league).flatMap((l) => (l.days[date] ?? []).map(([home, away, names]) => ({ home: plain(home), away: plain(away), names, by: l.by, checked: l.checked })))
  if (!games.length) return events
  return events.map((ev) => {
    if (ev.names.length) return ev
    const hit = games.find((g) => g.home === plain(ev.home) && g.away === plain(ev.away))
    return hit ? { ...ev, names: [...hit.names], by: hit.by, checked: hit.checked } : ev
  })
}
