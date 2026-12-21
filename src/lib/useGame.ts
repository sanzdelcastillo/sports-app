import { useCallback, useEffect, useState } from 'react'
import type { Fixture, FixtureBroadcast } from '../domain/types'
import { fetchFixtureById } from '../services/apiFootball'
import { attachBroadcasts, loadBroadcasts } from '../services/broadcasts'
import { fixtureById } from '../services/fixtures'
import { anyInPlay, carryClocks } from '../services/livescores'
import { useAppState } from '../stores/AppState'
import { withInferredStatus } from './status'

type Guest = { id: string } & ({ state: 'ready'; fixture: Fixture } | { state: 'missing' } | { state: 'error' })

const EVERY_MS = 30_000

/**
 * One game, wherever it comes from. A fan's own games are already in their week and stay fresh with it. Anyone opening
 * a shared link has no week, so the game is fetched on its own here, with its channel, and kept fresh the same way.
 */
export function useGame(id: string): { fixture?: Fixture; state: 'ready' | 'loading' | 'missing' | 'error'; retry: () => void } {
  const { week } = useAppState()
  const own = fixtureById(id, week.fixtures) ?? fixtureById(id, week.movedAway ?? [])
  const [guest, setGuest] = useState<Guest | null>(null)
  const [attempt, setAttempt] = useState(0)
  const isGuest = !own && /^\d+$/.test(id)

  useEffect(() => {
    if (!isGuest) return
    let cancelled = false
    let latest: Fixture | null = null
    let tv: Record<string, FixtureBroadcast[]> = {}
    const show = (f: Fixture) => {
      latest = f
      setGuest({ id, state: 'ready', fixture: attachBroadcasts([f], tv)[0] })
    }
    const load = async () => {
      try {
        const found = await fetchFixtureById(id)
        if (cancelled) return
        if (found) show(carryClocks(latest ? [latest] : [], [withInferredStatus(found)])[0])
        else if (!latest) setGuest({ id, state: 'missing' })
      } catch {
        if (!cancelled && !latest) setGuest({ id, state: 'error' })
      }
    }
    const loadChannel = async () => {
      if (!latest) return
      const found = await loadBroadcasts([latest]).catch(() => null)
      if (cancelled || !found || !latest) return
      tv = { ...tv, ...found }
      show(latest)
    }
    void load().then(loadChannel)

    const onScreen = () => document.visibilityState !== 'hidden'
    const timer = window.setInterval(() => {
      if (onScreen() && latest && anyInPlay([latest])) void load()
    }, EVERY_MS)
    const back = () => {
      if (onScreen() && latest?.status !== 'final') void load().then(loadChannel)
    }
    document.addEventListener('visibilitychange', back)
    return () => {
      cancelled = true
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', back)
    }
  }, [isGuest, id, attempt])

  const retry = useCallback(() => {
    setGuest(null)
    setAttempt((n) => n + 1)
  }, [])

  if (own) return { fixture: own, state: 'ready', retry }
  if (!isGuest) return { state: 'missing', retry }
  if (guest?.id !== id) return { state: 'loading', retry }
  return guest.state === 'ready' ? { fixture: guest.fixture, state: 'ready', retry } : { state: guest.state, retry }
}
