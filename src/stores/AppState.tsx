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
import { type Setup } from '../lib/setupCode'
import { readJson, writeJson } from '../lib/storage'
import { bootTeams, rememberCustomTeams } from '../services/clubs'
import { alertsPermitted, cancelAllAlerts, scheduleKickoffAlerts } from '../native/alerts'
import { isNative } from '../native/platform'
import { loadFollowedWeek, readLastGood, rememberWeek, seedWeek, staleTeams, type WeekResult } from '../services/fixtures'
import { fetchFixturesByIds } from '../services/apiFootball'
import { MAX_PLAYERS, type FollowedPlayer } from '../services/players'
import { withInferredStatus } from '../lib/status'
import { anyInPlay, applyLive, fetchLiveSoccer, type LiveUpdate } from '../services/livescores'
import { attachBroadcasts, cachedBroadcasts, loadBroadcasts } from '../services/broadcasts'

const FOLLOWS_KEY = 'sfp.follows.v1'
const SUBS_KEY = 'sfp.subscriptions.v1'
const SPOILER_KEY = 'sfp.hideScores.v1'
const CRESTS_KEY = 'sfp.showCrests.v1'
const ONBOARDED_KEY = 'sfp.onboarded.v1'
const ALERTS_KEY = 'sfp.kickoffAlerts.v1'
const SEEN_KEY = 'sfp.seen.v1'
const CHANGES_KEY = 'sfp.changes.v1'
const LATER_KEY = 'sfp.watchLater.v1'
const PREDICTIONS_KEY = 'sfp.predictions.v1'
const PLAYERS_KEY = 'sfp.players.v1'

interface AppState {
  follows: string[]
  followSet: Set<string>
  toggleFollow: (teamId: string) => void
  subscribed: DestinationId[]
  toggleSubscription: (id: DestinationId) => void
  /** Spoiler protection: hide scores for live and finished games until revealed. */
  hideScores: boolean
  toggleHideScores: () => void
  /** Club crests and player photos on; off shows text badges only. */
  showCrests: boolean
  toggleShowCrests: () => void
  /** Kickoff alerts (native only): a notification 15 minutes before each followed game. */
  kickoffAlerts: boolean
  setKickoffAlerts: (on: boolean) => Promise<boolean>
  /** First-run flow finished. */
  onboarded: boolean
  finishOnboarding: () => void
  /** Replace follows, apps and saved games in one go (setup code, restore). */
  applySetup: (setup: Setup) => void
  /** Wipe everything this app stored on the device. */
  clearAll: () => void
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
  /** Favourite players, capped at MAX_PLAYERS. */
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
  const [follows, setFollows] = useState<string[]>(() => readJson<string[]>(FOLLOWS_KEY, []))
  const [subscribed, setSubscribed] = useState<DestinationId[]>(() =>
    readJson<DestinationId[]>(SUBS_KEY, []),
  )
  const [hideScores, setHideScores] = useState<boolean>(() =>
    readJson<boolean>(SPOILER_KEY, false),
  )
  const [showCrests, setShowCrests] = useState<boolean>(() => readJson<boolean>(CRESTS_KEY, true))
  const [onboarded, setOnboarded] = useState<boolean>(() => readJson<boolean>(ONBOARDED_KEY, false))
  const [kickoffAlerts, setKickoffAlertsState] = useState<boolean>(() => readJson<boolean>(ALERTS_KEY, false))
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
      fixtures: seedWeek(readJson<string[]>(FOLLOWS_KEY, [])),
      source: lastGood ? 'cached' : 'seed',
      fetchedAt: lastGood?.fetchedAt ?? new Date().toISOString(),
    }
  })
  // Per-game TV listings live beside the week so score updates and refreshes never drop them.
  const [tv, setTv] = useState<Record<string, FixtureBroadcast[]>>(() => cachedBroadcasts(rawWeek.fixtures))
  const [tvTick, setTvTick] = useState(0)
  const week = useMemo<WeekResult>(() => {
    const fixtures = attachBroadcasts(rawWeek.fixtures, tv)
    return fixtures === rawWeek.fixtures ? rawWeek : { ...rawWeek, fixtures }
  }, [rawWeek, tv])
  const tvKey = useMemo(() => rawWeek.fixtures.map((f) => `${f.id}@${f.kickoffUtc}`).join('|'), [rawWeek.fixtures])
  const [loading, setLoading] = useState(true)
  const [liveFeed, setLiveFeed] = useState<'unknown' | 'on' | 'off'>('unknown')

  useEffect(() => {
    writeJson(FOLLOWS_KEY, follows)
    rememberCustomTeams(follows)
  }, [follows])
  useEffect(() => writeJson(SUBS_KEY, subscribed), [subscribed])
  useEffect(() => writeJson(SPOILER_KEY, hideScores), [hideScores])
  useEffect(() => writeJson(CRESTS_KEY, showCrests), [showCrests])
  useEffect(() => writeJson(ONBOARDED_KEY, onboarded), [onboarded])
  useEffect(() => writeJson(ALERTS_KEY, kickoffAlerts), [kickoffAlerts])

  // Keep the notification queue in step with the week whenever alerts are on.
  useEffect(() => {
    if (!isNative() || !kickoffAlerts) return
    void scheduleKickoffAlerts(week.fixtures, subscribed)
  }, [kickoffAlerts, week.fixtures, subscribed])
  useEffect(() => writeJson(SEEN_KEY, seen), [seen])
  useEffect(() => writeJson(CHANGES_KEY, changes), [changes])
  useEffect(() => writeJson(LATER_KEY, watchLater), [watchLater])
  useEffect(() => writeJson(PREDICTIONS_KEY, predictions), [predictions])
  useEffect(() => writeJson(PLAYERS_KEY, players), [players])

  const refresh = useCallback(async (force = false) => {
    setLoading(true)
    const next = await loadFollowedWeek(follows, force ? follows : staleTeams(follows))
    setWeek(next)
    setTvTick((n) => n + 1)
    // Only trust live data for change detection — seed fixtures are a stale snapshot by design.
    if (next.source === 'live') {
      setSeen((prev) => {
        const found = diffWeek(prev, next.fixtures)
        if (found.length) setChanges((existing) => mergeChanges(existing, found))
        return snapshotWeek(prev, next.fixtures)
      })
    }
    setLoading(false)
  }, [follows])

  useEffect(() => {
    void refresh()
  }, [refresh])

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
          const next = { ...prev, ...found }
          return JSON.stringify(next) === JSON.stringify(prev) ? prev : next
        })
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [tvKey, tvTick])

  const lastLivePoll = useRef(0)
  const lastLiveUpdates = useRef<LiveUpdate[]>([])
  const settling = useRef<Set<string>>(new Set())

  /** Replace fixtures with fresh provider records (final scores and status) and remember them. */
  const settle = useCallback(async (ids: string[]) => {
    const fresh = ids.filter((id) => !settling.current.has(id))
    if (!fresh.length) return
    fresh.forEach((id) => settling.current.add(id))
    try {
      const results = await fetchFixturesByIds(fresh)
      if (!results.length) return
      const byId = new Map(results.map((f) => [f.id, withInferredStatus(f)]))
      setWeek((prev) => {
        const fixtures = prev.fixtures.map((f) => byId.get(f.id) ?? f)
        rememberWeek(fixtures, prev.fetchedAt)
        return { ...prev, fixtures }
      })
    } catch {
      /* next poll will try again */
    } finally {
      fresh.forEach((id) => settling.current.delete(id))
    }
  }, [])

  // Stale "live" games that no poll will ever cover (opened the app the next morning): settle them on sight.
  useEffect(() => {
    const stale = week.fixtures.filter((f) => f.status === 'live' && !anyInPlay([f])).map((f) => f.id)
    if (stale.length) void settle(stale)
  }, [week.fixtures, settle])
  // Live scores: poll every two minutes, but only while one of the week's games could be in play.
  useEffect(() => {
    if (liveFeed === 'off' || !anyInPlay(week.fixtures)) return
    let cancelled = false
    const apply = (updates: LiveUpdate[]) =>
      setWeek((prev) => {
        const fixtures = applyLive(prev.fixtures, updates)
        return fixtures === prev.fixtures ? prev : { ...prev, fixtures }
      })
    // A freshly loaded week arrives without live data; re-apply what we last heard before polling again.
    if (lastLiveUpdates.current.length) apply(lastLiveUpdates.current)
    const tick = async () => {
      if (Date.now() - lastLivePoll.current < 45_000) return
      lastLivePoll.current = Date.now()
      try {
        const updates = await fetchLiveSoccer()
        if (cancelled) return
        lastLiveUpdates.current = updates
        setLiveFeed('on')
        apply(updates)
        // Games we had as live that are no longer in play: fetch their final result by id.
        const inPlay = new Set(updates.map((u) => u.fixtureId))
        const ended = week.fixtures.filter((f) => f.status === 'live' && !inPlay.has(f.id)).map((f) => f.id)
        if (ended.length) void settle(ended)
      } catch (error) {
        if (!cancelled && error instanceof Error && error.name === 'NoDataKey') setLiveFeed('off')
      }
    }
    void tick()
    const id = window.setInterval(() => void tick(), 120_000)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [week.fixtures, liveFeed])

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

  const toggleHideScores = useCallback(() => setHideScores((prev) => !prev), [])
  const toggleShowCrests = useCallback(() => setShowCrests((prev) => !prev), [])
  const finishOnboarding = useCallback(() => setOnboarded(true), [])

  const setKickoffAlerts = useCallback(async (on: boolean) => {
    if (!on) {
      setKickoffAlertsState(false)
      await cancelAllAlerts()
      return false
    }
    const ok = await alertsPermitted()
    setKickoffAlertsState(ok)
    return ok
  }, [])

  const applySetup = useCallback((setup: Setup) => {
    setFollows(setup.follows)
    setSubscribed(setup.subscribed)
    setWatchLater(setup.watchLater)
    setHideScores(setup.hideScores)
    setOnboarded(true)
  }, [])

  const clearAll = useCallback(() => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('sfp.'))
        .forEach((k) => localStorage.removeItem(k))
    } catch {
      /* ignore */
    }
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
      hideScores,
      toggleHideScores,
      showCrests,
      toggleShowCrests,
      kickoffAlerts,
      setKickoffAlerts,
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
      hideScores,
      toggleHideScores,
      showCrests,
      toggleShowCrests,
      kickoffAlerts,
      setKickoffAlerts,
      kickoffAlerts,
      setKickoffAlerts,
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
