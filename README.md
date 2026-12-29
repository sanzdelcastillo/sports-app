# Pitchside

Every game your teams play this week, in your time zone, and where to watch each one. For soccer fans in the U.S., Canada and Mexico.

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
npm test         # the app's rules, the server's rules, the iPhone-only parts, the Spanish and the French, without a connection
npm run lint
npm run build    # type check and bundle
npm run check:doors   # which "Open in…" buttons open the service's own iPhone app (needs a connection)
```

`scripts/validate-access.ts` has a check for every fault found in the December 2026 audit. `scripts/validate-phone.ts` runs the phone-only code against a pretend iPhone. `scripts/validate-guide.ts` reads the pages for search engines. `scripts/validate-goals.ts` plays whole games past the lookout for goal alerts. `scripts/validate-words.ts` reads the code for phrases without Spanish or French, words on a screen that skip the list, and Spanish nobody uses. A new repair gets a new check.

## Screens

| Screen | What it does |
| --- | --- |
| My Week | The live game or the next one on top, then what you follow, then the week. Results, catch-up list, schedule changes |
| Tonight on your apps | Every game of a day the fan can watch with what they have, whoever plays. Seven days, one button per app |
| Free this weekend, and everything on one app | One service at a time, or everything free, for the weekend or seven days |
| Who shows what | Where each competition is shown in each of the three countries |
| I have two hours | The best game for the time the fan has, now or at any hour of today and tomorrow |
| My soccer bill | What each of the fan's apps has of theirs next month, what it costs, and which could be paused |
| Women's World Cup | The 2027 groups, the 64 games on the fan's clock, the bracket and one team's road |
| Tables | Every league table, its top scorers and its assists: yours first, any other by league, country or club |
| Game | Before: who is out and past meetings. During and after: running score, lineups, table and form. Always: where to watch, share card, calendar |
| Following | Search or browse any club, country, competition or player. Men's and women's |
| My apps | The country the fan watches in, the language of the commentary, and the streaming apps and TV packages they pay for |
| News | Headlines about your teams: BBC Sport and Sky Sports; in Spanish AS México, AS and ESPN Deportes; in French La Presse, RDS and RMC Sport |
| Player | This season, every past season, career goals |
| Games that overlap | One to watch live, the rest to catch up on |
| Your games in your calendar | One calendar that keeps itself up to date, for Apple, Google or any other |
| Share my week | The weekend as a picture, the week as text |
| Settings | Language, country, time zone, appearance, hidden scores, pictures, move to another phone, privacy, erase |
| Where our data comes from | Every source, and how the last weekly test of our channels went |

## How the data flows

The phone never talks to the data source. It asks Pitchside's own server files in `api/`, which hold the key.

| Address | Answers |
| --- | --- |
| `/api/week` | One fan's games for a stretch of days, cut out of shared daily lists. A thousand fans cost no more than one |
| `/api/football` | Live scores, lineups, events, tables, clubs, players. Only the questions the app itself asks (`SHAPES` in `_source.js`) |
| `/api/seasons` | Which season each competition is in, so no year is typed into the app |
| `/api/broadcasts` | The channels listed for each game, a whole day in one trip |
| `/calendar.ics` (`/api/calendar`) | A fan's calendar, read again by their phone every few hours |
| `/api/kickoffs` | The next two weeks of kickoff alerts, read by the iPhone app while it is closed |
| `/api/goals` | Goal alerts and the score on the lock screen. Says `{"on":false}` and does nothing until they are switched on, see below |
| `/api/game` | What a chat shows for a shared game: a picture and a line of text. `vercel.json` sends only the chats' own readers there; people get the app |
| `/soccer`, `/futbol`, `/fr/soccer`, `/sitemap.xml`, `/robots.txt` (`/api/game?as=…`) | Pages a search engine can read: one for every game and one for each of the next ten days. Hidden from search engines until `PITCHSIDE_ADDRESS` is set |
| `/api/ahead` | Everything a fan has ahead, for "My soccer bill" |
| `/api/news`, `/api/career`, `/api/ics` | Headlines, career totals from Wikipedia, calendar files |

- `_source.js` is the only file that spends the data plan. It reuses answers, never keeps an error, and stops the less important questions when the day's allowance runs low.
- `_app.js` is app code packed for the server (club names, channels, the calendar format, the link pictures), so both say the same thing. It is made from `src/server/index.ts`: after changing anything it uses, run `npm run build:server`. `npm test` fails when it is out of date.
- The calendar answers "try later" when the data source is in trouble. Calendar apps then keep the copy they have; a half answer would erase games.
- `_guard.js` refuses other websites and slows down any visitor who asks far more than a fan would. If the site moves to its own domain, list it in `PITCHSIDE_ORIGINS` in Vercel.
- Live scores refresh every 30 seconds, only while the app is on screen and one of the fan's games could be in play. One request covers every live game for everybody.
- The last week that arrived is saved on the phone and shown when there is no connection.

Match data is API-Football, Ultra plan (75,000 requests a day).

## The daily check

`.github/workflows/daily-check.yml` asks the live app the questions a fan's phone asks, every morning: games, scores, tables, channels, headlines, the calendar (`scripts/daily-check.mjs`). When something is wrong it opens an issue named "Pitchside needs a look", which GitHub emails to the owner, and closes it when all is well again. Running it by hand with "rehearse" sends a test message.

GitHub does not promise that a timetable is kept: a round can come late or not at all, and in a repository nobody has changed for 60 days all of them stop, with an email that has a button to start them again. So the check has four tries each morning, the weekly test of the channels is made up for at the next reading, and the live server reads the broadcasters' schedules itself when the last reading is more than 14 hours old.

## Where to watch

Each country has a book of its own in `src/data/rights`: its services, which TV packages carry them, and who shows each competition. `src/data/watch.ts` reads the book of the country the fan chose and decides, from the best source to the weakest:

1. **The broadcaster's own schedule, read by a robot** (`scripts/read-schedules.mjs`, `api/_schedules.js`): NBC's Premier League page, beIN's TV guide (Portugal, Ligue 1 and Turkey in the U.S., with the games that are on TV apart from those only in its app), and TSN's pages for Canada. A broadcaster has the last word on its own channels. `.github/workflows/channels.yml` reads them twice a day and leaves them on the branch `channels`; `/api/broadcasts?about=schedules` is the server's own reading for when that robot is late.
2. **The listing for that game**, from ESPN's public feed (`api/_tv.js`). U.S. only. It is free but unofficial, and NBC's games often appear only days ahead.
3. **A schedule read by hand** (`api/_listings.js`): Telemundo, Liga MX, Mexico, and NBC as a spare. It lives on the server, so adding a week reaches every phone without an app update.
4. **The competition's usual home** (`map` and `routes` in the book). Where a broadcaster splits a competition over several channels, the game reads "not set yet" until one is named.

**The last of these is a list kept by hand, and nothing contradicts it by itself.** Until December 29, 2026 it had Portugal's league on Paramount+, and a fan found out before we did. So:

- `every` is a promise that a service has all of a competition's games. It needs a contract, or listings that bear it out week after week. In the U.S. nothing else claims a game that has no listing.
- `one` is the usual home. In the U.S., where every game gets a listing, a game without one reads "Usually on ESPN+" and counts as nobody's until it is named. "My soccer bill" is a sum about weeks ahead and takes it at its word.
- `some` shows selected games and claims none. When in doubt, use this one.
- `ends` holds the last day of a contract, where it is known. After that day the list stops claiming the competition by itself.
- `vouched` says where and when a claim was read, for competitions no listing ever names.
- Every morning the daily check lays the list beside the listings of the last seven days. It reports a claim they contradict, one that nobody bears out, and a contract about to end.

`carriedBy` says which TV packages carry which channels, so a USA Network game counts as yours with YouTube TV.

**The buttons.** Each service has a `url`, the page about it, and often an `app`, an address its own iPhone app takes over. A fan who has the service gets `app`, anyone else gets `url`. Services publish which addresses their app takes over, and `npm run check:doors` tries ours against those lists. A game listed on ESPN opens on its own page there, unless the fan is hiding scores. In the phone app a service is handed to the phone (`openService` in `src/native/external.ts`), never shown in a sheet of ours, where the fan would not be signed in.

| Label | Meaning |
| --- | --- |
| In your apps · Peacock | On something the fan added. We cannot check their account |
| Free on Fandango | No subscription needed |
| Needs USA Network | Known channel, and nothing the fan has carries it |
| Peacock or USA Network · not set yet | The broadcaster has not chosen |
| Usually on ESPN+ | Nobody has named this game's channel. Most of the competition is there |
| No U.S. listing yet | Nobody has named a U.S. channel |
| HBO Max or FOX One | Mexico: two services share the competition, and no list says which has this game |

`voices` in a book says which channels speak Spanish, or both languages. A fan who asked for one language gets it first, and a channel in the other is named as such. `guide.ts` puts the three books side by side for "Who shows what".

Raise `reviewedOn` in a book whenever it is checked, and the days in `vouched` with it. Canada and Mexico have no list of channels game by game (`perGame: false`), so there the app says who shows the competition and never claims more. Competitions nobody could be named for are left out rather than guessed.

## Whose clock

Every day and time goes through `src/lib/time.ts`, which follows the phone, or the place picked in Settings (`src/lib/zones.ts`). Nothing else may format a date by itself.

## Words

The app speaks English, Spanish and French: whichever comes first on the phone's own list, or the one picked in Settings. Choosing another one starts the page again.

- English is written where it is used, `t('Hide scores')`, and doubles as the name its Spanish and its French are kept under, in `src/words/es.ts` and `fr.ts`. A phrase missing in either does not build.
- `{blanks}` are filled in by the caller. `tn()` is for phrases that change with a number, `count()` for "3 teams", `<Rich>` for a link inside a sentence. A bar tells two meanings of the same English apart: `'Watch|tab'` reads "Watch" and has a Spanish of its own.
- Names from the data source (countries, clubs, competitions, injuries, time zones) are in `src/words/es-names.ts` and `fr-names.ts` and read through `src/lib/names.ts`. One that is missing shows in English instead of breaking anything. Search takes the fan's language and English.
- Dates, times and numbers follow the language too, in `src/lib/time.ts`.
- With both to choose from, a broadcast in Spanish comes first for someone reading in Spanish.
- The server writes calendars, alerts and headlines in the language the address asks for (`&lang=es`, `&lang=fr`).
- The Spanish is for Mexico and for Spanish speakers in the U.S. and Canada: "tú", and the words of Mexican soccer. Computers are not fans; have someone who grew up with it read new phrases.
- The French is for Quebec and the rest of French-speaking Canada: "vous", "soccer", the 24-hour clock ("19 h 30") and the words of Quebec's sports pages. `src/lib/words.ts` ties small words to the name after them ("au Canada", "d'Arsenal") and keeps a colon on its line, so `fr.ts` can be written plainly.
- A fourth language needs: its two files in `src/words/`, one line each in `src/lib/words.ts`, `language.ts`, `names.ts` and `src/server/calendar.ts` and `guide.ts` (the type check names them all), its papers in `api/news.js`, and its folder of `.strings` beside `es.lproj` in `ios/App/App` and `ios/App/Widget`.

## Hidden scores

With scores hidden, or for a game saved to watch later, `useSpoilers` covers everything a result could be read from: scores, goals and stats, tables and form, headlines. Each cover has a way past it. "Worth my time?" (`src/lib/worth.ts`) gives one of three answers from the goals and chances, and never says why.

## Privacy

There is no account. Teams, players, apps and settings are saved on the phone. The server is told which teams, players and competitions to look up, never a name. The apps a fan pays for never leave the phone, which is why calendars do not mention them. A calendar's address holds the teams, competitions, country and language, and nothing is stored. Fonts are part of the app. Pictures load from API-Football and the news sites, and can be switched off. Settings says all of this to fans; keep the two in step.

## Phone apps

`ios/` and `android/` wrap the same web build with Capacitor. `npm run cap:sync` builds it, matches the version numbers and copies it into both. `MAC-SETUP.md` has the steps for a real iPhone and TestFlight.

Pushing to a branch named `iphone/…` builds the iPhone app on a cloud Mac and walks a new fan through it on a simulated iPhone (`.github/workflows/iphone.yml`, `.github/iphone/Walk.swift`). The pictures land on the branches `iphone-pictures` and `iphone-pictures-small`. `walk.sh` also turns the phone dark and lets a kickoff alert ring and a game move while the app is closed. No Apple account needed.

Shorter runs exist for a branch with one of these in its name: `only-widget` tries the widget, `only-new` the widget, the newest screens and the largest letters, `only-goals` a goal alert and the score on the lock screen, `only-no` a fan who says no when the iPhone asks about alerts, `only-french` a new fan on a phone in French, `only-siri` the evening note and Siri (on iOS 26.2, because later simulated iPhones run no app's question), `only-old` the oldest iOS that can install the app (16.4, the one Vite builds for), and `only-first` opens the app for the first time again and again, also with its first load spoiled on purpose. On an older Mac the whole walk needs two runs, `first` and `second`. A run is cancelled when no Mac is free within 15 minutes: start it again from the Actions page, or add `intel` to the branch's name for an older, slower Mac that is usually free (its pictures land on `iphone-pictures-intel`).

`ios/App/Widget/` is the Home Screen widget. The app leaves it a plan of the week (`src/lib/widgetPlan.ts`), and between visits it asks `/api/kickoffs` for the next two weeks.

`src/native/` holds what only happens there: kickoff alerts, the share sheet, links and files. `ios/App/App/PageViewController.swift` starts the page again when its first screen does not come: Capacitor alone would leave the app empty. `ios/App/App/KickoffRefresh.swift` keeps the alerts right between visits, at moments iOS chooses. Everything the fan chose is kept twice, because iPhones sometimes clear a web view's storage (`src/lib/storage.ts`). `ios/App/App/PrivacyInfo.xcprivacy` is the privacy file Apple requires; review it when accounts, payments or crash reports arrive.

## Goal alerts, and the score on the lock screen

Built, tried on simulated iPhones, and switched off. With them on, a fan can ask for goals, red cards, half-time and full time, and lineups of the teams they follow (Settings), and put one game's running score on the lock screen (the game's page). Neither shows in the app before our server says that they are on.

`/api/goals?about=watch` runs every minute and looks at the live games four times (`api/_watch.js`). `src/server/goalWatch.ts` decides what is news: it waits a few seconds for the scorer's name, takes back a goal the video review refuses, and never repeats itself. `src/server/goalNotes.ts` writes the words in each fan's language. `api/_push.js` hands them to Apple, and to nobody else. A fan who hides scores gets the lineups only, and a game saved for later stays quiet. What the phone has to say to our server it says by itself (`ios/App/App/LiveScorePlugin.swift`), because the page sleeps as soon as the fan locks the phone. `api/_phones.js` keeps the address Apple gave a phone and the teams it follows, forgets a phone that has not been heard of for 45 days, and forgets it at once when the fan switches the alerts off.

To switch them on:

1. Vercel Pro ($20 a month): the free plan runs a clock only once a day.
2. In Vercel, Storage, add Upstash for Redis to the project. It puts its two addresses into the settings by itself.
3. In the Apple Developer account, make a key for Apple Push Notifications. Put it into Vercel's settings as `APNS_KEY`, with `APNS_KEY_ID` and `APNS_TEAM_ID`. Add a long random word as `CRON_SECRET`.
4. In `vercel.json`: `"crons": [{ "path": "/api/goals?about=watch", "schedule": "* * * * *" }]`. Not before step 1: on the free plan it stops every release.
5. In `ios/App/App/App.entitlements`, `aps-environment` becomes `production` for the store (Xcode does it by itself when it signs for the store).
6. The phone's address and the teams it follows are now kept on our server: say so in the privacy policy, in `PrivacyInfo.xcprivacy` and in Apple's privacy questions. Settings says it already.

## Design

Matchday Editorial: paper for planning, deep green for live games, amber for priority. Tokens are at the top of `src/styles/global.css`, dark theme included.

- Barlow Condensed for headlines, times and scores; IBM Plex Sans for text; IBM Plex Mono for small labels.
- No gradients, glass or drop shadows. Uncertainty is written in words, never by color alone.
- Nothing smaller than 12 px, except letters inside round badges. Every control has a touch area of at least 44 px.
- U.S. words: soccer, not football; games, not fixtures. No builder's words on screen.

- A club without a crest on screen (Pictures off, shared pictures, the widget) is a circle in its own color with its letters. The colors are in `COLORS` in `src/data/famous.ts`; `inkOn` picks letters that can be read on them.
- Letters grow with the phone's own text size (`src/lib/textSize.ts`, and "Larger letters" at the end of `global.css`). A screen reader hears a game as one sentence (`src/lib/spoken.ts`).

## Store pictures

`store/pictures.py` makes the App Store pictures from the app itself, in both languages, for iPhone and iPad. What each says and shows is in `store/pictures.json`.

## Rights to settle before the store

The ESPN feed is unofficial, beIN's TV guide and the news feeds are for personal use, and club crests and player photos belong to their owners. See `ROADMAP.md`.
