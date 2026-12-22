import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AppHeader } from '../components/AppHeader'
import { BackLink } from '../components/BackLink'
import { CalendarPlusIcon } from '../components/icons'
import { WeekendPicture } from '../components/WeekendPicture'
import { buildWeekText } from '../lib/shareWeek'
import { t } from '../lib/words'
import { canShare as canShareNative, shareText } from '../native/external'
import { useAppState } from '../stores/AppState'

type CopyState = 'idle' | 'copied' | 'failed'

export function ShareWeek() {
  const { week, subscribed, loading } = useAppState()
  const [includeAccess, setIncludeAccess] = useState(true)
  const [copyState, setCopyState] = useState<CopyState>('idle')

  const text = useMemo(
    () => buildWeekText(week.fixtures, subscribed, { includeAccess }),
    [week.fixtures, subscribed, includeAccess],
  )

  const canShare = canShareNative()
  /** Nothing to share until the week has arrived. */
  const waiting = loading && week.fixtures.length === 0

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    window.setTimeout(() => setCopyState('idle'), 2000)
  }

  async function share() {
    try {
      await shareText(t("This week's games"), text)
    } catch {
      /* cancelled, or sharing is not available here */
    }
  }

  return (
    <div>
      <AppHeader />
      <BackLink from={{ to: '/', name: t('My Week') }} />
      <h1 className="page-title">{t('Share my week')}</h1>

      <div className="card option-row">
        <span>
          <strong>{t('Say which games are in my apps')}</strong>
          <span className="option-sub">{t('Turn off when your friend has different apps.')}</span>
        </span>
        <button
          type="button"
          aria-label={t('Say which games are in my apps')}
          className={`toggle${includeAccess ? ' on' : ''}`}
          aria-pressed={includeAccess}
          onClick={() => setIncludeAccess((v) => !v)}
        >
          {includeAccess ? t('On') : t('Off')}
        </button>
      </div>

      <WeekendPicture includeAccess={includeAccess} />

      <h2 className="date-head">{t('The whole week as text')}</h2>
      <p className="disclaimer">
        {t('Your games as plain text, ready for a message or an email. Times are in your time zone.')}
      </p>
      <div className="row-gap" style={{ margin: '2px 0 12px' }}>
        <button type="button" className="cta glass-pill wide" disabled={waiting} onClick={() => void copy()}>
          {copyState === 'copied' ? t('Copied') : copyState === 'failed' ? t('Not copied. Select the text') : t('Copy text')}
        </button>
        {canShare ? (
          <button type="button" className="cta glass-pill wide" disabled={waiting} onClick={() => void share()}>
            {t('Share')}…
          </button>
        ) : null}
      </div>

      <pre className="share-text" aria-label={t('Your week as text')}>
        {waiting ? t('Loading your week…') : text}
      </pre>

      <Link className="card tonight-card" to="/calendar">
        <CalendarPlusIcon width={22} height={22} aria-hidden="true" />
        <span className="tonight-words">
          <strong>{t('Your games in your calendar')}</strong>
          <span className="option-sub">{t('Add it once and it keeps itself up to date')}</span>
        </span>
        <span className="tonight-go" aria-hidden="true">
          ›
        </span>
      </Link>

      <p className="lock-note">{t('No scores are included, so nothing is given away.')}</p>
    </div>
  )
}
