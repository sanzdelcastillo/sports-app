# Pitchside — roadmap

Working order. Each item moves to "Done" with the date when it ships.

Decided on December 21, 2026: fans test from February 19 (MLS opening night), App Store in late April, for the U.S., Canada and Mexico.

## Now (web test period)
- [ ] Julio tests the web app daily; collect the "hm" list (confusing moments, unused features, missing features, data gaps by club + date)
- [ ] Channels in Spanish and in Mexico are still copied by hand into `api/_listings.js` every week (Telemundo, TelevisaUnivision, Mexico's TV guides). NBC's, beIN's and TSN's schedules are read by a robot. Filled in through: Telemundo and Universo January 3 (January 1 is still open); Liga MX in the U.S. nothing yet; Liga MX in Mexico nothing yet (the Clausura starts on January 8)
- [ ] The daily check writes to the owner when scores or channels stop: make sure its email arrives
- [ ] Clear out the oldest deployments in Vercel (Julio)
- [ ] Rights map: fill U.S. channels for the popular non-European leagues as they're confirmed; recheck the TV packages (`carriedBy` in src/data/rights) every couple of months
- [ ] Canada and Mexico: read Liga MX's list again when the Clausura starts (January 8), and check both lists with a fan in each country. No page we may read by robot names the channels of Liga MX, or of DAZN, Sportsnet and OneSoccer in Canada
- [ ] Listings source: ESPN's feed is unofficial, and beIN's site offers its TV guide for personal use. Try a licensed source, or ask, before the store launch
- [ ] Who shows FOX's Saudi games and Fanatiz's games of Argentina and Brazil, game by game: their own sites say, the listings do not. Until a robot reads them, those games read "usually" or "no listing yet"
- [ ] Name clearance for "Pitchside": App Store, Google Play, USPTO, .app/.com, Instagram/X handles — keep a second name ready

## Before store submission
- [ ] Apple Developer enrollment ($99/yr) → Xcode → run on Julio's iPhone → TestFlight with client + a few fans (MAC-SETUP.md)
- [ ] Vercel Pro ($20/mo) — Hobby plan is not allowed for commercial use
- [ ] News license or licensed news API (~$50/mo) — free RSS is for personal use only
- [ ] Privacy policy: a first draft is written. It needs the owner's details and a lawyer's reading, then Spanish, a web page and a link in Settings
- [ ] Terms of service: a first draft is written. It needs the owner's details and a lawyer's reading, then Spanish, a web page and a link in Settings
- [ ] LLC and support email. "Send feedback" in Settings stays hidden until `VITE_FEEDBACK_EMAIL` is set in Vercel to an address we own
- [ ] Kickoff alerts that follow moved games while the app is closed: they ring and announce a move on a simulated iPhone; still to be tried on a real one. Android does not have it yet
- [ ] Spanish: a fan in Mexico reads it through once. French: a fan in Quebec does, and the lawyer says what Quebec asks to have in French
- [ ] Decide what goes into the stores: everything, without News and player photos, or without club crests too. All three are ready. See them on the website with `?edition=store` or `?edition=plain` at the end of the address; the choice is one word in `src/lib/edition.ts`
- [ ] The app's own web address. Then: the domain in Vercel, and in its settings `PITCHSIDE_ORIGINS` and `PITCHSIDE_ADDRESS`, which opens the pages under `/soccer`, `/futbol` and `/fr/soccer` to search engines; the address in `src/lib/site.ts` and in the picture of `index.html`; `sitemap.xml` handed to Google Search Console and Bing; the App Store number in the pages for Apple's banner
- [ ] Store listing: words and pictures are drafted in English, Spanish and French. Make the pictures again in April (`store/pictures.py`)
- [ ] The Home Screen widget, the largest text sizes, the note before early games and Siri: tried on simulated iPhones, still to be tried on a real one. Siri needs iOS 26.2 there, because from 26.5 on a simulated iPhone runs no app's question

## Launch (v1 in stores)
- [ ] Free / Plus split — agreed: Free = up to 3 clubs, week view, where to watch, calendar export. Plus ≈ $19.99/yr or $2.99/mo = unlimited clubs + competitions, live scores/clock, Match tab, lineups/tables, alerts, catch-up mode
- [ ] In-app purchases via RevenueCat (Apple/Google billing)
- [ ] Goal alerts, and the score on the lock screen: built and tried on simulated iPhones, switched off. They need the Apple account and Vercel Pro (README, "Goal alerts"), then a real iPhone during a real game
- [ ] Analytics for the actions that matter: reveal-score, open-live, must-watch, share, calendar

## After launch — social, in two stages (private, friends-only; no public feed or chat — decided Sep 2026)
- [ ] Stage 1: private watch parties — pick a game, invite by link, RSVP, everyone locks a score prediction, emoji reactions during the game. Requires accounts (Sign in with Apple/Google), Supabase, push, report/block, ToS. ~3–4 weeks
- [ ] Stage 2: friends leaderboard over the season for predictions; party history; "who's watching what this weekend" among friends
- Never: public posting, public chat, comments on games or news

## Later
- [ ] The widget, goal alerts and the lock-screen score for Android
- [ ] Accounts + sync across devices (replaces the setup code)
- [ ] Full-history player statistics (career assists, minutes, cards, penalties; deeper pre-2015 seasons) — needs Opta/Stats Perform or Sportradar, a contract at four figures a month; do it once there are paying users. Until then the career card shows only games and goals (Wikipedia) and per-season detail from 2015
- [ ] xG momentum, text commentary — same paid data tier

## Done
- 2026-12-29 — Version 1.19.3, no more guesses told as facts. Benfica v Sporting read "Needs Paramount+" and was on beIN SPORTS, which Fubo carries. No listing names Portugal's league, so the app fell back on the list of who shows what, and that had been wrong since the first version:
  - The U.S. list read over against two months of listings and the broadcasters' own pages. Portugal is on beIN, Brazil and Argentina on Fanatiz, some Saudi games on FOX, some Scottish ones on Paramount+, and Germany's cup on nothing we know of. Copa Libertadores moves to ViX with the 2027 edition. In Mexico, Claro Sports has three games a round of Portugal's league. Nothing wrong was found in Canada's list
  - beIN's own TV guide is read by the robot, game by game, and beIN SPORTS CONNECT stands beside beIN SPORTS: many games are only in that app, which a Fubo customer can sign in to
  - A game nobody has named a channel for reads "Usually on ESPN+", unless a service has every game of the competition by contract
  - The morning check lays the list beside the listings of the last week, and the list stops claiming a competition the day its contract ends
- 2026-12-24 — Version 1.19.2: a press on the switch of an alert always shows something. When the phone says no, the app says so right under the switch and leads to the phone's settings; when the phone takes its time to ask, the app says what it is waiting for. On a game's page the button for the lock screen steps back behind the button to the channel. A calendar app may first ask whether the calendar is there (HEAD). The app was walked with Apple's iOS 27 kit on simulated iPhones with iOS 27.2, the folding one included
- 2026-12-24 — Version 1.19.1: goal alerts and the lock screen are told to our server by the phone itself, so they also work for a fan who locks the phone at once; no blurred stripe across the top on iOS 27; the App Store pictures in French
- 2026-12-24 — Version 1.19:
  - The whole app in French for Quebec and the rest of French-speaking Canada: every screen, the names of countries, clubs and competitions, the 24-hour clock, search, shared pictures and links, the calendar, the widget, what Siri says, and headlines from La Presse, RDS and RMC Sport. The pages for search engines are under `/fr/soccer`
  - Goal alerts and the score on the lock screen, built and switched off until there is an Apple account (README, "Goal alerts")
- 2026-12-23 — Version 1.18.10: on a player's page “Follow” did nothing for a fan who had ten players, and did not say why. Thirty fit now, and a full list says so
- 2026-12-23 — Versions 1.18.8 and 1.18.9: the channels no longer hang on GitHub's timetable, whose first rounds on December 23 did not come. When the last reading of a broadcaster is more than 14 hours old the live server reads the broadcasters' schedules itself (`/api/broadcasts?about=schedules`). The morning check has four tries, and a weekly test that was dropped is made up for at the next reading
- 2026-12-23 — Version 1.18.7: under "On other services" a small iPhone cut long names such as "Manchester United"; those rows now use the whole width of their box, and on the narrowest screens every name fits beside every button
- 2026-12-23 — Version 1.18.6: a connection that hangs no longer leaves gray boxes. Every question to the server has a time limit and a second try (`src/lib/ask.ts`); after that the app says so, shows the saved week when there is one, and asks again every half minute by itself. A single stuck question could also freeze the live scores until the app was opened again
- 2026-12-23 — Version 1.18.5: on an iPhone with iOS 16 a game's page could slide sideways, because that iOS gives every button wide margins of its own. Every button now names its own, and nothing is too wide on the smallest screens either
- 2026-12-23 — Version 1.18.4: the first screen always comes. A simulated iPhone stopped the page's process while the app was opening for the first time, and the app stayed empty. Now the iPhone app sees that nothing was drawn and starts the page again (`PageViewController.swift`), the app no longer waits for ever for the phone's own storage, and a page that takes more than eight seconds says so and offers "Try again". The oldest iPhone it installs on is now the iPhone 8 (iOS 16.4), the oldest the app is built for
- 2026-12-22 — Version 1.18.3: words and dates that no longer break in two on small iPhones
- 2026-12-22 — Version 1.18.2: shared pictures, the calendar and the pages for search engines name only the channels that are certain. A Chivas home game in the U.S. was announced on Telemundo and Universo before anybody had said which of the two gets it
- 2026-12-22 — Version 1.18.1: an address with a slash at its end works too, a stranger can read where our data comes from, and the morning check looks at the pages for search engines
- 2026-12-22 — Version 1.18:
  - A version for the stores without News and player photos, in case the owner or a store wants it so. Nothing of them is shown or even asked for (`src/lib/edition.ts`)
  - A page for every game a search engine can read: its channels in the three countries with what they cost, and its kickoff on five clocks, in English under `/soccer` and in Spanish under `/futbol`, with a page for each of the next ten days and a list of them all in `sitemap.xml`. Never a score. Hidden from search engines until the app has its own web address (`src/server/guide.ts`, `api/_guide.js`)
- 2026-12-22 — Version 1.17, for the iPhone app:
  - Early games: a note at eight the evening before a morning with games that start before eleven, with a switch of its own in Settings. It follows a game that moves while the app is closed
  - Siri: "What soccer is on tonight with Pitchside?" reads out the fan's games of the day, their time and the app, in English or Spanish, without opening the app
- 2026-12-22 — Version 1.16, the 2027 Women's World Cup, under Tables: the eight groups, the 64 games on the fan's own clock, the bracket, one team's road through it, and where to watch in each country. Hours and cities come from the schedule FIFA confirmed on December 11 (`src/data/womensWorldCup.ts`), because the data source still gives every game the same stand-in hour. To do in February: the three teams from the play-offs
- 2026-12-22 — Version 1.15:
  - Why a game matters: one line before kickoff on the first screen and on the game's page. A derby by its name, what a cup round leads to, or what a win does to the table, claimed only where the points alone make it certain. Nothing of the table while results are covered, or while others in the league are playing
  - "I have two hours": the best game for one, two or three hours from now or from any hour of today and tomorrow, on what the fan pays for, with the minute they would come in or leave. Saved games count too
  - Games that overlap: the fan's own club goes first, when the first game ends, and one tap to save the others with their scores hidden
- 2026-12-22 — Version 1.14, "My soccer bill" under Apps: what each of a fan's apps has of theirs in the next thirty days, what it costs, which one could be paused and until when, what would add the most games for the money, and the cheapest way to have it all. Worked out on the phone: the list of apps never leaves it. Prices are in `src/data/prices.ts`, to be read again every two months
- 2026-12-22 — Version 1.13, the right channel:
  - Liga MX in the U.S. club by club as sold for 2026-27: Chivas, Tigres and Juárez at home on Telemundo, Universo and Peacock; Necaxa on FOX; the other fourteen on ViX or TUDN. Serie A and Bundesliga in Spanish on Peacock
  - Canada: the channel of each La Liga, MLS, NWSL, Northern Super League and Canadian Premier League game on TSN, down to TSN 1 to 5, and TSN Premium apart from TSN
  - A robot (`.github/workflows/channels.yml`) reads NBC's and TSN's own schedules twice a day and leaves them on the branch `channels`; the live server reads them there
  - A weekly test (`scripts/channel-test.ts`) asks the live app about the games ahead and compares its answers with what the broadcasters publish. The score is in the app, on "Where our data comes from"
- 2026-12-22 — Version 1.12: letters grow with the phone's own text size; a screen reader hears each game in one sentence and lands on the right place after a tap. Every well-known club wears its own color wherever there is no crest, letters can be read on white and yellow shirts, and the clock of a live game fits its column
- 2026-12-22 — A daily check of the live app writes to the owner when scores, channels or anything else stops
- 2026-12-22 — Version 1.11: the weekend as a picture for the group chat; a picture of its own for every shared game link, without the score
- 2026-12-22 — Version 1.10: before a game, who is out and past meetings; top scorers and assists beside the tables; "Worth my time?" for a saved game, without the score
- 2026-12-22 — Version 1.9: free games this weekend; everything on one app; who shows what in the three countries; English or Spanish commentary
- 2026-12-22 — A Home Screen widget for the iPhone: the next game, its hour and its app, in three sizes
- 2026-12-21 — Version 1.8.3: a second reading of the Spanish, twenty phrases smoother
- 2026-12-21 — Version 1.8.2: with Pictures switched off, the tables show no crests either, so no other company is contacted
- 2026-12-21 — Version 1.8.1: the one-time calendar file from the website names every channel of a game, so it no longer hints at which apps a fan pays for. The server forgets an internet address after a day
- 2026-12-21 — Version 1.8, in Spanish:
  - Every screen, message, alert, calendar and shared picture, with a choice in Settings and on the first screen. A phone set to Spanish gets it by itself
  - Spanish-language headlines (AS México, AS, ESPN Deportes), and broadcasts in Spanish first where there are both
  - Search takes Spanish names: "Alemania", "Copa Oro", "Suiza". Clubs carry their accents: León, Querétaro, Peñarol
  - The clock stands still during a penalty shootout instead of counting on from 120
  - The iPhone app was walked through in Spanish on two simulated iPhones (17 Pro and SE), with the alert for a game that moved
- 2026-12-21 — "Add to Apple Calendar" works on a real iPhone (Julio's)
- 2026-12-21 — Version 1.7.1: the chosen league stays in sight from the first moment, and after a search
- 2026-12-21 — Version 1.7:
  - Time zone: Settings can show every kickoff in another place's time; "Match phone" stays the normal choice. Shared texts, alerts, the evening guide and the setup code follow it
  - "Open in Peacock" opens the Peacock app itself, already signed in, instead of a web page inside ours. The same for every service that publishes a way in, and an ESPN game opens on its own page. With cable, the button opens the channel's app
  - From the simulated iPhone: the header keeps its place on every screen; the strip behind the clock follows the dark theme; text keeps its size with the phone held sideways, and nothing hides behind the camera
- 2026-12-21 — Version 1.6.2, from the first look on a simulated iPhone: tapping a search box no longer zooms the page; crests do not cut their letters while they load; the keyboard's own key puts it away and the web strip above it is gone; the chosen league is always in sight; a fan in Mexico starts with Liga MX
- 2026-12-21 — Version 1.6.1, for the iPhone app: kickoff alerts follow a game that moves while the app is closed, and say that it moved; alerts make a sound (they would have been silent)
- 2026-12-21 — Version 1.6:
  - Tonight on your apps: every game of a day on a service the fan has, or free, whoever plays; seven days ahead, one button per app, and what the others have
  - A calendar that keeps itself up to date: added once to Apple, Google or any other, with the rest of the season, kickoffs that move and channels as they are announced
  - Canada and Mexico: the fan chooses a country, and each has its own services and its own list of who shows what. A new fan's country is guessed from the time zone
  - The phone asks for a whole day of channels in one trip instead of one per competition
  - The iPhone app is built with Apple's tools on a cloud Mac and walked through on a simulated iPhone
- 2026-12-21 — Version 1.5: tables have a section of their own in the bottom bar, with a search by league, country or club (Julio's idea). They left Following and My Week. Settings moved to the gear at the top, because five is as many as the bar holds
- 2026-12-21 — Version 1.4, repairs from the full audit:
  - The live or next game leads the first screen; a finished game is never "Next up"; plain words and "soccer" throughout; bigger text and touch areas; no player or club name cut short on the big card
  - Premier League channels from NBC's own schedule where the free feed is blank; more competitions mapped (Championship, Champions Cup, Women's World Cup)
  - Shared game links keep refreshing and keep their channel; scores every 30 seconds and the moment the app is opened
  - An empty week says when the next game is, instead of "unavailable"
  - Hidden scores also cover tables, form, goals and headlines, with a way to show one game
  - Women's soccer: leagues, clubs and countries can be found and followed, and stay out of men's club news
  - Search the way fans type ("man utd", "spurs", "uswnt"); clubs keep their own league; seasons come from the data source
  - Tables show won, drawn, lost, last five and what each place means; recent form reads in the right order
  - The setup code carries every club, competition and player
  - One shared schedule for all fans; the server answers only what the app asks, and limits each visitor
  - iPhone version: the fan's choices are restored before anything is saved, "erase" erases both copies, Apple's privacy file added, projects in step
  - Fonts inside the app; a page that breaks says so instead of going blank; building blocks updated; a check for every repair (`npm test`)
- 2026-12-13 — News with pictures: each story shows the publisher's own picture (big on the top story, small beside the rest), on News and on player pages; pictures follow the "Club crests and player photos" switch
- 2026-12-13 — Where to watch, rebuilt: the channel or app listed for each game (USA Network vs Peacock vs NBC, ESPN Deportes, CBS Sports Network…) once the broadcaster names it; every app that carries a game is shown; TV packages (YouTube TV, Hulu + Live TV, Fubo, Sling, DIRECTV, cable) count for the channels they carry; honest "not set yet" label before the listing is out; FOX One, ViX, HBO Max, Fanatiz, OneFootball, Tubi added
- 2026-12-13 — Dark mode (Settings → Appearance: Match phone / Light / Dark)
- 2026-12-13 — Repairs after the December data outage: error replies from the data source are never stored; the data key only answers Pitchside's own site and apps; newly promoted clubs show in league lists on first run; empty team sheets read "Not announced yet"; news de-duplicated and matches names with accents; club search shows the country
- 2026-09-15 — Career games and goals from Wikipedia's career-statistics tables (every competition, updated after each game — the numbers Google shows); provider data for assists/minutes/cards and the season breakdown
- 2026-09-15 — Player pages: career totals (club vs national team: games, goals, assists, per game, minutes, penalties, cards; keeper conceded/saves), every past season, clubs with years, honours
- 2026-09-15 — Favourite players (cap 10): search or pick from your clubs' squads; season stats by competition with ratings, injury status, club's next games, headlines; strip on My Week
- 2026-09-15 — Results (last 7 days) and Tables (every competition you follow, your clubs highlighted) views on My Week; ended games settle to final results automatically
- 2026-09-14 — Share this game: card + text into any chat with your score call; guest game links open for anyone in their own time zone
- 2026-09-14 — Consumer product: onboarding, any club/league/competition, device time zone, Settings/About, cups mapped
- 2026-09-14 — Pitchside name + corner-flag mark; brand kit
- 2026-09-14 — Native shell (Capacitor): kickoff alerts, share sheet, durable storage, icons/splash
- 2026-09-14 — Live on Vercel; GitHub → Vercel auto-deploys
- 2026-09-14 — News tab (BBC Sport + Sky Sports headlines, filtered to your clubs)
- 2026-09-14 — Data provider moved to API-Football: live clock, events, stats, lineups on a pitch, tables, world-wide clubs and ~1,200 leagues
