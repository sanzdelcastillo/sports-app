import { useEffect, useMemo, useState } from 'react'
import { renderWeekendCard, weekendPlan } from '../lib/shareWeekend'
import { SITE_URL } from '../lib/site'
import { count, t } from '../lib/words'
import { shareGame } from '../native/external'
import { useAppState } from '../stores/AppState'

/** The weekend's games as one picture, seen here exactly as the group chat will get it. */
export function WeekendPicture({ includeAccess }: { includeAccess: boolean }) {
  const { week, subscribed, loading } = useAppState()
  const plan = useMemo(() => weekendPlan(week.fixtures), [week.fixtures])
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let url: string | null = null
    renderWeekendCard(plan, subscribed, { includeAccess })
      .then((blob) => {
        if (cancelled) return
        url = blob ? URL.createObjectURL(blob) : null
        setPicture(blob && url ? { blob, url } : null)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [plan, subscribed, includeAccess])

  async function share() {
    if (!picture) return
    setBusy(true)
    setNote(null)
    const title = t('My weekend in soccer')
    const result = await shareGame({ title, text: `${title}\n${t('Make your own list: {link}', { link: SITE_URL })}`, url: SITE_URL, image: picture.blob, filename: 'pitchside-weekend.png' })
    setBusy(false)
    if (result === 'copied') setNote(t('Copied. Paste it into any chat.'))
    else if (result === 'failed') setNote(t('Sharing was cancelled.'))
  }

  return (
    <section>
      <h2 className="date-head">{t('A picture of your weekend')}</h2>
      {plan.games.length === 0 ? (
        <p className="disclaimer">{loading && !week.fixtures.length ? t('Loading your week…') : t('None of your teams plays this weekend. When one does, the picture appears here.')}</p>
      ) : (
        <>
          <p className="disclaimer">{t('Your games with their times and channels, ready for the group chat.')}</p>
          {picture ? (
            <img className="share-preview" src={picture.url} alt={t('Your weekend as a picture: {games}.', { games: count(plan.games.length, 'game') })} />
          ) : (
            <p className="disclaimer">{t('Drawing your weekend…')}</p>
          )}
          <button type="button" className="cta wide" disabled={busy || !picture} onClick={() => void share()}>
            {busy ? t('Preparing…') : t('Share the picture')}
          </button>
          {note ? <p className="source-note">{note}</p> : null}
        </>
      )}
    </section>
  )
}
