# Pitchside

Mobile-first planner for soccer fans in the U.S. It answers three questions only:

1. **What live / upcoming games do I care about?**
2. **Where can I watch?** (opens a destination — never plays video here)
3. **What should I know about followed teams?**

## Product lock (non-negotiable)

**This app never streams games and never embeds live video.** There is no player, no rights acquisition, and no ESPN-like in-app playback. Where-to-watch destination badges: **Upcoming · Live · Replay · Unknown** (Live only while the match is in progress; the match ● LIVE pill is separate). Destinations (Apple TV / MLS Season Pass, ESPN+, Peacock, Paramount+, beIN) open in a new tab. Prefer services the user marks as already subscribed. API-Football + bundled seed for v1; ESPN scoreboard proxy later.

No monetization or pricing UI in v1.

## Screens

- **My Week** — favorites-complete ~7 day window (US Eastern) for followed clubs: week stats, a "Your clubs" strip (each club's next game and whether you can reach it), schedule-change strip, catch-up-later queue, hide-scores toggle
- **Game Detail** — scoreboard (running live clock, 0 not blank for live scores) with highlight link when finished, then tabs: Match (goals/cards/subs timeline + stat bars, live refresh every 2 min), Watch (destinations + listed U.S. broadcasts), Lineups, Table, Calendar
- **Calendar on the web** — a home-screen web app can't download a file it made, so the .ics is compressed into a link to `api/ics.js`, which serves it as text/calendar (iOS then offers Add to Calendar). The native shell uses the share sheet instead
- **Following** — any club in the supported leagues (full lists from the feed, cached a week) and whole competitions: UCL/UEL/UECL, World Cup, Euros, Copa América, Gold Cup, Nations Leagues, Club World Cup, Libertadores, domestic cups, or every game in a league. A competition follow is stored as `league:<id>` in the same follows list
- **Any league** — the picker's "All leagues" tab searches the feed's ~700 soccer leagues by league or country name (demonym-aware: "Denmark" finds "Danish Superliga"); follow every game in one or browse its clubs. Unmapped leagues get a dynamic id (`l<idLeague>`), are registered on sight from fixtures, and show "where to watch unknown" rather than a guessed provider. Hand-mapped extras: Liga MX, Brasileirão, SPFL, Süper Lig, Argentine Primera, Saudi Pro League
- **News** — headlines from BBC Sport and Sky Sports football feeds via `api/news.js` (titles, links and the address of each story's picture; edge-cached 15 min), filtered to what you follow. Pictures load straight from the publisher's servers, resized through the address (`sizedPictures`), and are never copied or stored. Licensing: fine for testing; a paid app needs a news license or licensed API before launch, for the pictures as much as the headlines
- **Welcome** — first-run flow: pick clubs, tick apps, build the week
- **Settings** — hide scores, crests on/off (text badges for image-rights-safe builds), move-my-setup code, About, erase data
- **My apps** (`/watch`) — tick the services you pay for; free services are listed but never need ticking
- **Share my week** (`/share`) — plain-text week (day, kickoff ET, matchup, where to watch) with Copy and native Share; never includes scores
- **Conflicts** — overlapping kickoffs among followed clubs, with a suggested "watch live" / "catch up later" split

## Where to watch

Two layers answer "where is this game on?" (`src/data/watch.ts`):

1. **The listing for the game itself.** `api/broadcasts.js` reads ESPN's public scoreboard feed, which names the U.S. outlets for each game ("USA Net", "Peacock", "Paramount+", "ESPN Deportes"…). `src/services/broadcasts.ts` asks for each league-day in the week, keeps the answer on the device for 20 minutes, and matches events to our fixtures by league, kickoff and club names. Matched games carry `fixture.broadcasts`. The feed is unkeyed and undocumented: a miss simply means "no listing yet". Broadcasters usually name the outlet about a week ahead.
2. **The competition map.** Until a game is listed, `LEAGUE_ROUTES` gives the competition's usual U.S. home. Leagues the broadcaster splits round by round (Premier League: Peacock or USA Network; FOX competitions: FS1, FS2 or FOX) are marked `split` — the game is "not set yet" unless the fan can reach every possible outlet. Outlets marked `some` show only selected games and never claim a game on their own.

**Apps, TV packages and channels.** The fan ticks streaming apps and TV packages on My apps. `CARRIED_BY` says which apps and packages carry each channel (checked December 2026; base plans only, no add-ons), so a USA Network game is "In your apps" for a YouTube TV subscriber and the button opens YouTube TV. NBC's Premier League games also stream on Peacock, which the listing leaves out; `plan()` adds it.

Every game carries one chip derived from the user's own list (`accessFor`):

| Chip | Meaning |
| --- | --- |
| **In your apps · Peacock** | An outlet for this game is a service the user ticked, or a channel carried by something they ticked. Self-reported — never a verified entitlement. |
| **Free on Fandango** | An outlet needs no subscription. |
| **Needs USA Network** | We know the outlet and the user has nothing that carries it. |
| **Peacock or USA Network · not set yet** | The broadcaster has not said which of its outlets gets the game. |
| **Where to watch unknown** | No confident U.S. destination for that competition. |

English options come before Spanish-language ones; a Spanish-only match for the user says "(Spanish)". Copy never says "you can watch" — only what the user told us and what the listing or map says.

## Rights map freshness

`RIGHTS_REVIEWED_ON` and `RIGHTS_SEASON` in `src/data/watch.ts` are shown on My apps, Game Detail, Settings and in the share text. Update the date whenever the competition map and `CARRIED_BY` are checked. As of the December 2026 review: NBC splits the Premier League between Peacock (about 175 exclusive games plus NBC simulcasts) and USA Network; Fubo carries NBC, NBCSN, Telemundo and Universo again but not USA Network or TNT; MLS is included with Apple TV; Bundesliga streams free on Fandango at Home; La Liga is ESPN+; UEFA club competitions, Serie A and the Carabao Cup are Paramount+; Ligue 1 is beIN; FOX holds the UEFA and Concacaf national-team competitions.

## Appearance

`src/lib/theme.ts` puts `data-theme="light|dark"` on `<html>` from the Settings choice (Match phone, Light, Dark; default Match phone). The dark values live in one block near the top of `global.css`. Three tokens do not flip with the theme: `--on-pitch` (text on the green panels), `--pitch-ink` (green text and borders on paper) and `--on-amber`.

## Checks

```bash
npm run build         # type-check + bundle
npm run lint          # oxlint
npm run check:access  # access labels, coverage roll-up, share text, rights-map hygiene
```


## Run locally

Requires Node 20+.

```bash
npm install
npm run dev
```

Open the printed localhost URL (default `http://localhost:5173`).

```bash
npm run build    # production bundle
npm run preview  # serve the build
```

No API key is required for first boot. Fixture seed data is bundled so My Week is never empty when followed-team games exist in the seed.

## Native shell (Capacitor)

`ios/` and `android/` are the store apps, wrapping the same web build. `npm run cap:sync` builds and copies the web app into both. See `MAC-SETUP.md` for Xcode / TestFlight / Play steps.

Native-only behaviour lives in `src/native/`: kickoff alerts via local notifications (`alerts.ts`), share sheet, in-app browser and file hand-off (`external.ts`), status bar / splash / back button (`init.ts`). The shell needs `VITE_API_BASE` set to the deployed site so `/api/sportsdb` resolves; the proxy sends CORS headers for that. Storage writes are mirrored to Capacitor Preferences and restored on launch, because iOS may purge WebView storage.

## Data provider (API-Football, Ultra plan ~$29/mo)

All match data comes from API-Football v3 through `api/football.js`, which injects `APIFOOTBALL_KEY` server-side and edge-caches per endpoint. `src/services/apiFootball.ts` is the adapter: fixtures (per club via next/last, per competition via season + date window), live (`fixtures?live=all`, one call for everything in play), lineups with grid positions, events, statistics, standings, clubs per league, world-wide club search, and the ~1,200-league directory with country and current season. Provider ids are stored as `providerId` on clubs and leagues; the 33 core clubs and ~40 mapped competitions carry theirs in `src/data`. Coverage is deepest in the major leagues; lower tiers may lack lineups or events, and the UI says so.

Career games/goals on player pages come from Wikipedia's career-statistics tables via `api/career.js` (parsed from wikitext: club "Career total" row, senior international "Total" row; birth date checked to pick the right person; cached 6h). Provider data fills assists, minutes, penalties, cards and the per-season table.

Highlights are a YouTube search link (no provider offers licensed clips). Where to watch is described above.

`api/football.js` never caches an error reply (API-Football reports plan and limit problems as HTTP 200 with a filled `errors` field), and both API functions refuse browser requests from other websites. Set `PITCHSIDE_ORIGINS` (comma-separated hosts) if the site moves to its own domain and the API stays elsewhere.

## Data freshness and limits

- **Last saved week.** Every successful live fetch is saved on the device (`sfp.lastGoodWeek.v1`). If the source is down, the app shows the saved week (labelled "Saved 3 hr ago") instead of the bundled sample. The sample seed is the last resort only.
- **Fetch only what's stale.** Each club records when it was last fetched (`sfp.fetchMeta.v1`). On open, only clubs older than 10 minutes are requested; toggling one club costs two requests, not twenty. The Refresh link forces every club.
- **Rate limit.** API-Football's free key allows roughly 30 requests a minute. Requests are spaced 250 ms apart and a 429 is retried once after 2.5 s; the game page shows "The data source is busy" with Try again if it persists.
- **Game extras.** Lineups (`lookuplineup`) and standings with form (`lookuptable`) are cached per game / per league-season for 10 min / 1 hr. The free feed is community-maintained, so some lineups are partial — the UI says so rather than padding them.
- **Home-screen install.** `public/manifest.webmanifest`, icons, and `public/sw.js` (app shell network-first, hashed assets cache-first, API always network). Registered in production only.

## Data

| Layer | Source | Key? |
| --- | --- | --- |
| First boot / offline | Bundled seed fixtures (API-Football snapshot, Sep 2026 week) | None |
| Live refresh | [API-Football](https://www.api-football.com/) public v1 (`json/3`) — CORS-open, no key | None |
| Crests | API-Football badges, ESPN CDN fallback `a.espncdn.com/i/teamlogos/soccer/500/{id}.png` | None |

Live fetch is per followed team (`eventsnext` + `eventslast`) and merged with seed so a missed club still appears when seed coverage exists (**favorites-complete**).

Optional later: a free [football-data.org](https://www.football-data.org/) key can be added behind a small proxy. Not required for v1.

Where-to-watch mappings are **US-market guidance** and can go stale when rights move. The UI says so.

## Design system — Matchday Editorial

Shared with the Pitchside prototype so both codebases read as one product. Tokens live at the top of `src/styles/global.css`.

| Role | Value |
| --- | --- |
| Paper / paper highlight | `#F3EFE4` / `#FBF8F0` — planning surfaces |
| Deep pitch / pitch / pitch soft | `#0E3C29` / `#17643F` / `#DFE9DF` — scoreboard panels, active states |
| Amber | `#E5A62E` — priority, must-watch, moved |
| Ink / muted ink / line | `#121813` / `#697169` / `#D3CEC0` |
| Display type | Barlow Condensed 600–700 — headlines, times, scores, team names |
| Body type | IBM Plex Sans 400–700 |
| Utility type | IBM Plex Mono 500 — chips, timestamps, freshness |
| Radius | 8px controls, 14px cards, 22px major panels |

Rules: no gradients, no glass, no drop shadows. Games are programme-style listing rows (kickoff column, teams stacked, actions beneath). The only dark surfaces are the hero band and the scoreboard panels. Uncertainty is written in words, not colour alone. Motion is limited to the live pulse dot. Wordmark: PITCH in deep pitch, SIDE in amber.

## Stack

React 19 + TypeScript + Vite. Clean layers:

- `src/data` — teams, leagues, seed fixtures, where-to-watch map
- `src/services` — API-Football client + week merge
- `src/stores` — follows, subscriptions, reminders (localStorage)
- `src/screens` — My Week, Game Detail, Follows, News, Remind, Conflicts, Watch

Soccer first; team records include `leagueId` so NFL / MLB / NBA / NHL can be added later without rewriting the week view.

## Deploy

Static SPA. `vercel.json` and `public/_redirects` rewrite all routes to `index.html`.
