import { useCallback, useEffect, useRef, useState } from 'react'
import type { Fixture } from '../domain/types'

export type Load<T> = { state: 'loading' } | { state: 'ready'; data: T | null } | { state: 'error'; busy: boolean }

/**
 * Load something about a game. Asks again when the score or status changes, and keeps showing what it has while it
 * does, so a refresh never blinks. `loader` must be the same function on every render.
 */
export function useLoad<T>(fixture: Fixture, loader: (f: Fixture) => Promise<T | null>): [Load<T>, () => void] {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ id: string; loader: unknown; load: Load<T> } | null>(null)
  const game = useRef(fixture)
  useEffect(() => {
    game.current = fixture
  }, [fixture])
  const { id, status, homeScore, awayScore } = fixture
  useEffect(() => {
    let cancelled = false
    loader(game.current)
      .then((data) => {
        if (!cancelled) setResult({ id, loader, load: { state: 'ready', data } })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const busy = error instanceof Error && error.name === 'RateLimited'
        setResult((prev) => (prev && prev.id === id && prev.loader === loader && prev.load.state === 'ready' ? prev : { id, loader, load: { state: 'error', busy } }))
      })
    return () => {
      cancelled = true
    }
  }, [id, status, homeScore, awayScore, loader, attempt])
  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return [result && result.id === id && result.loader === loader ? result.load : { state: 'loading' }, retry]
}

/** For a covered panel: nothing to load. One function for every render, or the panel would reload forever. */
export const loadNothing = async () => null
