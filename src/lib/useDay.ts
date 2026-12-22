import { useCallback, useEffect, useRef, useState } from 'react'
import type { Fixture } from '../domain/types'
import { anyInPlay } from '../services/livescores'
import { knownDay, loadDay, withLiveScores } from '../services/tonight'
import { useAppState } from '../stores/AppState'

const SCORES_EVERY_MS = 45_000

/** All the games of one day that somebody shows in the fan's country, with scores kept fresh while the page is open. */
export function useDay(day: string, { wait = false, scores = true } = {}): { games: Fixture[] | null; failed: boolean; retry: () => void } {
  const { country, timeZone } = useAppState()
  const key = `${country}|${timeZone ?? ''}|${day}`
  const [state, setState] = useState<{ key: string; games: Fixture[] | null; failed: boolean }>(() => ({ key, games: knownDay(day), failed: false }))
  const [turn, setTurn] = useState(0)

  useEffect(() => {
    if (wait) return
    let cancelled = false
    loadDay(day, { fresh: turn > 0 })
      .then((games) => {
        if (!cancelled) setState({ key, games, failed: false })
      })
      .catch(() => {
        if (!cancelled) setState((prev) => (prev.key === key && prev.games ? prev : { key, games: null, failed: true }))
      })
    return () => {
      cancelled = true
    }
  }, [day, key, turn, wait])

  // Never show one day's (or one country's) games under another's name while the new ones are on their way.
  const games = state.key === key ? state.games : knownDay(day)

  const showing = useRef(games)
  useEffect(() => {
    showing.current = games
  }, [games])
  const playing = scores && games !== null && anyInPlay(games)
  useEffect(() => {
    if (!playing) return
    let cancelled = false
    const look = async () => {
      if (document.visibilityState === 'hidden' || !showing.current) return
      try {
        const next = await withLiveScores(showing.current)
        if (!cancelled) setState({ key, games: next, failed: false })
      } catch {
        /* the next round tries again */
      }
    }
    void look()
    const id = window.setInterval(() => void look(), SCORES_EVERY_MS)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [playing, key])

  const retry = useCallback(() => setTurn((n) => n + 1), [])
  return { games, failed: state.key === key && state.failed, retry }
}
