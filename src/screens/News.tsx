import { useEffect, useMemo, useState } from 'react'
import { AppHeader } from '../components/AppHeader'
import { Covered } from '../components/Covered'
import { HeadlineRow } from '../components/HeadlineRow'
import { useSpoilers } from '../lib/useSpoilers'
import { fetchHeadlines, followInterests, isForYou, mentionsClub, type Headline } from '../services/news'
import { useAppState } from '../stores/AppState'

export function News() {
  const { follows, players } = useAppState()
  const spoilers = useSpoilers()
  const [items, setItems] = useState<Headline[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'mine' | 'all'>('mine')
  /** For this visit only: headlines are covered again next time. */
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchHeadlines()
      .then((d) => {
        if (!cancelled) setItems(d.items)
      })
      .catch(() => {
        if (!cancelled) setError("Headlines didn't load. Check your connection and try again.")
      })
    return () => {
      cancelled = true
    }
  }, [])

  const interests = useMemo(() => followInterests(follows, players), [follows, players])
  const mine = useMemo(() => (items ?? []).filter((h) => isForYou(h, interests)), [items, interests])
  const picked = tab === 'mine' ? mine : (items ?? [])
  // A game saved for later: hold back every headline that names either club until it is marked watched.
  const held = showAll ? [] : picked.filter((h) => mentionsClub(h, spoilers.clubs))
  const shown = picked.filter((h) => !held.includes(h))
  const covered = spoilers.hideScores && !showAll

  return (
    <div>
      <AppHeader />
      <h1 className="page-title">News</h1>
      <div className="tabs two" role="tablist" aria-label="News filter">
        <button type="button" role="tab" aria-selected={tab === 'mine'} className={`tab${tab === 'mine' ? ' on' : ''}`} onClick={() => setTab('mine')}>
          Your teams{items ? ` (${mine.length})` : ''}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'all'} className={`tab${tab === 'all' ? ' on' : ''}`} onClick={() => setTab('all')}>
          All soccer
        </button>
      </div>

      {error ? <p className="disclaimer">{error}</p> : null}
      {!items && !error ? <p className="disclaimer">Loading headlines…</p> : null}
      {items && covered ? (
        <Covered
          title="Headlines are covered"
          body="You have scores hidden, and headlines give results away."
          action="Show headlines"
          onShow={() => setShowAll(true)}
        />
      ) : null}
      {items && !covered ? (
        <>
          {held.length > 0 ? (
            <Covered
              title={held.length === 1 ? '1 headline held back' : `${held.length} headlines held back`}
              body={`${held.length === 1 ? 'It names' : 'They name'} a club in a game you saved for later.`}
              action={held.length === 1 ? 'Show it' : 'Show them'}
              onShow={() => setShowAll(true)}
            />
          ) : null}
          {picked.length === 0 ? (
            <p className="disclaimer">{tab === 'mine' ? 'Nothing about your teams in the latest headlines. Try All soccer.' : 'No headlines right now.'}</p>
          ) : null}
          <div className="headlines">
            {shown.map((h, i) => (
              <HeadlineRow key={h.link} h={h} lead={i === 0} />
            ))}
          </div>
        </>
      ) : null}
      {items ? <p className="source-note">Headlines and pictures from BBC Sport and Sky Sports. Tapping opens the story on their site.</p> : null}
    </div>
  )
}
