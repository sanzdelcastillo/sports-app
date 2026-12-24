import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { DestinationId, Fixture, FixtureBroadcast, FixtureChange, Prediction, SeenMap } from '../domain/types'
import { diffWeek, mergeChanges, snapshotWeek } from '../lib/changes'
import { shows } from '../lib/edition'
import { language } from '../lib/words'
import type { NoteKind } from '../server/goalNotes'
import { guessCountry, isCountry, isVoice, type Country, type VoiceChoice } from '../data/rights'
import { canonicalFollow } from '../data/teams'
import { setCountry, setVoice } from '../data/watch'
import { type Setup } from '../lib/setupCode'
import { forgetEverything, readJson, writeJson } from '../lib/storage'
import { phoneZone, setZone } from '../lib/time'
import { isZone } from '../lib/zones'
import { bootTeams, learnUnknownClubs, rememberFollowed } from '../services/clubs'
import { alertsPermitted, cancelAllAlerts, scheduleAlerts } from '../native/alerts'
import { setAlertsFeed } from '../native/alertsFeed'
import { goalsPermitted, leaveGoals, tellGoals } from '../native/goals'
import { setWidget } from '../native/widget'
import { isNative } from '../native/platform'
import { loadFollowedWeek, readLastGood, rememberWeek, savedWeek, staleTeams, type WeekResult } from '../services/fixtures'
import { fetchFixturesByIds, loadSeasons } from '../services/apiFootball'
import { MAX_PLAYERS, type FollowedPlayer } from '../services/players'
import { withInferredStatus } from '../lib/status'
import { anyInPlay, applyLive, carryClocks, fetchLiveSoccer, type LiveUpdate } from '../services/livescores'
import { attachBroadcasts, cachedBroadcasts, loadBroadcasts } from '../services/broadcasts'

const FOLLOWS_KEY = 'sfp.follows.v1'
const SUBS_KEY = 'sfp.subscriptions.v1'
const COUNTRY_KEY = 'sfp.country.v1'
const VOICE_KEY = 'sfp.voice.v1'
const ZONE_KEY = 'sfp.timeZone.v1'
const SPOILER_KEY = 'sfp.hideScores.v1'
const CRESTS_KEY = 'sfp.showCrests.v1'
const ONBOARDED_KEY = 'sfp.onboarded.v1'
const ALERTS_KEY = 'sfp.kickoffAlerts.v1'
const EVENINGS_KEY = 'sfp.eveningNotes.v1'
const GOALS_KEY = 'sfp.goalAlerts.v1'
const SEEN_KEY = 'sfp.seen.v1'
const CHANGES_KEY = 'sfp.changes.v1'
const LATER_KEY = 'sfp.watchLater.v1'
const PREDICTIONS_KEY = 'sfp.predictions.v1'
const PLAYERS_KEY = 'sfp.players.v1'

/** How often scores refresh while a game of yours could be in play. The server's own copy is never older than this. */
const LIVE_EVERY_MS = 30_000
/** How soon to ask for the week again after nothing answered. */
const ASK_AGAIN_MS = 30_000
/** A game that has left the live list: ask for its result a few times quickly, then only now and then. */
const settleWait = (tries: number) => (tries < 3 ? 25_000 : 180_000)

/** Follows as saved, under their current names and without repeats. */
function readFollows(): string[] {
  return [...new Set(readJson<string[]>(FOLLOWS_KEY, []).map(canonicalFollow))]
}

/** Where the fan watches: their own choice, else a first guess for a new fan. Fans from before the choice have the U.S. list. */
function readCountry(): Country {
  const saved = readJson<unknown>(COUNTRY_KEY, null)
  if (isCountry(saved)) return saved
  return readJson<boolean>(ONBOARDED_KEY, false) ? 'us' : guessCountry(phoneZone())
}

/** The commentary the fan picked, or null to follow the app's language. */
function readVoice(): VoiceChoice | null {
  const saved = readJson<unknown>(VOICE_KEY, null)
  return isVoice(saved) ? saved : null
}

/** The place whose time the fan picked, or null to follow the phone. */
function readZone(): string | null {
  const saved = readJson<unknown>(ZONE_KEY, null)
  return isZone(saved) ? saved : null
}

interface AppState {
  follows: string[]
  followSet: Set<string>
  toggleFollow: (teamId: string) => void
  subscribed: DestinationId[]
  toggleSubscription: (id: DestinationId) => void
  /** Whose channels to show: the U.S., Canada or Mexico. */
  country: Country
  chooseCountry: (country: Country) => void
  /** The commentary to put first when a game has more than one, or null to follow the app's language. */
  voice: VoiceChoice | null
  chooseVoice: (voice: VoiceChoice | null) => void
  /** Kickoffs in this place's time, or null for the phone's own. */
  timeZone: string | null
  chooseTimeZone: (zone: string | null) => void
  /** Spoiler protection: hide scores for live and finished games until revealed. */
  hideScores: boolean
  toggleHideScores: () => void
  /** Games the fan asked to see while scores are hidden. For this visit only. */
  isRevealed: (fixtureId: string) => boolean
  reveal: (fixtureId: string) => void
  /** Pictures on: club crests, player photos and the news sites' own. Off shows text badges only. */
  showCrests: boolean
  toggleShowCrests: () => void
  /** Kickoff alerts (native only): a notification 15 minutes before each followed game. */
  kickoffAlerts: boolean
  setKickoffAlerts: (on: boolean) => Promise<boolean>
  /** A note at eight the evening before a game that starts before eleven (native only). */
  eveningNotes: boolean
  setEveningNotes: (on: boolean) => Promise<boolean>
  /** What our server may ring about while the fan's teams play (iPhone only): goals, red cards, half-time and the end, lineups. */
  goalKinds: NoteKind[]
  setGoalKinds: (kinds: NoteKind[]) => Promise<boolean>
  /** First-run flow finished. */
  onboarded: boolean
  finishOnboarding: () => void
  /** Replace follows, apps and saved games in one go (setup code, restore). */
  applySetup: (setup: Setup) => void
  /** Wipe everything this app stored on the device, both copies on a phone. */
  clearAll: () => Promise<void>
  /** Kickoff moves and postponements spotted since the last visit, until dismissed. */
  changes: FixtureChange[]
  changeFor: (fixtureId: string) => FixtureChange | undefined
  dismissChanges: () => void
  /** Games saved to catch up on later. Their scores stay hidden until marked watched. */
  watchLater: string[]
  isSavedForLater: (fixtureId: string) => boolean
  toggleWatchLater: (fixtureId: string) => void
  /** Your score call per game, kept locally (the seed of the friends leaderboard later). */
  predictions: Record<string, Prediction>
  setPrediction: (fixtureId: string, prediction: Prediction | null) => void
  /** Favorite players, capped at MAX_PLAYERS. */
  players: FollowedPlayer[]
  isPlayerFollowed: (id: string) => boolean
  /** Returns false when the cap is reached. */
  followPlayer: (player: FollowedPlayer) => boolean
  unfollowPlayer: (id: string) => void
  markWatched: (fixtureId: string) => void
  week: WeekResult
  /** 'on' once the premium livescore feed has answered; 'off' when the proxy has no key. */
  liveFeed: 'unknown' | 'on' | 'off'
  loading: boolean
  /** Fetch what's stale. `force` re-fetches every club (manual Refresh). */
  refresh: (force?: boolean) => Promise<void>
  allFixtures: Fixture[]
}

const Ctx = createContext<AppState | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  bootTeams()
  const [country, setCountryState] = useState<Country>(() => {
    const here = readCountry()
    setCountry(here) // before anything below asks who shows a game
    return here
  })
  const [voice, setVoiceState] = useState<VoiceChoice | null>(() => {
    const picked = readVoice()
    setVoice(picked)
    return picked
  })
  const [timeZone, setTimeZoneState] = useState<string | null>(() => {
    const picked = readZone()
    setZone(picked) // before anything below asks which day it is
    return picked
  })
  const [follows, setFollows] = useState<string[]>(readFollows)
  const [subscribed, setSubscribed] = useState<DestinationId[]>(() =>
    readJson<DestinationId[]>(SUBS_KEY, []),
  )
  const [hideScores, setHideScores] = useState<boolean>(() =>
    readJson<boolean>(SPOILER_KEY, false),
  )
  const [showCrests, setShowCrests] = useState<boolean>(() => readJson<boolean>(CRESTS_KEY, true))
  const [onboarded, setOnboarded] = useState<boolean>(() => readJson<boolean>(ONBOARDED_KEY, false))
  const [kickoffAlerts, setKickoffAlertsState] = useState<boolean>(() => readJson<boolean>(ALERTS_KEY, false))
  const [eveningNotes, setEveningNotesState] = useState<boolean>(() => readJson<boolean>(EVENINGS_KEY, false))
  const [goalKinds, setGoalKindsState] = useState<NoteKind[]>(() => readJson<NoteKind[]>(GOALS_KEY, []))
  const [seen, setSeen] = useState<SeenMap>(() => readJson<SeenMap>(SEEN_KEY, {}))
  const [changes, setChanges] = useState<FixtureChange[]>(() =>
    readJson<FixtureChange[]>(CHANGES_KEY, []),
  )
  const [watchLater, setWatchLater] = useState<string[]>(() => readJson<string[]>(LATER_KEY, []))
  const [predictions, setPredictions] = useState<Record<string, Prediction>>(() => readJson<Record<string, Prediction>>(PREDICTIONS_KEY, {}))
  const [players, setPlayers] = useState<FollowedPlayer[]>(() => readJson<FollowedPlayer[]>(PLAYERS_KEY, []))
  const [rawWeek, setWeek] = useState<WeekResult>(() => {
    const lastGood = readLastGood()
    return {
      fixtures: savedWeek(readFollows()),
      source: lastGood ? 'cached' : 'none',
      fetchedAt: lastGood?.fetchedAt ?? new Date().toISOString(),
    }
  })
  // Per-game TV listings live beside the week so score updates and refreshes never drop them.
  // They belong to one country: the same game is on other channels in the next.
  const [tv, setTv] = useState<{ country: Country; games: Record<string, FixtureBroadcast[]> }>(() => ({ country, games: cachedBroadcasts(rawWeek.fixtures) }))
  const [tvTick, setTvTick] = useState(0)
  const week = useMemo<WeekResult>(() => {
    const fixtures = tv.country === country ? attachBroadcasts(rawWeek.fixtures, tv.games) : rawWeek.fixtures
    return fixtures === rawWeek.fixtures ? rawWeek : { ...rawWeek, fixtures }
  }, [rawWeek, tv, country])
  const tvKey = useMemo(() => rawWeek.fixtures.map((f) => `${f.id}@${f.kickoffUtc}`).join('|'), [rawWeek.fixtures])
  const [loading, setLoading] = useState(true)
  const [liveFeed, setLiveFeed] = useState<'unknown' | 'on' | 'off'>('unknown')

  useEffect(() => {
    writeJson(FOLLOWS_KEY, follows)
    rememberFollowed(follows)
  }, [follows])
  useEffect(() => writeJson(SUBS_KEY, subscribed), [subscribed])
  useEffect(() => writeJson(COUNTRY_KEY, country), [country])
  useEffect(() => writeJson(VOICE_KEY, voice), [voice])
  useEffect(() => writeJson(ZONE_KEY, timeZone), [timeZone])
  useEffect(() => writeJson(SPOILER_KEY, hideScores), [hideScores])
  useEffect(() => writeJson(CRESTS_KEY, showCrests), [showCrests])
  useEffect(() => writeJson(ONBOARDED_KEY, onboarded), [onboarded])
  useEffect(() => writeJson(ALERTS_KEY, kickoffAlerts), [kickoffAlerts])
  useEffect(() => writeJson(EVENINGS_KEY, eveningNotes), [eveningNotes])
  useEffect(() => writeJson(GOALS_KEY, goalKinds), [goalKinds])
  // Goals come from our server, which has to know what to watch. Told a moment after the last change and not at every
  // tap, or at once when the fan leaves before that; and asked again on the way back, should it not have arrived.
  useEffect(() => {
    if (!isNative()) return
    const tell = () => void tellGoals({ kinds: goalKinds, follows, quiet: watchLater, hideScores, country, voice, language: language() })
    const soon = window.setTimeout(tell, 1500)
    document.addEventListener('visibilitychange', tell)
    return () => {
      window.clearTimeout(soon)
      document.removeEventListener('visibilitychange', tell)
    }
  }, [goalKinds, follows, watchLater, hideScores, country, voice])

  // Keep the notification queue in step with the schedule whenever alerts are on. Scores do not matter here,
  // only kickoffs and channels, so a goal does not rebuild the queue.
  const alertKey = useMemo(
    () => week.fixtures.map((f) => (f.status === 'scheduled' ? `${f.id}@${f.kickoffUtc}@${(f.broadcasts ?? []).map((b) => b.id).join('+')}` : '')).join('|'),
    [week.fixtures],
  )
  const forAlerts = useRef(week.fixtures)
  useEffect(() => {
    forAlerts.current = week.fixtures
  }, [week.fixtures])
  useEffect(() => {
    if (!isNative() || !(kickoffAlerts || eveningNotes)) return
    void scheduleAlerts(forAlerts.current, subscribed, { kickoffs: kickoffAlerts, evenings: eveningNotes })
    // The hour of an evening follows the fan's clock.
  }, [kickoffAlerts, eveningNotes, alertKey, subscribed, timeZone])
  // And between visits: tell the iPhone where to read these games by itself.
  useEffect(() => {
    void setAlertsFeed({ kickoffs: kickoffAlerts, evenings: eveningNotes }, follows, country, timeZone).catch(() => undefined)
  }, [kickoffAlerts, eveningNotes, follows, country, timeZone, voice])
  // The same games for the widget on the Home Screen, alerts or not.
  useEffect(() => {
    void setWidget(forAlerts.current, subscribed, follows, country, timeZone).catch(() => undefined)
  }, [alertKey, subscribed, follows, country, timeZone, voice])
  useEffect(() => writeJson(SEEN_KEY, seen), [seen])
  useEffect(() => writeJson(CHANGES_KEY, changes), [changes])
  useEffect(() => writeJson(LATER_KEY, watchLater), [watchLater])
  useEffect(() => writeJson(PREDICTIONS_KEY, predictions), [predictions])
  useEffect(() => writeJson(PLAYERS_KEY, players), [players])

  const liveUpdates = useRef<{ at: number; updates: LiveUpdate[] }>({ at: 0, updates: [] })
  /** What the live feed last said, if that was recent enough to still be true. */
  const recentLive = useCallback(() => (Date.now() - liveUpdates.current.at < 3 * 60_000 ? liveUpdates.current.updates : []), [])

  const loads = useRef(0)
  const refresh = useCallback(async (force = false) => {
    const turn = ++loads.current
    setLoading(true)
    const next = await loadFollowedWeek(follows, force ? follows : staleTeams(follows))
    // Follows changed while this was on its way: a newer load is coming, so this answer is about the wrong week.
    if (turn !== loads.current) return
    // The schedule can be a few minutes older than the scores we already have.
    setWeek((prev) => ({ ...next, fixtures: applyLive(carryClocks(prev.fixtures, next.fixtures), recentLive()) }))
    setTvTick((n) => n + 1)
    // Compare with the last visit only when the schedule really arrived.
    if (next.source === 'live') {
      const known = [...next.fixtures, ...(next.movedAway ?? [])]
      setSeen((prev) => {
        const found = diffWeek(prev, known)
        if (found.length) setChanges((existing) => mergeChanges(existing, found))
        return snapshotWeek(prev, known)
      })
    }
    setLoading(false)
  }, [follows, recentLive])

  // Again when the clock changes: the week begins and ends at another moment.
  useEffect(() => {
    void refresh()
  }, [refresh, timeZone])

  // Nothing answered: ask again every half minute while the app is on screen. A connection comes back without saying so.
  const unanswered = !loading && Boolean(rawWeek.error)
  useEffect(() => {
    if (!unanswered) return
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') void refresh()
    }, ASK_AGAIN_MS)
    return () => window.clearInterval(id)
  }, [unanswered, refresh])

  // Seasons turn over on their own dates; ask once a day which one each competition is in.
  useEffect(() => {
    void loadSeasons()
  }, [])

  // A setup code from an older version carries club ids without names: look those clubs up, then load their games.
  useEffect(() => {
    let cancelled = false
    void learnUnknownClubs(follows).then((learned) => {
      if (!cancelled && learned > 0) void refresh(true)
    })
    return () => {
      cancelled = true
    }
  }, [follows, refresh])

  // Which channel or app has each game. What's on the device shows at once (see `tv` above);
  // this asks the listings for anything missing or older than 20 minutes.
  const fixturesForTv = useRef<Fixture[]>(rawWeek.fixtures)
  useEffect(() => {
    fixturesForTv.current = rawWeek.fixtures
  }, [rawWeek.fixtures])
  useEffect(() => {
    let cancelled = false
    loadBroadcasts(fixturesForTv.current)
      .then((found) => {
        if (cancelled) return
        setTv((prev) => {
          const next = { country, games: { ...(prev.country === country ? prev.games : {}), ...found } }
          return JSON.stringify(next) === JSON.stringify(prev) ? prev : next
        })
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [tvKey, tvTick, country])

  /** The week as it stands now, for timers that outlive a render. */
  const current = useRef<Fixture[]>(rawWeek.fixtures)
  useEffect(() => {
    current.current = rawWeek.fixtures
  }, [rawWeek.fixtures])

  const settling = useRef(new Map<string, { at: number; tries: number }>())
  /** Replace games with the source's own record (final score and status) and remember them. */
  const settle = useCallback(async (ids: string[]) => {
    const now = Date.now()
    const due = ids.filter((id) => {
      const last = settling.current.get(id)
      return !last || now - last.at >= settleWait(last.tries)
    })
    if (!due.length) return
    for (const id of due) settling.current.set(id, { at: now, tries: (settling.current.get(id)?.tries ?? 0) + 1 })
    try {
      const results = await fetchFixturesByIds(due)
      const byId = new Map(results.map((f) => [f.id, withInferredStatus(f)]))
      setWeek((prev) => {
        let changed = false
        const fixtures = prev.fixtures.map((f) => {
          const n = byId.get(f.id)
          if (!n || (n.status === f.status && n.homeScore === f.homeScore && n.awayScore === f.awayScore && n.statusDetail === f.statusDetail && n.kickoffUtc === f.kickoffUtc)) return f
          changed = true
          return { ...n, mustWatch: f.mustWatch }
        })
        if (!changed) return prev
        rememberWeek(fixtures, prev.fetchedAt)
        return { ...prev, fixtures }
      })
    } catch {
      /* the next round tries again */
    }
  }, [])

  const polling = useRef(false)
  /** One round of live scores, only if a game of yours could be in play. */
  const pollLive = useCallback(async () => {
    const mine = new Set(current.current.map((f) => f.id))
    const stillOn = liveUpdates.current.updates.some((u) => mine.has(u.fixtureId))
    if (polling.current || (!stillOn && !anyInPlay(current.current))) return
    polling.current = true
    try {
      const updates = await fetchLiveSoccer()
      liveUpdates.current = { at: Date.now(), updates }
      setLiveFeed('on')
      setWeek((prev) => {
        const fixtures = applyLive(prev.fixtures, updates)
        return fixtures === prev.fixtures ? prev : { ...prev, fixtures }
      })
      // Games we had as live that have left the live list: they ended, so fetch the result.
      const inPlay = new Set(updates.map((u) => u.fixtureId))
      const ended = current.current.filter((f) => f.status === 'live' && !inPlay.has(f.id)).map((f) => f.id)
      if (ended.length) void settle(ended)
    } catch (error) {
      if (error instanceof Error && error.name === 'NoDataKey') setLiveFeed('off')
    } finally {
      polling.current = false
    }
  }, [settle])

  // Scores every 30 seconds while the app is on screen. Nothing runs in a pocket.
  const inPlay = anyInPlay(rawWeek.fixtures)
  useEffect(() => {
    if (inPlay) void pollLive()
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') void pollLive()
    }, LIVE_EVERY_MS)
    return () => window.clearInterval(id)
  }, [inPlay, pollLive])

  // Coming back to the app: scores straight away, and the schedule if it has gone stale.
  useEffect(() => {
    const back = () => {
      if (document.visibilityState === 'hidden') return
      void pollLive()
      if (staleTeams(follows).length) void refresh()
    }
    document.addEventListener('visibilitychange', back)
    window.addEventListener('pageshow', back)
    window.addEventListener('online', back)
    return () => {
      document.removeEventListener('visibilitychange', back)
      window.removeEventListener('pageshow', back)
      window.removeEventListener('online', back)
    }
  }, [follows, pollLive, refresh])

  // The phone has travelled since this page was drawn: draw it again, so every day and time follows its new clock.
  useEffect(() => {
    if (timeZone) return
    const drawnIn = phoneZone()
    const look = () => {
      if (document.visibilityState !== 'hidden' && phoneZone() !== drawnIn) window.location.reload()
    }
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [timeZone])

  const toggleFollow = useCallback((teamId: string) => {
    setFollows((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId],
    )
  }, [])

  const toggleSubscription = useCallback((id: DestinationId) => {
    setSubscribed((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }, [])

  const chooseCountry = useCallback((next: Country) => {
    setCountry(next)
    setCountryState(next)
    // A fresh copy of the list, so every label worked out from it is worked out again.
    setSubscribed((prev) => [...prev])
  }, [])

  const chooseVoice = useCallback((next: VoiceChoice | null) => {
    setVoice(next)
    setVoiceState(next)
    setSubscribed((prev) => [...prev])
  }, [])

  const chooseTimeZone = useCallback((next: string | null) => {
    setZone(next)
    setTimeZoneState(next)
  }, [])

  const setPrediction = useCallback((fixtureId: string, prediction: Prediction | null) => {
    setPredictions((prev) => {
      const next = { ...prev }
      if (prediction) next[fixtureId] = prediction
      else delete next[fixtureId]
      return next
    })
  }, [])

  const isPlayerFollowed = useCallback((id: string) => players.some((p) => p.id === id), [players])
  const followPlayer = useCallback(
    (player: FollowedPlayer) => {
      if (players.some((p) => p.id === player.id)) return true
      if (players.length >= MAX_PLAYERS) return false
      setPlayers((prev) => (prev.length >= MAX_PLAYERS ? prev : [...prev, player]))
      return true
    },
    [players],
  )
  const unfollowPlayer = useCallback((id: string) => setPlayers((prev) => prev.filter((p) => p.id !== id)), [])

  const [revealed, setRevealed] = useState<string[]>([])
  const isRevealed = useCallback((fixtureId: string) => revealed.includes(fixtureId), [revealed])
  const reveal = useCallback((fixtureId: string) => setRevealed((prev) => (prev.includes(fixtureId) ? prev : [...prev, fixtureId])), [])
  const toggleHideScores = useCallback(() => {
    setHideScores((prev) => !prev)
    setRevealed([])
  }, [])
  const toggleShowCrests = useCallback(() => setShowCrests((prev) => !prev), [])
  const finishOnboarding = useCallback(() => setOnboarded(true), [])

  // Switching one kind off leaves the other: the effect above files again what is still wanted.
  const setKickoffAlerts = useCallback(
    async (on: boolean) => {
      const ok = on && (await alertsPermitted())
      setKickoffAlertsState(ok)
      if (!on && !eveningNotes) await cancelAllAlerts()
      return ok
    },
    [eveningNotes],
  )
  const setEveningNotes = useCallback(
    async (on: boolean) => {
      const ok = on && (await alertsPermitted())
      setEveningNotesState(ok)
      if (!on && !kickoffAlerts) await cancelAllAlerts()
      return ok
    },
    [kickoffAlerts],
  )
  const setGoalKinds = useCallback(async (kinds: NoteKind[]) => {
    const ok = kinds.length === 0 || (await goalsPermitted())
    setGoalKindsState(ok ? kinds : [])
    return ok
  }, [])

  const applySetup = useCallback((setup: Setup) => {
    // decodeSetup has already introduced the clubs and leagues it carried, so these follows have names and games.
    setFollows([...new Set(setup.follows.map(canonicalFollow))])
    setSubscribed(setup.subscribed)
    if (setup.country) chooseCountry(setup.country)
    if (setup.timeZone) chooseTimeZone(setup.timeZone)
    if (setup.voice) chooseVoice(setup.voice)
    setWatchLater(setup.watchLater)
    setHideScores(setup.hideScores)
    if (setup.players) setPlayers(setup.players.slice(0, MAX_PLAYERS))
    setOnboarded(true)
  }, [chooseCountry, chooseTimeZone, chooseVoice])

  const clearAll = useCallback(async () => {
    await cancelAllAlerts().catch(() => undefined)
    // Without a connection the server forgets this phone by itself after a while.
    await Promise.race([leaveGoals(), new Promise((go) => setTimeout(go, 3000))])
    await forgetEverything()
    window.location.assign('/')
  }, [])

  const changeFor = useCallback(
    (fixtureId: string) => changes.find((c) => c.fixtureId === fixtureId),
    [changes],
  )
  const dismissChanges = useCallback(() => setChanges([]), [])

  const isSavedForLater = useCallback((fixtureId: string) => watchLater.includes(fixtureId), [watchLater])
  const toggleWatchLater = useCallback((fixtureId: string) => {
    setWatchLater((prev) =>
      prev.includes(fixtureId) ? prev.filter((id) => id !== fixtureId) : [...prev, fixtureId],
    )
  }, [])
  const markWatched = useCallback((fixtureId: string) => {
    setWatchLater((prev) => prev.filter((id) => id !== fixtureId))
  }, [])

  const followSet = useMemo(() => new Set(follows), [follows])

  const value = useMemo<AppState>(
    () => ({
      follows,
      followSet,
      toggleFollow,
      subscribed,
      toggleSubscription,
      country,
      chooseCountry,
      voice,
      chooseVoice,
      timeZone,
      chooseTimeZone,
      hideScores,
      toggleHideScores,
      isRevealed,
      reveal,
      showCrests: showCrests && shows.crests,
      toggleShowCrests,
      kickoffAlerts,
      setKickoffAlerts,
      eveningNotes,
      setEveningNotes,
      goalKinds,
      setGoalKinds,
      onboarded,
      finishOnboarding,
      applySetup,
      clearAll,
      changes,
      changeFor,
      dismissChanges,
      watchLater,
      isSavedForLater,
      toggleWatchLater,
      predictions,
      setPrediction,
      players,
      isPlayerFollowed,
      followPlayer,
      unfollowPlayer,
      markWatched,
      week,
      liveFeed,
      loading,
      refresh,
      allFixtures: week.fixtures,
    }),
    [
      follows,
      followSet,
      toggleFollow,
      subscribed,
      toggleSubscription,
      country,
      chooseCountry,
      voice,
      chooseVoice,
      timeZone,
      chooseTimeZone,
      hideScores,
      toggleHideScores,
      isRevealed,
      reveal,
      showCrests,
      toggleShowCrests,
      kickoffAlerts,
      setKickoffAlerts,
      eveningNotes,
      setEveningNotes,
      goalKinds,
      setGoalKinds,
      onboarded,
      finishOnboarding,
      applySetup,
      clearAll,
      changes,
      changeFor,
      dismissChanges,
      watchLater,
      isSavedForLater,
      toggleWatchLater,
      predictions,
      setPrediction,
      players,
      isPlayerFollowed,
      followPlayer,
      unfollowPlayer,
      markWatched,
      week,
      liveFeed,
      loading,
      refresh,
    ],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAppState(): AppState {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider')
  return ctx
}
