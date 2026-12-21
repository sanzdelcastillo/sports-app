# Pitchside

Every game your teams play this week, in your time zone, and where to watch each one. For soccer fans in the U.S.

It answers three questions:

1. **Which games do I care about?**
2. **Where can I watch them?** It names the channel or app and says whether the fan already has it.
3. **What should I know about my teams?**

**The one rule that never changes: Pitchside shows no video.** No player, no streams, no embeds. Its buttons open the app or channel that has the game.

Live at https://pitchside-multibrands1.vercel.app. Everything pushed to `main` goes live there about a minute later.

## Start it

Needs Node 20 or newer. No data key is needed: without one it borrows the live site's games.

```bash
npm install
npm run dev      # http://localhost:5173
```

On a computer without a terminal habit, double-click `start-pitchside.command` (Mac) or `start-pitchside.bat` (Windows). `.env.example` lists the optional settings.

## Check it

```bash
npm test         # the app's rules, the server's rules and the iPhone-only parts, without a connection
npm run lint
npm run build    # type check and bundle
```

`scripts/validate-access.ts` has a check for every fault found in the December 2026 audit. `scripts/validate-phone.ts` runs the phone-only code against a pretend iPhone. A new repair gets a new check.

## Screens

| Screen | What it does |
| --- | --- |
| My Week | The live game or the next one on top, then what you follow, then the week. Results, catch-up list, schedule changes |
| Tables | Every league table: yours first, any other by league, country or club |
| Game | Running score, where to watch, lineups, table and form, share card, calendar |
| Following | Search or browse any club, country, competition or player. Men's and women's |
| My apps | The streaming apps and TV packages the fan pays for |
| News | BBC Sport and Sky Sports headlines about your teams |
| Player | This season, every past season, career goals |
| Games that overlap | One to watch live, the rest to catch up on |
| Share my week | The week as text, or as one calendar file |
| Settings | Appearance, hidden scores, pictures, move to another phone, privacy, erase |

## How the data flows

The phone never talks to the data source. It asks Pitchside's own server files in `api/`, which hold the key.

| Address | Answers |
| --- | --- |
| `/api/week` | One fan's games for a stretch of days, cut out of shared daily lists. A thousand fans cost no more than one |
| `/api/football` | Live scores, lineups, events, tables, clubs, players. Only the questions the app itself asks (`SHAPES` in `_source.js`) |
| `/api/seasons` | Which season each competition is in, so no year is typed into the app |
| `/api/broadcasts` | The channels listed for each game |
| `/api/news`, `/api/career`, `/api/ics` | Headlines, career totals from Wikipedia, calendar files |

- `_source.js` is the only file that spends the data plan. It reuses answers, never keeps an error, and stops the less important questions when the day's allowance runs low.
- `_guard.js` refuses other websites and slows down any visitor who asks far more than a fan would. If the site moves to its own domain, list it in `PITCHSIDE_ORIGINS` in Vercel.
- Live scores refresh every 30 seconds, only while the app is on screen and one of the fan's games could be in play. One request covers every live game for everybody.
- The last week that arrived is saved on the phone and shown when there is no connection.

Match data is API-Football, Ultra plan (75,000 requests a day).

## Where to watch

`src/data/watch.ts` decides, from the best source to the weakest:

1. **The listing for that game**, from ESPN's public feed (`api/broadcasts.js`). It is free but unofficial, and NBC's games often appear only days ahead.
2. **The broadcaster's own schedule, read by hand** (`api/_listings.js`), for games the feed leaves blank. It lives on the server, so adding a week reaches every phone without an app update. As soon as the feed names a channel, the feed wins.
3. **The competition's usual home** (`LEAGUE_ROUTES`). Where a broadcaster splits a competition over several channels, the game reads "not set yet" until one is named. Channels marked `some` show only selected games and never claim one.

`CARRIED_BY` says which TV packages carry which channels, so a USA Network game counts as yours with YouTube TV.

| Label | Meaning |
| --- | --- |
| In your apps · Peacock | On something the fan added. We cannot check their account |
| Free on Fandango | No subscription needed |
| Needs USA Network | Known channel, and nothing the fan has carries it |
| Peacock or USA Network · not set yet | The broadcaster has not chosen |
| No U.S. listing yet | Nobody has named a U.S. channel |

Raise `RIGHTS_REVIEWED_ON` whenever the map and the packages are checked. Everything is for the U.S. today; Canada and Mexico each need a list of their own.

## Hidden scores

With scores hidden, or for a game saved to watch later, `useSpoilers` covers everything a result could be read from: scores, goals and stats, tables and form, headlines. Each cover has a way past it.

## Privacy

There is no account. Teams, players, apps and settings are saved on the phone. The server is told which teams, players and competitions to look up, never a name. The apps a fan pays for never leave the phone, which is why calendar files do not mention them. Fonts are part of the app. Pictures load from API-Football, the BBC and Sky Sports, and can be switched off. Settings says all of this to fans; keep the two in step.

## Phone apps

`ios/` and `android/` wrap the same web build with Capacitor. `npm run cap:sync` builds it, matches the version numbers and copies it into both. `MAC-SETUP.md` has the steps for a real iPhone and TestFlight.

`src/native/` holds what only happens there: kickoff alerts, the share sheet, links and files. Everything the fan chose is kept twice, because iPhones sometimes clear a web view's storage (`src/lib/storage.ts`). `ios/App/App/PrivacyInfo.xcprivacy` is the privacy file Apple requires; review it when accounts, payments or crash reports arrive.

## Design

Matchday Editorial: paper for planning, deep green for live games, amber for priority. Tokens are at the top of `src/styles/global.css`, dark theme included.

- Barlow Condensed for headlines, times and scores; IBM Plex Sans for text; IBM Plex Mono for small labels.
- No gradients, glass or drop shadows. Uncertainty is written in words, never by color alone.
- Nothing smaller than 12 px, except letters inside round badges. Every control has a touch area of at least 44 px.
- U.S. words: soccer, not football; games, not fixtures. No builder's words on screen.

## Rights to settle before the store

The ESPN feed is unofficial, the news feeds are for personal use, and club crests and player photos belong to their owners. See `ROADMAP.md`.
