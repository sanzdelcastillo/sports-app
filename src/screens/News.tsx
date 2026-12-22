import { useEffect, useMemo, useState } from 'react'
import { AppHeader } from '../components/AppHeader'
import { Covered } from '../components/Covered'
import { HeadlineRow } from '../components/HeadlineRow'
import { useSpoilers } from '../lib/useSpoilers'
import { andList, t, tn } from '../lib/words'
import { fetchHeadlines, followInterests, isForYou, mentionsClub, type Headline } from '../services/news'
import { useAppState } from '../stores/AppState'

export function News() {
  const { follows, players } = useAppState()
  const spoilers = useSpoilers()
  const [items, setItems] = useState<Headline[] | null>(null)
  const [sources, setSources] = useState<string[]>([])
  const [error, setError] = useState(false)
  const [tab, setTab] = useState<'mine' | 'all'>('mine')
  /** For this visit only: headlines are covered again next time. */
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let cancelled = false
    fetchHeadlines()
      .then((d) => {
        if (cancelled) return
        setItems(d.items)
        setSources(d.sources ?? [])
      })
      .catch(() => {
        if (!cancelled) setError(true)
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
      <h1 className="page-title">{t('News')}</h1>
      <div className="tabs two" role="tablist" aria-label={t('News')}>
        <button type="button" role="tab" aria-selected={tab === 'mine'} className={`tab${tab === 'mine' ? ' on' : ''}`} onClick={() => setTab('mine')}>
          {t('Your teams')}
          {items ? ` (${mine.length})` : ''}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'all'} className={`tab${tab === 'all' ? ' on' : ''}`} onClick={() => setTab('all')}>
          {t('All soccer')}
        </button>
      </div>

      {error ? <p className="disclaimer">{t("Headlines didn't load. Check your connection and try again.")}</p> : null}
      {!items && !error ? <p className="disclaimer">{t('Loading headlines…')}</p> : null}
      {items && covered ? (
        <Covered
          title={t('Headlines are covered')}
          body={t('You have scores hidden, and headlines give results away.')}
          action={t('Show headlines')}
          onShow={() => setShowAll(true)}
        />
      ) : null}
      {items && !covered ? (
        <>
          {held.length > 0 ? (
            <Covered
              title={tn(held.length, '{n} headline held back', '{n} headlines held back')}
              body={tn(held.length, 'It names a club in a game you saved for later.', 'They name a club in a game you saved for later.')}
              action={tn(held.length, 'Show it', 'Show them')}
              onShow={() => setShowAll(true)}
            />
          ) : null}
          {picked.length === 0 ? (
            <p className="disclaimer">{tab === 'mine' ? t('Nothing about your teams in the latest headlines. Try All soccer.') : t('No headlines right now.')}</p>
          ) : null}
          <div className="headlines">
            {shown.map((h, i) => (
              <HeadlineRow key={h.link} h={h} lead={i === 0} />
            ))}
          </div>
        </>
      ) : null}
      {items && sources.length ? <p className="source-note">{t('Headlines and pictures from {sources}. Tapping opens the story on their site.', { sources: andList(sources) })}</p> : null}
    </div>
  )
}
