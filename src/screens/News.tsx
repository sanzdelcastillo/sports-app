import { useEffect, useMemo, useState } from 'react'
import { AppHeader } from '../components/AppHeader'
import { HeadlineRow } from '../components/HeadlineRow'
import { fetchHeadlines, followKeywords, isForYou, type Headline } from '../services/news'
import { useAppState } from '../stores/AppState'

export function News() {
  const { follows, players } = useAppState()
  const [items, setItems] = useState<Headline[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<'mine' | 'all'>('mine')

  useEffect(() => {
    let cancelled = false
    fetchHeadlines()
      .then((d) => {
        if (!cancelled) setItems(d.items)
      })
      .catch(() => {
        if (!cancelled) setError('Headlines are unavailable right now.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const keywords = useMemo(() => followKeywords(follows, players), [follows, players])
  const mine = useMemo(() => (items ?? []).filter((h) => isForYou(h, keywords)), [items, keywords])
  const shown = tab === 'mine' ? mine : (items ?? [])

  return (
    <div>
      <AppHeader />
      <h1 className="page-title">News</h1>
      <div className="tabs two" role="tablist" aria-label="News filter">
        <button type="button" role="tab" aria-selected={tab === 'mine'} className={`tab${tab === 'mine' ? ' on' : ''}`} onClick={() => setTab('mine')}>
          Your clubs{items ? ` (${mine.length})` : ''}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'all'} className={`tab${tab === 'all' ? ' on' : ''}`} onClick={() => setTab('all')}>
          All football
        </button>
      </div>

      {error ? <p className="disclaimer">{error}</p> : null}
      {!items && !error ? <p className="disclaimer">Loading headlines…</p> : null}
      {items && shown.length === 0 ? (
        <p className="disclaimer">
          {tab === 'mine' ? 'Nothing about your clubs in the latest headlines. Try All football.' : 'No headlines right now.'}
        </p>
      ) : null}
      <div className="headlines">
        {shown.map((h, i) => (
          <HeadlineRow key={h.link} h={h} lead={i === 0} />
        ))}
      </div>
      {items ? (
        <p className="source-note">Headlines and pictures from BBC Sport and Sky Sports. Tapping opens the story on their site.</p>
      ) : null}
    </div>
  )
}
